// CHX-008-R: no hay saldo efectivo garantizado. No existe un interruptor de entorno.
export const INFERENCE_HOLD = 'Inferencia bloqueada: presupuesto histórico sin conciliar';
export function requireReconciledBudget(): void {throw new Error(INFERENCE_HOLD);}
