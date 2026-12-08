import assert from 'node:assert/strict';
import {digest,verifySigned,fingerprint,type Signed} from '../genesis/model.js';
import {verifyQueue,type QueueState} from '../operation/queue.js';
import {verifyMemorySnapshot,type MemoryState} from '../memory/engine.js';
import {verifyCouncil} from './engine.js';
import type {ConsoleCouncil} from '../console/council.js';
import {compare,comparableInput} from './benchmark.js';
import {executionPlan,type Cycle} from './model.js';
type CouncilView=NonNullable<Awaited<ReturnType<ConsoleCouncil['view']>>>;
export interface AlbedrioPayload {
 schema:'CHX-ALBEDRIO-1';experiment:'ALBEDRIO-0001';order:'CHX-009';
 consoleEvidence:Signed<{council:CouncilView;operation:QueueState;memory:Signed<MemoryState>;humanPublic:string;rootPublic:string}>;
 comparison:ReturnType<typeof compare>;
 executions:{strategy:string;cycleId:string;elapsedMs:number;verifiedResults:number;toolCalls:number;queueAttempts:number}[];
 recovery:{controlled:boolean;state:QueueState;staleRejected:boolean;singleCommittedResult:boolean;reopened:boolean;tokens:number;processReceipts:{pid:number;alive:boolean;events:unknown[];exit:{code:number|null;signal:string|null}}[]};
 modelCanaryRequests:number;modelCalls:number;inferenceTokens:number;processesStopped:boolean;consoleStopped:boolean;ownedPids:number[];error:null;
}
export function verifyAlbedrio(proof:Signed<AlbedrioPayload>,root:string){
 verifySigned(proof,root);const p=proof.payload,e=p.consoleEvidence.payload;
 assert.equal(p.schema,'CHX-ALBEDRIO-1');assert.equal(p.experiment,'ALBEDRIO-0001');assert.equal(p.order,'CHX-009');assert.equal(p.error,null);
 assert.equal(p.modelCalls,0);assert.equal(p.modelCanaryRequests,0);assert.equal(p.inferenceTokens,0);assert.equal(p.processesStopped,true);assert.equal(p.consoleStopped,true);
 verifySigned(p.consoleEvidence,root);assert.equal(fingerprint(e.rootPublic),fingerprint(root));
 assert.equal(verifyCouncil(e.council.proof,root),true);assert.equal(e.humanPublic,e.council.proof.payload.policy.payload.authority);
 assert.equal(verifyQueue(e.operation,root),true);assert.equal(e.operation.emergency,true);
 const items=e.council.cycles;assert.equal(items.length,6);assert.equal(Object.keys(e.council.proof.payload.cycles).length,items.length);
 for(const item of items){assert.deepEqual(item.cycle,e.council.proof.payload.cycles[item.cycle.id]);if(item.cycle.strategy==='council')assert.equal(item.cycle.decisions.length,12);assert.equal(item.cycle.resources.modelCalls,0);}
 const actual=items.find(c=>c.cycle.id==='ALBEDRIO-0001-REAL')!,reference=items.find(c=>c.cycle.id==='ALBEDRIO-0001-REFERENCE')!;
 assert.ok(actual&&reference);assert.equal(comparableInput(actual.cycle),comparableInput(reference.cycle));
 assert.equal(actual.cycle.observations[0]!.source.kind,'real');assert.equal(actual.cycle.observations[0]!.need,true);
 assert.ok(actual.cycle.proposals[0]!.votes.some(v=>v.vote==='against'));assert.ok(actual.cycle.proposals[0]!.votes.some(v=>v.conflict&&v.vote==='abstain'));
 for(const item of [actual,reference]){
  const proposal=item.cycle.proposals.find(p=>p.status==='recommended')!,plan=executionPlan(item.cycle.id,proposal),job=e.operation.jobs[plan.missionId]!,grant=e.council.proof.payload.grants[item.cycle.id]!;
  assert.ok(job&&grant);verifySigned(grant,e.humanPublic);assert.equal(grant.payload.queueId,e.operation.policy.payload.storeId);
  assert.equal(grant.payload.planHash,digest(plan));assert.equal(job.status,'completed');assert.equal(job.attempts,1);assert.deepEqual(item.job,job);
  assert.equal(job.spec.kind,'collective-mission');if(job.spec.kind!=='collective-mission')throw new Error('Spec incorrecta');
  assert.equal(job.spec.council?.authorizationHash,digest(grant));assert.equal(job.result?.collective?.model.tokens,0);assert.equal(job.result?.collective?.tasks.length,3);
  const committed=e.operation.events.find(event=>event.kind==='result.committed'&&event.subjectHash===digest(digest(job.completion)));
  assert.ok(committed);assert.ok(committed.at<grant.payload.expiresAt&&committed.at<item.cycle.expiresAt);
 }
 assert.equal(Object.keys(e.operation.jobs).length,2);assert.equal(e.operation.units,2);
 const cases:{scenario:'real'|'insufficient'|'healthy'|'veto'|'costly';cycle:Cycle}[]=[{scenario:'real',cycle:actual.cycle}];
 for(const scenario of ['insufficient','healthy','veto','costly'] as const){const c=items.find(c=>c.cycle.id==='ALBEDRIO-0001-'+scenario.toUpperCase())!;assert.ok(c);assert.ok(c.cycle.observations.every(o=>o.source.kind==='controlled'));assert.equal(c.authorization,null);cases.push({scenario,cycle:c.cycle});}
 const veto=cases.find(c=>c.scenario==='veto')!.cycle.proposals[0]!;assert.equal(veto.status,'vetoed');assert.equal(veto.veto?.rule,11);assert.ok(veto.votes.filter(v=>v.vote==='favor').length>=7);
 const expected=compare(cases),strip=(rows:typeof expected.rows)=>rows.map(({elapsedMs:_time,...row})=>row);
 assert.equal(p.comparison.criteriaHash,expected.criteriaHash);assert.deepEqual(strip(p.comparison.rows),strip(expected.rows));assert.equal(p.comparison.superiorityDemonstrated,false);
 assert.ok(p.comparison.rows.every(r=>Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0&&r.falsePositives===0));
 assert.equal(p.executions.length,2);assert.ok(p.executions.every(x=>x.verifiedResults===1&&x.queueAttempts===1&&x.toolCalls===6&&x.elapsedMs>0));
 verifySigned(e.memory,e.humanPublic);assert.equal(verifyMemorySnapshot(e.memory.payload,e.humanPublic),true);
 const learning=e.memory.payload.records.filter(r=>r.source.id===actual.cycle.id);assert.equal(learning.length,2);assert.ok(learning.every(r=>r.status==='valid'&&r.confidence==='reviewed'&&r.admission));
 assert.deepEqual(learning.map(r=>r.scope).sort(),['collective','individual']);
 const mainJob=e.operation.jobs[executionPlan(actual.cycle.id,actual.cycle.proposals[0]!).missionId]!;
 for(const r of learning)assert.equal(r.source.digest,digest({completion:mainJob.completion,report:mainJob.result!.collective!.report}));
 const recovery=p.recovery;assert.equal(recovery.controlled,true);assert.equal(verifyQueue(recovery.state,root),true);assert.equal(recovery.staleRejected,true);assert.equal(recovery.reopened,true);assert.equal(recovery.singleCommittedResult,true);assert.equal(recovery.tokens,0);
 assert.equal(recovery.state.jobs['OPERACION-ALBEDRIO-RECOVER']?.attempts,2);assert.equal(recovery.state.jobs['OPERACION-ALBEDRIO-RECOVER']?.status,'completed');assert.equal(recovery.state.jobs['OPERACION-ALBEDRIO-CANCEL']?.status,'cancelled');assert.equal(recovery.state.jobs['OPERACION-ALBEDRIO-CANCEL']?.result,null);
 assert.equal(recovery.processReceipts.length,3);assert.ok(recovery.processReceipts.every(r=>!r.alive&&(Number.isInteger(r.exit.code)||typeof r.exit.signal==='string')));
 return{verified:true,experiment:p.experiment,cycles:items.length,individualDecisions:items.filter(c=>c.cycle.strategy==='council').reduce((n,c)=>n+c.cycle.decisions.length,0),realResults:2,modelCalls:0,inferenceTokens:0,processesStopped:true,rootFingerprint:fingerprint(root)};
}
