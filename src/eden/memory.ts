import { digest } from '../genesis/model.js';

export interface EdenMissionBinding {
  organizationId: string;
  missionId: string;
  guardianId: string;
}

export function edenMemoryStoreId(organizationId: string): string {
  if (!/^ORG-[A-F0-9-]{36}$/.test(organizationId)) throw new TypeError('Organización EDEN inválida');
  return 'eden-memory-' + digest(organizationId).slice(0, 32);
}

export function validEdenMissionBinding(value: unknown): value is EdenMissionBinding {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const binding = value as Record<string, unknown>;
  return Object.keys(binding).sort().join(',') === 'guardianId,missionId,organizationId'
    && typeof binding.organizationId === 'string' && /^ORG-[A-F0-9-]{36}$/.test(binding.organizationId)
    && typeof binding.missionId === 'string' && /^EDEN-MISSION-[A-F0-9-]{36}$/.test(binding.missionId)
    && typeof binding.guardianId === 'string' && /^CHX-(0[1-9]|1[0-2])$/.test(binding.guardianId);
}
