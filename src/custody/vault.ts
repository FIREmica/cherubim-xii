import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { canonical, fingerprint, type Signed } from '../genesis/model.js';
export class KeyVault {
  readonly publicKey: string;
  readonly id: string;
  private constructor(private readonly privateKey: KeyObject) {
    this.publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }).toString();
    this.id = fingerprint(this.publicKey);
  }
  static create(path: string, passphrase: string): KeyVault {
    if (passphrase.length < 24) throw new Error('Passphrase debe tener al menos 24 caracteres');
    const key = generateKeyPairSync('ed25519').privateKey;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, key.export({ type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase }), { flag: 'wx', mode: 0o600 });
    return new KeyVault(key);
  }
  static open(path: string, passphrase: string): KeyVault {
    const pem = readFileSync(path, 'utf8');
    if (!pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----')) throw new Error('Solo claves cifradas');
    const key = createPrivateKey({ key: pem, format: 'pem', passphrase });
    if (key.asymmetricKeyType !== 'ed25519') throw new Error('Tipo de clave no admitido');
    return new KeyVault(key);
  }
  signed<T>(payload: T): Signed<T> { return { payload: structuredClone(payload), signature: sign(null, Buffer.from(canonical(payload)), this.privateKey).toString('base64') }; }
}
