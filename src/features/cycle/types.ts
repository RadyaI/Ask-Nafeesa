export type CycleCategory = "mutadah" | "mubtadaah" | "mutahayyirah";

export type MutahayyirahSubtype =
  | "mutlaqah"
  | "dzakirah_waqt"
  | "dzakirah_adad";

export type BloodColor = "hitam" | "merah" | "cokelat" | "kuning" | "keruh";

export type CycleSymptom =
  | "kram_perut"
  | "migrain"
  | "lelah"
  | "nyeri_punggung"
  | "mual"
  | "emosi_sensitif";

export type CycleStatus =
  | "suci"
  | "haid_biyaqin"
  | "istihadhah"
  | "nifas"
  | "haid_masykuk"
  | "tuhr_masykuk"
  | "prediksi_haid";

export interface DailyBloodRecord {
  color?: BloodColor;
  thick?: boolean;
  smelly?: boolean;
  clean?: boolean; // Jeda bersih (Naqa')
  symptoms?: CycleSymptom[];
}

export interface CycleLogInputs {
  is_nifas?: boolean;
  daily?: Record<string, DailyBloodRecord>;
}

export interface CycleLog {
  id: string;
  user_id: string;
  start_date: string; // yyyy-MM-dd
  end_date: string | null; // yyyy-MM-dd | null
  inputs?: CycleLogInputs | null;
}

export interface MutahayyirahSettings {
  mutahayyirah_subtype?: MutahayyirahSubtype;
  remembered_start_day?: number; // 1-30
  remembered_haid_days?: number; // 1-15
  range_start_day?: number; // 1-30
  range_end_day?: number; // 1-30
  remembered_stop_time?: string; // Opsional, misal "Maghrib" atau "18:00"
}

export interface CycleProfile {
  user_id: string;
  category: CycleCategory;
  typical_haid_days: number;
  typical_suci_days: number;
  madzhab: "syafii";
  settings?: MutahayyirahSettings | null;
}

export interface DayEvaluation {
  dateStr: string;
  status: CycleStatus;
  title: string;
  worshipNote: string;
  actionItems: string[];
  dayNumber?: number;
  logId?: string;
  isNaqa?: boolean;
}