import type { DeveloperScan } from '../eden/developer.js';

export interface RepairAction {
  rule: string;
  label: string;
  severity: 'critico' | 'alto' | 'medio' | 'bajo';
  occurrences: number;
  lines: number[];
  recommendation: string;
  automaticChange: false;
  requiresHumanApproval: true;
}
export interface RepairDiagnosis {
  status: 'requiere_atencion' | 'sin_hallazgos';
  summary: string;
  actions: RepairAction[];
  requiresHumanApproval: true;
  executable: false;
}
/** Convierte hallazgos estáticos en una lista priorizada; no genera ni aplica parches. */
export function diagnoseRepair(scan: DeveloperScan): RepairDiagnosis {
  const groups = new Map<string, RepairAction>();
  for (const finding of scan.findings) {
    const current = groups.get(finding.rule);
    if (current) {
      current.occurrences++;
      if (finding.line > 0 && !current.lines.includes(finding.line)) current.lines.push(finding.line);
    } else {
      groups.set(finding.rule, {
        rule: finding.rule,
        label: finding.label,
        severity: finding.severity,
        occurrences: 1,
        lines: finding.line > 0 ? [finding.line] : [],
        recommendation: finding.need,
        automaticChange: false,
        requiresHumanApproval: true,
      });
    }
  }
  const rank = { critico: 0, alto: 1, medio: 2, bajo: 3 } as const;
  const actions = [...groups.values()].sort((a, b) =>
    rank[a.severity] - rank[b.severity] || a.rule.localeCompare(b.rule));
  for (const action of actions) action.lines.sort((a, b) => a - b);
  return {
    status: actions.length ? 'requiere_atencion' : 'sin_hallazgos',
    summary: actions.length
      ? actions.length + ' tipos de hallazgo requieren revisión humana; ' +
        actions.reduce((sum, action) => sum + action.occurrences, 0) + ' ocurrencias.'
      : 'El escáner no encontró coincidencias; esto no certifica seguridad ni corrección.',
    actions,
    requiresHumanApproval: true,
    executable: false,
  };
}
