// Instrumentación de pruebas: aborta cualquier intento de red o subprocesos.
// No se presenta como sandbox para código hostil o como función del producto.
import net from 'node:net';
import tls from 'node:tls';
import http from 'node:http';
import https from 'node:https';
import dgram from 'node:dgram';
import dns from 'node:dns';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
const denied = (): never => { throw new Error('CHX_TEST_EXTERNAL_EFFECT_DENIED'); };
net.Socket.prototype.connect = denied;
net.Server.prototype.listen = denied;
tls.connect = denied;
http.request = denied; http.get = denied;
https.request = denied; https.get = denied;
dgram.createSocket = denied;
Reflect.set(dns, 'lookup', denied); Reflect.set(dns, 'resolve', denied);
dns.promises.lookup = denied; dns.promises.resolve = denied;
Reflect.set(childProcess, 'exec', denied); childProcess.execSync = denied;
Reflect.set(childProcess, 'execFile', denied); childProcess.execFileSync = denied;
childProcess.spawn = denied; childProcess.spawnSync = denied; childProcess.fork = denied;
globalThis.fetch = denied;
syncBuiltinESMExports();
