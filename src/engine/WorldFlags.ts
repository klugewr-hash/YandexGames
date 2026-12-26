import type { WorldFlags } from './types';

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function createDefaultWorldFlags(): WorldFlags {
  return {
    loyalty: 0,
    humanity: 0,
    breach: 0,
    lucidity: 100,
    fixableHelped: 0,
    fixableDenied: 0,
    interrogationsCount: 0,
    uvChecksCount: 0,
    spoofedCallsBlocked: 0,
    doorKnocksSurvived: 0,
    motherFundPaid: 0,
    motherFundGoal: 1200,
    npcDecisions: {},
    deniedVoices: [],
    discoveredClues: [],
    collectedTapes: []
  };
}

export function sanitizeWorldFlags(raw: Partial<WorldFlags> | null | undefined): WorldFlags {
  const base = createDefaultWorldFlags();
  if (!raw || typeof raw !== 'object') return base;

  const npcDecisions: Record<string, string> = {};
  if (raw.npcDecisions && typeof raw.npcDecisions === 'object') {
    for (const [k, v] of Object.entries(raw.npcDecisions)) {
      if (typeof k === 'string' && typeof v === 'string') {
        npcDecisions[k.slice(0, 48)] = v.slice(0, 48);
      }
    }
  }

  const deniedVoices = Array.isArray(raw.deniedVoices)
    ? Array.from(
        new Set(
          raw.deniedVoices
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 48))
        )
      )
    : [];

  const discoveredClues = Array.isArray(raw.discoveredClues)
    ? Array.from(new Set(raw.discoveredClues.filter((x): x is string => typeof x === 'string')))
    : [];

  const collectedTapes = Array.isArray(raw.collectedTapes)
    ? Array.from(new Set(raw.collectedTapes.filter((x): x is string => typeof x === 'string')))
    : [];

  return {
    loyalty: clampNum(raw.loyalty, -50, 100, 0),
    humanity: clampNum(raw.humanity, -50, 100, 0),
    breach: clampNum(raw.breach, 0, 100, 0),
    lucidity: clampNum(raw.lucidity, 0, 100, 100),
    fixableHelped: clampNum(raw.fixableHelped, 0, 1000, 0),
    fixableDenied: clampNum(raw.fixableDenied, 0, 1000, 0),
    interrogationsCount: clampNum(raw.interrogationsCount, 0, 10000, 0),
    uvChecksCount: clampNum(raw.uvChecksCount, 0, 10000, 0),
    spoofedCallsBlocked: clampNum(raw.spoofedCallsBlocked, 0, 1000, 0),
    doorKnocksSurvived: clampNum(raw.doorKnocksSurvived, 0, 1000, 0),
    motherFundPaid: clampNum(raw.motherFundPaid, 0, 10000, 0),
    motherFundGoal: clampNum(raw.motherFundGoal, 400, 10000, 1200),
    npcDecisions,
    deniedVoices,
    discoveredClues,
    collectedTapes
  };
}

export interface WorldFlagsDelta {
  loyalty?: number;
  humanity?: number;
  breach?: number;
  lucidity?: number;
  fixableHelped?: number;
  fixableDenied?: number;
  interrogationsCount?: number;
  uvChecksCount?: number;
  spoofedCallsBlocked?: number;
  doorKnocksSurvived?: number;
  motherFundPaid?: number;
  npcDecision?: [string, string];
  deniedVoice?: string;
  clueId?: string;
  tapeId?: string;
}

export function applyWorldFlagsDelta(current: WorldFlags, delta: WorldFlagsDelta): WorldFlags {
  const next: WorldFlags = {
    ...current,
    loyalty: clampNum(current.loyalty + (delta.loyalty ?? 0), -50, 100, current.loyalty),
    humanity: clampNum(current.humanity + (delta.humanity ?? 0), -50, 100, current.humanity),
    breach: clampNum(current.breach + (delta.breach ?? 0), 0, 100, current.breach),
    lucidity: clampNum(current.lucidity + (delta.lucidity ?? 0), 0, 100, current.lucidity),
    fixableHelped: clampNum(
      current.fixableHelped + (delta.fixableHelped ?? 0),
      0,
      1000,
      current.fixableHelped
    ),
    fixableDenied: clampNum(
      current.fixableDenied + (delta.fixableDenied ?? 0),
      0,
      1000,
      current.fixableDenied
    ),
    interrogationsCount: clampNum(
      current.interrogationsCount + (delta.interrogationsCount ?? 0),
      0,
      10000,
      current.interrogationsCount
    ),
    uvChecksCount: clampNum(
      current.uvChecksCount + (delta.uvChecksCount ?? 0),
      0,
      10000,
      current.uvChecksCount
    ),
    spoofedCallsBlocked: clampNum(
      current.spoofedCallsBlocked + (delta.spoofedCallsBlocked ?? 0),
      0,
      1000,
      current.spoofedCallsBlocked
    ),
    doorKnocksSurvived: clampNum(
      current.doorKnocksSurvived + (delta.doorKnocksSurvived ?? 0),
      0,
      1000,
      current.doorKnocksSurvived
    ),
    motherFundPaid: clampNum(
      current.motherFundPaid + (delta.motherFundPaid ?? 0),
      0,
      10000,
      current.motherFundPaid
    ),
    npcDecisions: { ...current.npcDecisions },
    deniedVoices: [...current.deniedVoices],
    discoveredClues: [...current.discoveredClues],
    collectedTapes: [...current.collectedTapes]
  };

  if (delta.npcDecision) {
    next.npcDecisions[delta.npcDecision[0]] = delta.npcDecision[1];
  }
  if (delta.deniedVoice && !next.deniedVoices.includes(delta.deniedVoice)) {
    next.deniedVoices.push(delta.deniedVoice);
  }
  if (delta.clueId && !next.discoveredClues.includes(delta.clueId)) {
    next.discoveredClues.push(delta.clueId);
  }
  if (delta.tapeId && !next.collectedTapes.includes(delta.tapeId)) {
    next.collectedTapes.push(delta.tapeId);
  }
  return next;
}

export function computeInvestigationProgress(
  flags: WorldFlags,
  totalClues: number,
  totalTapes: number,
  completedNight = 0,
  autoUnlockClueIds: string[] = [],
  autoUnlockTapeIds: string[] = []
): number {
  const denom = Math.max(1, totalClues + totalTapes);
  const clueSet = new Set([...flags.discoveredClues, ...autoUnlockClueIds]);
  const tapeSet = new Set([...flags.collectedTapes, ...autoUnlockTapeIds]);
  const found = Math.min(totalClues, clueSet.size) + Math.min(totalTapes, tapeSet.size);
  void completedNight;
  return Math.min(100, Math.round((found / denom) * 100));
}
