import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";

export type BuddyStage = "bud" | "little" | "sakura";

export type BuddyMood = "happy" | "hungry" | "sleepy";

export type SnackId = "sakura_tea" | "pink_dango" | "strawberry_mochi";

export type IoniconName = ComponentProps<typeof Ionicons>["name"];

export interface UserBuddy {
  id: string;
  user_id: string;
  name: string;
  xp: number;
  hunger: number;
  last_fed_at: string;
  last_petted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SnackItem {
  id: SnackId;
  name: string;
  description: string;
  cost: number;
  hungerGain: number;
  xpGain: number;
  icon: IoniconName;
}

export interface BuddyComputedStats {
  level: number;
  stage: BuddyStage;
  stageLabel: string;
  currentLevelXp: number;
  nextLevelXp: number;
  levelProgress: number;
  effectiveHunger: number;
  mood: BuddyMood;
  moodLabel: string;
  canPet: boolean;
  petCooldownRemainingMs: number;
}