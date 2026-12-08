import type { Signed } from '../genesis/model.js';
import type {Accounting} from './accounting.js';
import type {Reconciliation} from './accounting.js';
import type {IntegrityPoint} from '../persistence/integrity.js';
export interface Policy {kind:'ai-policy';version:1;ledgerId:string;provider:'llama-cpp'|'ollama';endpoint:string;model:string;authorityPublicKey:string;maxInputTokens:number;maxOutputTokens:number;globalTokens:number;missionTokens:number;agentTokens:number;maxCalls:number;timeoutMs:number;expiresAt:number}
export interface Grant {kind:'ai-grant';missionId:string;policyHash:string;agents:string[];tokenLimit:number;perAgentLimit:number;expiresAt:number;nonce:string}
export interface Request {id:string;missionId:string;agentId:string;evidence:{id:string;text:string}}
export interface Reply {agentId:string;label:'urgent'|'routine';evidenceIds:string[];summary:string}
export interface Usage {inputTokens:number;outputTokens:number}
export interface ProviderRequest extends Request {model:string;system:string;maxInputTokens:number;maxOutputTokens:number}
export interface ProviderResponse extends Usage {model:string;text:string;finishReason:string}
export interface Provider {readonly id:Policy['provider'];readonly endpoint:string;countInputTokens?(request:ProviderRequest,signal:AbortSignal):Promise<number|null>;generate(request:ProviderRequest,signal:AbortSignal):Promise<ProviderResponse>}
export interface Receipt {id:string;missionId:string;agentId:string;requestHash:string;status:'reserved'|'completed'|'rejected'|'indeterminate'|'cancelled';reservedTokens:number;usage:Usage|null;output:Reply|null;outputDigest:string|null;model:string;attempted?:boolean}
export interface Mission {grant:Signed<Grant>;status:'authorized'|'cancelled'|'completed'}
export interface Event {seq:number;kind:string;detail:string;previous:string;hash:string}
export interface State {policy:Signed<Policy>;missions:Record<string,Mission>;calls:Record<string,Receipt>;nonces:string[];suspended:boolean;events:Event[];stateHash:string;accounting?:Accounting;reconciliations?:Signed<Reconciliation>[]}
export interface AIProof {schema:'CHX-AI-EVIDENCE-1';state:State;integrity?:IntegrityPoint}
export type SignedAIProof=Signed<AIProof>;
export interface Control {kind:'cancel'|'complete'|'recover';missionId:string;nonce:string}
