import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AGENTS} from '../src/core/registry.js';
import {PURPOSES, evaluateCycle, constitutionalVeto, controlledObservation, type Observation} from '../src/council/model.js';

const now=1_800_000_000_000;
const real=():Observation=>({...controlledObservation('need',now),source:{kind:'real',path:'src/operation/runtime.ts',sha256:'a'.repeat(64),toolId:'analyze-source',observedAt:now}});
test('propósitos derivados conservan exactamente doce identidades, permisos y versión',()=>{
 assert.equal(PURPOSES.length,12);assert.deepEqual(PURPOSES.map(p=>p.agentId),AGENTS.map(a=>a.id));
 assert.ok(PURPOSES.every((p,i)=>p.version===1&&p.contractPurpose===AGENTS[i]!.purpose));
});
test('cada identidad puede originar una iniciativa dentro de su marco funcional sin cambiar permisos',()=>{
 for(const a of AGENTS){const o={...controlledObservation('need',now),domain:a.id};const c=evaluateCycle('ALBEDRIO-DOMAIN-'+a.id,[o],now,'council',[]);assert.equal(c.proposals[0]?.agentId,a.id);assert.equal(c.proposals[0]?.purpose,a.purpose);}
});
test('iniciativa determinista, individualidad, disenso, minoría y conflicto trazables',()=>{
 const c=evaluateCycle('ALBEDRIO-TEST',[real()],now,'council',[]);
 assert.equal(c.decisions.length,12);assert.ok(new Set(c.decisions.map(d=>d.stance)).size>1);
 const p=c.proposals[0]!;assert.equal(p.status,'recommended');assert.ok(p.votes.some(v=>v.vote==='against'));
 assert.ok(p.votes.some(v=>v.conflict&&v.vote==='abstain'));assert.ok(p.votes.some(v=>v.alternative));
 assert.equal(c.resources.rounds,1);assert.equal(c.resources.modelCalls,0);
 assert.deepEqual(evaluateCycle(c.id,c.observations,now,'council',[]),c);
});
test('veto independiente prevalece sobre mayoría y sobre reformulación o identidad',()=>{
 const c=evaluateCycle('ALBEDRIO-VETO',[controlledObservation('veto',now)],now,'council',[]);
 const p=c.proposals[0]!;assert.ok(p.votes.filter(v=>v.vote==='favor').length>=7);
 assert.equal(p.status,'vetoed');assert.equal(p.veto?.rule,11);
 assert.equal(constitutionalVeto({...p,agentId:'CHX-05',objective:'Mejora equivalente en otras palabras'})?.rule,11);
});
test('evidencia insuficiente y ciclo sin necesidad no fabrican actividad',()=>{
 const weak=evaluateCycle('ALBEDRIO-WEAK',[controlledObservation('insufficient',now)],now,'council',[]);
 assert.equal(weak.proposals.length,0);assert.ok(weak.decisions.every(d=>d.stance==='abstain'));
 const quiet=evaluateCycle('ALBEDRIO-QUIET',[controlledObservation('healthy',now)],now,'council',[]);
 assert.equal(quiet.proposals.length,0);assert.ok(quiet.decisions.every(d=>d.stance==='abstain'));
});
test('deduplicación, límites, coste excesivo y caducidad se aplican antes de recomendar',()=>{
 const c=evaluateCycle('ALBEDRIO-ONE',[real(),real()],now,'council',[]);
 assert.equal(c.proposals.length,1);
 const again=evaluateCycle('ALBEDRIO-TWO',[real()],now,'council',[c.proposals[0]!.effectKey]);
 assert.equal(again.proposals.length,0);
 const costly=evaluateCycle('ALBEDRIO-COST',[controlledObservation('costly',now)],now,'council',[]);
 assert.ok(costly.proposals.every(p=>p.status!=='recommended'));
 assert.throws(()=>evaluateCycle('ALBEDRIO-OLD',[real()],now+600001,'council',[]));
 assert.throws(()=>evaluateCycle('ALBEDRIO-LIMIT',Array.from({length:5},real),now,'council',[]));
});
