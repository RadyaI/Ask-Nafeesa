import {
  EXTRA_LEVEL_STEP_XP,
  HUNGER_DECAY_PER_HOUR,
  LEVEL_THRESHOLDS,
  MOOD_LABELS,
  PET_COOLDOWN_MS,
  PET_MOOD_BOOST_MS,
  STAGE_LABELS,
} from "./constants";
import type { BuddyComputedStats, BuddyMood, BuddyStage, UserBuddy } from "./types";

export function getLevelInfo(xp: number) {
  const safeXp = Math.max(0, Math.floor(xp));
  const lastIndex = LEVEL_THRESHOLDS.length - 1;
  const maxThreshold = LEVEL_THRESHOLDS[lastIndex];

  if (safeXp >= maxThreshold) {
    const overflow = safeXp - maxThreshold;
    const extraLevels = Math.floor(overflow / EXTRA_LEVEL_STEP_XP);
    const level = LEVEL_THRESHOLDS.length + extraLevels;
    const currentLevelXp = overflow % EXTRA_LEVEL_STEP_XP;
    return {
      level,
      currentLevelXp,
      nextLevelXp: EXTRA_LEVEL_STEP_XP,
      levelProgress: currentLevelXp / EXTRA_LEVEL_STEP_XP,
    };
  }

  let levelIndex = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (safeXp >= LEVEL_THRESHOLDS[i]) {
      levelIndex = i;
    } else {
      break;
    }
  }

  const floorXp = LEVEL_THRESHOLDS[levelIndex];
  const ceilingXp = LEVEL_THRESHOLDS[levelIndex + 1];
  const span = Math.max(1, ceilingXp - floorXp);
  const currentLevelXp = safeXp - floorXp;

  return {
    level: levelIndex + 1,
    currentLevelXp,
    nextLevelXp: span,
    levelProgress: Math.min(1, Math.max(0, currentLevelXp / span)),
  };
}

export function getStageFromLevel(level: number): BuddyStage {
  if (level >= 6) {
    return "sakura";
  }
  if (level >= 3) {
    return "little";
  }
  return "bud";
}

export function computeEffectiveHunger(
  storedHunger: number,
  lastFedAt: string,
  nowMs: number = Date.now()
): number {
  const fedTime = new Date(lastFedAt).getTime();
  if (Number.isNaN(fedTime)) {
    return Math.min(100, Math.max(0, storedHunger));
  }
  const hoursElapsed = Math.max(0, (nowMs - fedTime) / (1000 * 60 * 60));
  const decayed = Math.floor(storedHunger - hoursElapsed * HUNGER_DECAY_PER_HOUR);
  return Math.min(100, Math.max(0, decayed));
}

export function computeMood(
  effectiveHunger: number,
  lastPettedAt: string | null,
  nowMs: number = Date.now()
): BuddyMood {
  if (effectiveHunger >= 50) {
    return "happy";
  }

  if (effectiveHunger >= 20) {
    if (lastPettedAt) {
      const petTime = new Date(lastPettedAt).getTime();
      if (!Number.isNaN(petTime) && nowMs - petTime <= PET_MOOD_BOOST_MS) {
        return "happy";
      }
    }
    return "hungry";
  }

  return "sleepy";
}

export function computeBuddyStats(
  buddy: UserBuddy,
  nowMs: number = Date.now()
): BuddyComputedStats {
  const { level, currentLevelXp, nextLevelXp, levelProgress } = getLevelInfo(buddy.xp);
  const stage = getStageFromLevel(level);
  const effectiveHunger = computeEffectiveHunger(buddy.hunger, buddy.last_fed_at, nowMs);
  const mood = computeMood(effectiveHunger, buddy.last_petted_at, nowMs);

  let petCooldownRemainingMs = 0;
  if (buddy.last_petted_at) {
    const petTime = new Date(buddy.last_petted_at).getTime();
    if (!Number.isNaN(petTime)) {
      const elapsed = nowMs - petTime;
      if (elapsed < PET_COOLDOWN_MS) {
        petCooldownRemainingMs = PET_COOLDOWN_MS - elapsed;
      }
    }
  }

  return {
    level,
    stage,
    stageLabel: STAGE_LABELS[stage],
    currentLevelXp,
    nextLevelXp,
    levelProgress,
    effectiveHunger,
    mood,
    moodLabel: MOOD_LABELS[mood],
    canPet: petCooldownRemainingMs === 0,
    petCooldownRemainingMs,
  };
}

export function formatCooldown(ms: number): string {
  if (ms <= 0) {
    return "Siap";
  }
  const totalMinutes = Math.ceil(ms / 60000);
  if (totalMinutes < 60) {
    return `${totalMinutes}m lagi`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) {
    return `${hours}j lagi`;
  }
  return `${hours}j ${minutes}m lagi`;
}

export function getMoodMessage(mood: BuddyMood, name: string): string {
  switch (mood) {
    case "happy":
      return `${name} merasa hangat dan semangat menemani ibadahmu hari ini.`;
    case "hungry":
      return `Perut ${name} mulai keroncongan. Yuk beri camilan manis!`;
    case "sleepy":
      return `${name} sedang mengantuk pelan sambil menunggumu kembali.`;
  }
}