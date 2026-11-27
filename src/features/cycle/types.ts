export type CycleCategory = "mutadah" | "mubtadaah" | "mutahayyirah";

export type MutahayyirahSubtype =
  | "mutlaqah"
  | "dzakirah_waqt"
  | "dzakirah_adad";

export type BloodColor =
  | "hitam"
  | "merah"
  | "cokelat"
  | "kuning"
  | "keruh";

export type CycleSymptom =
  | "kram_perut"
  | "migrain"
  | "lelah"
  | "nyeri_punggung"
  | "mual"
  | "emosi_sensitif";

export interface DailyBloodRecord {
  color?: BloodColor;
  thick?: boolean;
  smelly?: boolean;
  clean?: boolean;
  symptoms?: CycleSymptom[];
}

export interface CycleLogInputs {
  is_nifas?: boolean;
  daily?: Record<string, DailyBloodRecord>;
}

export interface CycleProfileSettings {
  mutahayyirah_subtype?: MutahayyirahSubtype;
  remembered_start_day?: number;
  remembered_haid_days?: number;
  range_start_day?: number;
  range_end_day?: number;
}

export interface CycleProfile {
  user_id: string;
  category: CycleCategory;
  typical_haid_days: number;
  typical_suci_days: number;
  madzhab: string;
  settings: CycleProfileSettings;
}

export interface CycleLog {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string | null;
  inputs: CycleLogInputs;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type DayStatus =
  | "suci"
  | "haid_biyaqin"
  | "haid_masykuk"
  | "tuhr_masykuk"
  | "istihadhah"
  | "nifas"
  | "prediksi_haid";

export interface DayEvaluation {
  dateStr: string;
  status: DayStatus;
  dayNumber?: number;
  logId?: string;
  isNifas?: boolean;
  title: string;
  worshipNote: string;
}