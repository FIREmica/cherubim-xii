import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function collectiveProviderCandidates(runtime: string, platform: NodeJS.Platform = process.platform): readonly string[] {
  if (platform === 'win32') {
    return [
      join(runtime, 'bin', 'llama-b13024', 'llama-server.exe'),
      join(runtime, 'bin', 'llama-server.exe'),
    ].filter(existsSync);
  }
  return [
    join(runtime, 'bin', 'llama-b13024', 'llama-server'),
    join(runtime, 'bin', 'llama-server'),
  ].filter(existsSync);
}
