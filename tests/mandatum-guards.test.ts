import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {SQLiteStore,PostgresStore,type DocumentStore} from '../src/persistence/store.js';
import {IntegrityStore} from '../src/persistence/integrity.js';

async function guards(postgres:boolean){
 const dir=mkdtempSync(join(resolve('var'),'mandatum-guards-')),prefix='guard-'+randomUUID(),ids=[0,1,2,3].map(i=>prefix+'-'+i),context='a'.repeat(64),a:DocumentStore=postgres?await PostgresStore.open(process.env['CHX_TEST_PG_URL']!):new SQLiteStore(join(dir,'db.sqlite')),b:DocumentStore=postgres?await PostgresStore.open(process.env['CHX_TEST_PG_URL']!):new SQLiteStore(join(dir,'db.sqlite')),first=new IntegrityStore(a,join(dir,'refs'),context),second=new IntegrityStore(b,join(dir,'refs'),context);
 try{
 for(const id of ids)await first.transact(id,()=>({state:{active:true,count:0},result:null}));
 let entered!:()=>void,release!:()=>void;const ready=new Promise<void>(r=>entered=r),hold=new Promise<void>(r=>release=r);let revoked=false;
 const commit=first.transactGuarded<{active:boolean;count:number},unknown,void>(ids[0]!,ids[1]!,async(row,_q,additional)=>{assert.equal((additional[ids[3]!]!.state as {active:boolean}).active,true);entered();await hold;return{state:{...row!.state,count:row!.state.count+1},result:undefined};},ids.slice(2));
 await ready;const revoke=second.transact<{active:boolean;count:number},void>(ids[3]!,row=>({state:{...row!.state,active:false},result:undefined})).then(()=>{revoked=true;});await delay(35);assert.equal(revoked,false);release();await Promise.all([commit,revoke]);
 const before=await first.reference(ids[0]!);await assert.rejects(first.transactGuarded<{active:boolean;count:number},unknown,void>(ids[0]!,ids[1]!,(_row,_q,additional)=>{if(!(additional[ids[3]!]!.state as {active:boolean}).active)throw Error('global revocation');throw Error('must deny');},ids.slice(2)),/global revocation/);assert.deepEqual(await first.reference(ids[0]!),before);assert.equal((await first.read<{count:number}>(ids[0]!))!.state.count,1);
 await assert.rejects(first.transactGuarded(ids[0]!,ids[1]!,()=>({state:{},result:null}),[ids[0]!]));
 }finally{await first.close();await second.close();rmSync(dir,{recursive:true,force:true});}
}
test('SQLite serializes all global guards against publication and preserves anchor on denied revocation',()=>guards(false));
test('PostgreSQL serializes all global guards against publication and preserves anchor on denied revocation',{skip:!process.env['CHX_TEST_PG_URL']},()=>guards(true));
