import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifySigned } from '../src/genesis/model.js';
import { KeyVault } from '../src/custody/vault.js';
test('vault cifra claves, exige passphrase, no sobrescribe y separa raíz de supervisor', () => {
  const folder = mkdtempSync(join(tmpdir(), 'chx-vault-')); const path = join(folder, 'root.pem');
  const passphrase = 'synthetic-passphrase-ONLY-for-tests-123';
  try {
    const root = KeyVault.create(path, passphrase);
    assert.ok(readFileSync(path, 'utf8').includes('ENCRYPTED PRIVATE KEY'));
    assert.throws(() => KeyVault.create(path, passphrase));
    assert.throws(() => KeyVault.open(path, 'incorrecta'));
    assert.throws(() => KeyVault.create(join(folder, 'weak.pem'), '123'));
    const supervisor = KeyVault.create(join(folder, 'supervisor.pem'), passphrase);
    const payload = { action: 'prueba sintética' }; verifySigned(supervisor.signed(payload), supervisor.publicKey);
    assert.throws(() => verifySigned(supervisor.signed(payload), root.publicKey));
    assert.equal(KeyVault.open(path, passphrase).id, root.id);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});
