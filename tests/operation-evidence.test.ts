import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {digest} from '../src/genesis/model.js';
import {verifyQueue,type QueueState} from '../src/operation/queue.js';
import {planObjective} from '../src/collective/planner.js';
import {makeCollectiveSpec} from '../src/operation/tasks.js';

test('OPERACION-0001 conserva bytes firmados y verifica jobs estáticos sin progreso CHX-008',()=>{
 const bytes=readFileSync('docs/evidence/OPERACION-0001.json');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'a720ed82c80a65fa05f0e1f60dd418e26848890df2f0af179ca4a3126348e80c');
 const key=readFileSync('docs/evidence/OPERACION_ROOT.public.pem','utf8');
 const state=JSON.parse(bytes.toString()).payload.queue as QueueState;
 assert.equal(verifyQueue(state,key),true);
 const checked=JSON.parse(execFileSync(process.execPath,['scripts/verify-operation.mjs'],{encoding:'utf8',timeout:10000}));
 assert.equal(checked.result,'verified');assert.equal(checked.cycles,3);
 const invalid=structuredClone(state);Object.values(invalid.jobs)[0]!.progress=null as never;
 const {stateHash: _hash,...projection}=invalid;invalid.stateHash=digest(projection);
 assert.equal(verifyQueue(invalid,key),false);
 const collective=structuredClone(state),job=Object.values(collective.jobs)[0]!;
 job.spec=makeCollectiveSpec(planObjective('Diagnosticar recursos del equipo y el estado del repositorio','CHX008-MISSING-PROGRESS'));
 job.grant=null;job.result=null;job.completion=null;job.status='proposed';job.attempts=0;job.lease=null;
 collective.jobs={[job.spec.id]:job};collective.units=0;collective.attempts=0;
 const {stateHash: _collectiveHash,...body}=collective;collective.stateHash=digest(body);
 assert.equal(verifyQueue(collective,key),false);
});
