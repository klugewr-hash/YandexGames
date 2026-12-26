import achievementsJson from '../config/achievements.json';
import type { AchievementConfig, AchievementId, EndingId, SaveData, WorldFlags } from './types';

export const ACHIEVEMENTS: AchievementConfig[] = achievementsJson as AchievementConfig[];

export const ALL_ENDING_IDS: EndingId[] = [
  'perfect_protocol',
  'witness',
  'last_barrier',
  'escape_fog',
  'cold_observer',
  'paranoia_master',
  'narrow_escape'
];

export interface AchievementEvalContext {
  save: SaveData;
  worldFlags: WorldFlags;
  unlockedEndings: EndingId[];
  unlockedAchievements: AchievementId[];
  investigationProgress: number;
  lastNightCompleted?: number;
  lastNightMistakes?: number;
  totalAnomalyTypes: number;
  maxStoryNight: number;
}

export function evaluateAchievements(ctx: AchievementEvalContext): AchievementId[] {
  const owned = new Set<AchievementId>(ctx.unlockedAchievements);
  const next = new Set<AchievementId>(ctx.unlockedAchievements);

  if (ctx.save.completedNights.includes(1) || (ctx.lastNightCompleted ?? 0) >= 1) {
    next.add('first_shift');
  }
  if (typeof ctx.lastNightCompleted === 'number' && ctx.lastNightCompleted >= 1 && ctx.lastNightMistakes === 0) {
    next.add('clean_shift');
  }
  if (ctx.worldFlags.fixableHelped >= 3) {
    next.add('good_samaritan');
  }
  if (ctx.worldFlags.uvChecksCount >= 10) {
    next.add('uv_inspector');
  }
  if (ctx.worldFlags.spoofedCallsBlocked >= 3) {
    next.add('echo_hunter');
  }
  if (ctx.worldFlags.doorKnocksSurvived >= 1) {
    next.add('iron_door');
  }
  if (ctx.worldFlags.motherFundPaid >= ctx.worldFlags.motherFundGoal) {
    next.add('mother_saved');
  }
  if (ctx.investigationProgress >= 80) {
    next.add('detective_full');
  }
  if (ctx.save.discoveredAnomalies.length >= ctx.totalAnomalyTypes) {
    next.add('almanac_master');
  }
  if (ctx.save.completedNights.includes(ctx.maxStoryNight)) {
    next.add('full_campaign');
  }
  if (ctx.unlockedEndings.includes('paranoia_master')) {
    next.add('paranoia_survivor');
  }
  if (ALL_ENDING_IDS.every((id) => ctx.unlockedEndings.includes(id))) {
    next.add('all_endings');
  }

  return Array.from(next).filter((id) => !owned.has(id));
}
