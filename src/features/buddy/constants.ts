import type { BuddyMood, BuddyStage, SnackItem } from "./types";

export const HUNGER_DECAY_PER_HOUR = 4;

export const PET_COOLDOWN_HOURS = 4;

export const PET_COOLDOWN_MS = PET_COOLDOWN_HOURS * 60 * 60 * 1000;

export const PET_MOOD_BOOST_MS = 2 * 60 * 60 * 1000;

export const PET_XP_GAIN = 5;

export const LEVEL_THRESHOLDS = [
  0,
  80,
  200,
  350,
  520,
  700,
  950,
  1250,
  1600,
  2000,
] as const;

export const EXTRA_LEVEL_STEP_XP = 450;

export const STAGE_LABELS: Record<BuddyStage, string> = {
  bud: "Kuncup Sakura",
  little: "Mochi Kecil",
  sakura: "Mochi Sakura",
};

export const MOOD_LABELS: Record<BuddyMood, string> = {
  happy: "Bahagia",
  hungry: "Lapar",
  sleepy: "Mengantuk",
};

export const BUDDY_COLORS = {
  primary50: "#FFF2F6",
  primary100: "#FFE4ED",
  primary300: "#F79EC0",
  primary400: "#EE6D9F",
  primary500: "#DA417D",
  primary600: "#B8285A",
  sakura50: "#FFF9FB",
  sakura100: "#FFF0F5",
  sakura200: "#FFE0EB",
  sakura300: "#FFC2D8",
  sakura400: "#F598B9",
  surface: "#FFFFFF",
  canvas: "#FFF9FB",
  ink: "#2D1E24",
  muted: "#7E6B73",
  line: "#F2DCE4",
  moodHappy: "#DA417D",
  moodHungry: "#E3924B",
  moodSleepy: "#A187BE",
  leafSoft: "#8FBC94",
} as const;

export const MOOD_DOT_COLORS: Record<BuddyMood, string> = {
  happy: BUDDY_COLORS.moodHappy,
  hungry: BUDDY_COLORS.moodHungry,
  sleepy: BUDDY_COLORS.moodSleepy,
};

export const SNACK_ITEMS: readonly SnackItem[] = [
  {
    id: "sakura_tea",
    name: "Teh Sakura",
    description: "Seduhan kelopak sakura hangat dan menenangkan",
    cost: 10,
    hungerGain: 20,
    xpGain: 15,
    icon: "cafe-outline",
  },
  {
    id: "pink_dango",
    name: "Dango Pink",
    description: "Kue beras manis lembut bernuansa musim semi",
    cost: 20,
    hungerGain: 40,
    xpGain: 35,
    icon: "flower-outline",
  },
  {
    id: "strawberry_mochi",
    name: "Mochi Stroberi",
    description: "Camilan spesial isi stroberi segar favorit Mochi",
    cost: 35,
    hungerGain: 65,
    xpGain: 65,
    icon: "heart-outline",
  },
];