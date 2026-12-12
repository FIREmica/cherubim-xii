import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Pool } from 'pg';

export interface Versioned<T> { revision: number; state: T }
export type GuardedChange<T,G,R>=(current:Versioned<T>|undefined,guard:Versioned<G>|undefined,additional:Readonly<Record<string,Versioned<unknown>|undefined>>)=>{state:T;result:R}|Promise<{state:T;result:R}>;
export interface DocumentStore {
  transactGuarded?<T,G,R>(id:string,guardId:string,change:GuardedChange<T,G,R>,additionalIds?:readonly string[]):Promise<R>;
  read<T>(id: string): Promise<Versioned<T> | undefined>;
  transact<T, R>(id: string, change: (current: Versioned<T> | undefined) => { state: T; result: R } | Promise<{ state: T; result: R }>): Promise<R>;
  close(): Promise<void>;
  inspect?<T,R>(id:string,read:(current:Versioned<T>|undefined)=>R|Promise<R>):Promise<R>;
}
const readonlySQLiteReaders = new WeakMap<object, (id: string) => Promise<Versioned<unknown> | undefined>>();
const closedSQLiteStores = new WeakSet<object>();
// A failed native close keeps the store unavailable, but permits an explicit close retry.
const failedSQLiteCloses = new WeakSet<object>();
export function isSQLiteStoreInstance(value: unknown): value is SQLiteStore {
  return typeof value === 'object' && value !== null && readonlySQLiteReaders.has(value);
}
export function readSQLiteDocument(store: SQLiteStore, id: string): Promise<Versioned<unknown> | undefined> {
  const reader = readonlySQLiteReaders.get(store);
  if (!reader) throw new Error('SQLiteStore instance is not registered');
  return reader(id);
}
function encode(state: unknown): string {
  const body = JSON.stringify(state);
  if (!body || Buffer.byteLength(body) > 2_000_000) throw new Error('Documento excede límite de persistencia');
  return body;
}
// Una cola por conexión evita transacciones superpuestas de una misma instancia.
class Serial {
  private static readonly tails = new Map<string, Promise<unknown>>();
  constructor(private readonly lockKey: string) {}
  protected serial<T>(work: () => Promise<T>): Promise<T> {
    const prior = Serial.tails.get(this.lockKey) ?? Promise.resolve();
    const next = prior.then(work, work); const tail = next.catch(() => undefined);
    Serial.tails.set(this.lockKey, tail);
    void tail.then(() => { if (Serial.tails.get(this.lockKey) === tail) Serial.tails.delete(this.lockKey); });
    return next;
  }
}
export class SQLiteStore extends Serial implements DocumentStore {
  private readonly db: DatabaseSync;
  constructor(path: string) {
    super(resolve(path).toLowerCase()); mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path, { allowExtension: false });
    this.db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const version = (this.db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
      if (version > 1) throw new Error('Migración futura desconocida');
      this.db.exec('CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, revision INTEGER NOT NULL CHECK(revision>0), body TEXT NOT NULL); PRAGMA user_version=1; COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); this.db.close(); throw error; }
    const db = this.db, serial = this.serial.bind(this), instance = this;
    readonlySQLiteReaders.set(this, id => serial(async () => {
      if (closedSQLiteStores.has(instance)) throw new Error('SQLiteStore is closed');
      const row = db.prepare('SELECT revision,body FROM documents WHERE id=?').get(id) as { revision: number; body: string } | undefined;
      return row ? { revision: row.revision, state: JSON.parse(row.body) as unknown } : undefined;
    }));
  }
  async read<T>(id: string): Promise<Versioned<T> | undefined> {
    return this.serial(async () => { this.assertOpen(); return this.get<T>(id); });
  }
  get isClosed(): boolean { return closedSQLiteStores.has(this); }
  private assertOpen(): void { if (closedSQLiteStores.has(this)) throw new Error('SQLiteStore is closed'); }
  private get<T>(id: string): Versioned<T> | undefined {
    const row = this.db.prepare('SELECT revision,body FROM documents WHERE id=?').get(id) as { revision: number; body: string } | undefined;
    return row ? { revision: row.revision, state: JSON.parse(row.body) as T } : undefined;
  }
  async inspect<T,R>(id:string,read:(current:Versioned<T>|undefined)=>R|Promise<R>):Promise<R>{
    return this.serial(async()=>{this.assertOpen();this.db.exec('BEGIN IMMEDIATE');try{const result=await read(this.get<T>(id));this.db.exec('COMMIT');return result;}catch(error){this.db.exec('ROLLBACK');throw error;}});
  }
  async snapshotDocuments(check?:(rows:{id:string;revision:number;state:unknown}[])=>void):Promise<{id:string;revision:number;state:unknown}[]>{
    return this.serial(async()=>{this.assertOpen();this.db.exec('BEGIN IMMEDIATE');try{const rows=this.db.prepare('SELECT id,revision,body FROM documents ORDER BY id').all() as {id:string;revision:number;body:string}[];const result=rows.map(r=>({id:r.id,revision:r.revision,state:JSON.parse(r.body) as unknown}));check?.(result);this.db.exec('COMMIT');return result;}catch(error){this.db.exec('ROLLBACK');throw error;}});
  }
  async restoreDocuments(rows:readonly {id:string;revision:number;state:unknown}[]):Promise<void>{
    await this.serial(async()=>{this.assertOpen();this.db.exec('BEGIN IMMEDIATE');try{if((this.db.prepare('SELECT count(*) n FROM documents').get() as {n:number}).n!==0)throw new Error('Restaurar solo a almacenamiento vacío');for(const row of rows){if(!Number.isSafeInteger(row.revision)||row.revision<1)throw new Error('Revisión de respaldo inválida');this.db.prepare('INSERT INTO documents VALUES (?,?,?)').run(row.id,row.revision,encode(row.state));}this.db.exec('COMMIT');}catch(error){this.db.exec('ROLLBACK');throw error;}});
  }
  async transact<T, R>(id: string, change: (current: Versioned<T> | undefined) => { state: T; result: R } | Promise<{ state: T; result: R }>): Promise<R> {
    return this.serial(async () => {
      this.assertOpen();
      this.db.exec('BEGIN IMMEDIATE');
      try {
        const current = this.get<T>(id);
        const changed = change(current); const next = changed instanceof Promise ? await changed : changed;
        const result = structuredClone(next.result);
        this.db.prepare('INSERT INTO documents VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body').run(id, (current?.revision ?? 0) + 1, encode(next.state));
        this.db.exec('COMMIT'); return result;
      } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    });
  }
  // One write and one guarded read share the same SQL transaction. Never
  // nest a store call in the callback: the callback owns the transaction.
  async transactGuarded<T,G,R>(id:string,guardId:string,change:GuardedChange<T,G,R>,additionalIds:readonly string[]=[]):Promise<R>{
    if(id===guardId||!id||!guardId||additionalIds.length>8||new Set([id,guardId,...additionalIds]).size!==additionalIds.length+2)throw new Error('Distinct bounded documents required');
    return this.serial(async()=>{this.assertOpen();this.db.exec('BEGIN IMMEDIATE');try{
      const current=this.get<T>(id),guard=this.get<G>(guardId),additional=Object.fromEntries(additionalIds.map(key=>[key,this.get<unknown>(key)])),next=await change(current,guard,additional),result=structuredClone(next.result);
      this.db.prepare('INSERT INTO documents VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body').run(id,(current?.revision??0)+1,encode(next.state));
      this.db.exec('COMMIT');return result;
    }catch(error){this.db.exec('ROLLBACK');throw error;}});
  }
  private closeDatabase(): void { this.db.close(); }
  async close(): Promise<void> {
    return this.serial(async () => {
      if (closedSQLiteStores.has(this) && !failedSQLiteCloses.has(this)) return;
      // Fail closed before invoking native code: a thrown close must never reopen reads/writes.
      closedSQLiteStores.add(this);
      try {
        this.closeDatabase();
        failedSQLiteCloses.delete(this);
      } catch (error) {
        failedSQLiteCloses.add(this);
        throw error;
      }
    });
  }
}
export class PostgresStore implements DocumentStore {
  private constructor(private readonly pool: Pool) {}
  static async open(url: string): Promise<PostgresStore> {
    const target = new URL(url);
    // Esta fase SOLO permite el clúster temporal dedicado. No leer PG* del entorno.
    if (!['postgres:', 'postgresql:'].includes(target.protocol) || target.hostname !== '127.0.0.1' || target.port !== '55492' || target.pathname !== '/chx_custodia' || target.username !== 'chx_custodia' || target.search) throw new Error('Destino PostgreSQL fuera del aislamiento autorizado');
    const pool = new Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 3000, idleTimeoutMillis: 1000, ssl: false });
    try {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(68002001)');
        await client.query('CREATE TABLE IF NOT EXISTS chx_schema(version INTEGER PRIMARY KEY)');
        const version = await client.query<{ version: number }>('SELECT version FROM chx_schema');
        if (version.rows.some(r => r.version !== 1)) throw new Error('Migración futura desconocida');
        await client.query('CREATE TABLE IF NOT EXISTS chx_documents(id TEXT PRIMARY KEY, revision INTEGER NOT NULL CHECK(revision>0), body TEXT NOT NULL)');
        await client.query('INSERT INTO chx_schema VALUES (1) ON CONFLICT DO NOTHING');
        await client.query('COMMIT');
      } catch (error) { await client.query('ROLLBACK'); throw error; }
      finally { client.release(); }
      return new PostgresStore(pool);
    } catch (error) { await pool.end(); throw error; }
  }
  async read<T>(id: string): Promise<Versioned<T> | undefined> {
    const row = (await this.pool.query<{ revision: number; body: string }>('SELECT revision,body FROM chx_documents WHERE id=$1', [id])).rows[0];
    return row ? { revision: row.revision, state: JSON.parse(row.body) as T } : undefined;
  }
  async inspect<T,R>(id:string,read:(current:Versioned<T>|undefined)=>R|Promise<R>):Promise<R>{
    const client=await this.pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);const row=(await client.query<{revision:number;body:string}>('SELECT revision,body FROM chx_documents WHERE id=$1 FOR UPDATE',[id])).rows[0];const result=await read(row?{revision:row.revision,state:JSON.parse(row.body) as T}:undefined);await client.query('COMMIT');return result;}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  }
  async transact<T, R>(id: string, change: (current: Versioned<T> | undefined) => { state: T; result: R } | Promise<{ state: T; result: R }>): Promise<R> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // También serializa la creación de documentos todavía inexistentes.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [id]);
      const row = (await client.query<{ revision: number; body: string }>('SELECT revision,body FROM chx_documents WHERE id=$1 FOR UPDATE', [id])).rows[0];
      const current = row ? { revision: row.revision, state: JSON.parse(row.body) as T } : undefined;
      const next = await change(current);
      const result = structuredClone(next.result);
      await client.query('INSERT INTO chx_documents VALUES ($1,$2,$3) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body', [id, (current?.revision ?? 0) + 1, encode(next.state)]);
      await client.query('COMMIT'); return result;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  async transactGuarded<T,G,R>(id:string,guardId:string,change:GuardedChange<T,G,R>,additionalIds:readonly string[]=[]):Promise<R>{
    if(id===guardId||!id||!guardId||additionalIds.length>8||new Set([id,guardId,...additionalIds]).size!==additionalIds.length+2)throw new Error('Distinct bounded documents required');
    const client=await this.pool.connect();
    try{
      await client.query('BEGIN');
      // Stable ordering also covers concurrent guarded writers with reversed IDs.
      for(const key of [id,guardId,...additionalIds].sort())await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[key]);
      const read=async<V>(key:string):Promise<Versioned<V>|undefined>=>{const row=(await client.query<{revision:number;body:string}>('SELECT revision,body FROM chx_documents WHERE id=$1 FOR UPDATE',[key])).rows[0];return row?{revision:row.revision,state:JSON.parse(row.body) as V}:undefined;};
      const current=await read<T>(id),guard=await read<G>(guardId),additional:Record<string,Versioned<unknown>|undefined>={};for(const key of additionalIds)additional[key]=await read<unknown>(key);const next=await change(current,guard,additional),result=structuredClone(next.result);
      await client.query('INSERT INTO chx_documents VALUES ($1,$2,$3) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,body=excluded.body',[id,(current?.revision??0)+1,encode(next.state)]);
      await client.query('COMMIT');return result;
    }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  }
  async close(): Promise<void> { await this.pool.end(); }
}
