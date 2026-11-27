import {
  addDays,
  differenceInCalendarDays,
  format,
  isAfter,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import {
  BloodColor,
  CycleLog,
  CycleProfile,
  DailyBloodRecord,
  DayEvaluation,
  DayStatus,
} from "./types";

const MAX_HAID_DAYS = 15;
const MIN_SUCI_DAYS = 15;
const MAX_NIFAS_DAYS = 60;

const COLOR_RANK: Record<BloodColor, number> = {
  hitam: 5,
  merah: 4,
  cokelat: 3,
  kuning: 2,
  keruh: 1,
};

export function formatHijriDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

export function getBloodStrengthScore(record?: DailyBloodRecord): number {
  if (!record || record.clean || !record.color) return 0;
  const rank = COLOR_RANK[record.color] ?? 0;
  const extra = (record.thick ? 1 : 0) + (record.smelly ? 1 : 0);
  return rank + extra;
}

export function isStrongBlood(record?: DailyBloodRecord): boolean {
  if (!record || record.clean) return false;
  if (!record.color) return true;
  const score = getBloodStrengthScore(record);
  return score >= 5 || record.color === "hitam" || record.color === "merah";
}

export function getStatusMeta(status: DayStatus): {
  title: string;
  worshipNote: string;
} {
  switch (status) {
    case "haid_biyaqin":
      return {
        title: "Masa Haid",
        worshipNote:
          "Sholat fardhu dan puasa gugur (sholat tidak di-qadha). Wajib mandi besar setelah darah berhenti.",
      };
    case "haid_masykuk":
      return {
        title: "Haid Masykuk (Ragu)",
        worshipNote:
          "Hukumnya seperti haid dalam larangan ibadah, namun wajib meng-qadha puasa Ramadhan yang ditinggalkan.",
      };
    case "tuhr_masykuk":
      return {
        title: "Tuhr Masykuk (Wajib Ihtiyat)",
        worshipNote:
          "Wajib tetap sholat dan puasa Ramadhan. Wajib mandi setiap kali hendak sholat fardhu setelah masuk waktunya.",
      };
    case "istihadhah":
      return {
        title: "Istihadhah",
        worshipNote:
          "Tetap wajib sholat 5 waktu dan puasa. Bersihkan darah, gunakan pembalut, lalu wudhu setiap masuk waktu sholat.",
      };
    case "nifas":
      return {
        title: "Masa Nifas",
        worshipNote:
          "Kewajiban sholat dan puasa gugur hingga darah nifas berhenti (maksimal 60 hari).",
      };
    case "prediksi_haid":
      return {
        title: "Perkiraan Haid",
        worshipNote:
          "Estimasi jadwal haid berikutnya. Ibadah tetap berjalan normal sampai darah benar-benar keluar.",
      };
    default:
      return {
        title: "Masa Suci",
        worshipNote: "Semua kewajiban ibadah fardhu berlaku normal.",
      };
  }
}

export function getCycleAverages(
  profile?: CycleProfile | null,
  logs: CycleLog[] = []
) {
  const defaultHaid = profile?.typical_haid_days || 7;
  const defaultSuci = profile?.typical_suci_days || 21;
  const defaultCycleLength = defaultHaid + defaultSuci;

  const haidLogs = logs
    .filter((l) => !l.inputs?.is_nifas && l.end_date)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  if (haidLogs.length < 2) {
    return {
      avgHaidDays: defaultHaid,
      avgCycleLength: defaultCycleLength,
      isEstimated: true,
    };
  }

  let totalDiff = 0;
  let validPairs = 0;

  for (let i = 1; i < haidLogs.length; i++) {
    const prev = parseISO(haidLogs[i - 1].start_date);
    const curr = parseISO(haidLogs[i].start_date);
    const diff = differenceInCalendarDays(curr, prev);
    if (diff >= 15 && diff <= 60) {
      totalDiff += diff;
      validPairs += 1;
    }
  }

  return {
    avgHaidDays: defaultHaid,
    avgCycleLength:
      validPairs > 0 ? Math.round(totalDiff / validPairs) : defaultCycleLength,
    isEstimated: validPairs === 0,
  };
}

export function buildCalendarMap(
  logs: CycleLog[],
  profile?: CycleProfile | null,
  referenceDate: Date = new Date()
): Record<string, DayEvaluation> {
  const map: Record<string, DayEvaluation> = {};
  const today = startOfDay(referenceDate);
  const { avgHaidDays, avgCycleLength } = getCycleAverages(profile, logs);
  const category = profile?.category || "mutadah";
  const settings = profile?.settings || {};

  const sortedLogs = [...logs].sort((a, b) =>
    a.start_date.localeCompare(b.start_date)
  );

  let lastValidHaidEnd: Date | null = null;
  let lastNifasEnd: Date | null = null;
  let lastNifasDuration = 0;

  for (const log of sortedLogs) {
    const start = startOfDay(parseISO(log.start_date));
    const isNifas = Boolean(log.inputs?.is_nifas);
    const dailyMap = log.inputs?.daily || {};

    const effectiveEnd = log.end_date
      ? startOfDay(parseISO(log.end_date))
      : isAfter(today, start)
      ? today
      : start;

    const totalDays = Math.max(
      1,
      differenceInCalendarDays(effectiveEnd, start) + 1
    );

    if (isNifas) {
      for (let i = 0; i < totalDays; i++) {
        const current = addDays(start, i);
        const dateStr = format(current, "yyyy-MM-dd");
        const dayNum = i + 1;
        const status: DayStatus =
          dayNum <= MAX_NIFAS_DAYS ? "nifas" : "istihadhah";
        const meta = getStatusMeta(status);
        map[dateStr] = {
          dateStr,
          status,
          dayNumber: dayNum,
          logId: log.id,
          isNifas: true,
          title: meta.title,
          worshipNote: meta.worshipNote,
        };
      }
      if (log.end_date) {
        lastNifasEnd = effectiveEnd;
        lastNifasDuration = totalDays;
      }
      continue;
    }

    let forcedIstihadhahUntil: Date | null = null;

    if (lastNifasEnd) {
      const gapAfterNifas = differenceInCalendarDays(start, lastNifasEnd) - 1;
      if (lastNifasDuration < MAX_NIFAS_DAYS && gapAfterNifas < MIN_SUCI_DAYS) {
        forcedIstihadhahUntil = addDays(lastNifasEnd, MIN_SUCI_DAYS);
      }
      lastNifasEnd = null;
    } else if (lastValidHaidEnd) {
      const gapAfterHaid = differenceInCalendarDays(start, lastValidHaidEnd) - 1;
      if (gapAfterHaid < MIN_SUCI_DAYS) {
        forcedIstihadhahUntil = addDays(lastValidHaidEnd, MIN_SUCI_DAYS);
      }
    }

    const dailyRecords = Array.from({ length: totalDays }, (_, i) => {
      const dateStr = format(addDays(start, i), "yyyy-MM-dd");
      return dailyMap[dateStr];
    });
    const hasTamyizData = dailyRecords.some((r) => r && r.color);

    let activeHaidCounter = 0;
    let currentHaidEndCandidate: Date | null = null;

    for (let i = 0; i < totalDays; i++) {
      const current = addDays(start, i);
      const dateStr = format(current, "yyyy-MM-dd");
      const dayOfMonth = current.getDate();
      const record = dailyMap[dateStr];
      let status: DayStatus = "haid_biyaqin";

      if (
        forcedIstihadhahUntil &&
        !isAfter(current, forcedIstihadhahUntil)
      ) {
        status = "istihadhah";
      } else if (category === "mutahayyirah") {
        const subtype = settings.mutahayyirah_subtype || "mutlaqah";
        if (subtype === "mutlaqah") {
          status = "tuhr_masykuk";
        } else if (subtype === "dzakirah_waqt") {
          const rStart = settings.remembered_start_day || 1;
          if (dayOfMonth < rStart) {
            status = "haid_masykuk";
          } else if (dayOfMonth === rStart) {
            status = "haid_biyaqin";
          } else if (dayOfMonth <= rStart + 14) {
            status = "tuhr_masykuk";
          } else {
            status = "istihadhah";
          }
        } else if (subtype === "dzakirah_adad") {
          const adad = settings.remembered_haid_days || avgHaidDays;
          const rangeStart = settings.range_start_day || 1;
          const rangeEnd = settings.range_end_day || rangeStart + adad - 1;
          const intersectStart = rangeEnd;
          const intersectEnd = rangeStart + adad - 1;

          if (dayOfMonth >= intersectStart && dayOfMonth <= intersectEnd) {
            status = "haid_biyaqin";
          } else if (dayOfMonth >= rangeStart && dayOfMonth < intersectStart) {
            status = "haid_masykuk";
          } else if (
            dayOfMonth > intersectEnd &&
            dayOfMonth <= rangeEnd + adad - 1
          ) {
            status = "tuhr_masykuk";
          } else {
            status = "istihadhah";
          }
        }
      } else {
        activeHaidCounter += 1;

        if (totalDays <= MAX_HAID_DAYS) {
          status = "haid_biyaqin";
        } else if (hasTamyizData) {
          const strong = isStrongBlood(record);
          if (strong && activeHaidCounter <= MAX_HAID_DAYS) {
            status = "haid_biyaqin";
          } else {
            status = "istihadhah";
          }
        } else {
          const limit = category === "mubtadaah" ? 1 : avgHaidDays;
          status = activeHaidCounter <= limit ? "haid_biyaqin" : "istihadhah";
        }
      }

      if (status === "haid_biyaqin") {
        currentHaidEndCandidate = current;
      }

      const meta = getStatusMeta(status);
      map[dateStr] = {
        dateStr,
        status,
        dayNumber: activeHaidCounter > 0 ? activeHaidCounter : i + 1,
        logId: log.id,
        title: meta.title,
        worshipNote: meta.worshipNote,
      };
    }

    if (!log.end_date && totalDays < avgHaidDays) {
      for (let i = totalDays; i < avgHaidDays; i++) {
        const futureDate = addDays(start, i);
        const dateStr = format(futureDate, "yyyy-MM-dd");
        const meta = getStatusMeta("prediksi_haid");
        map[dateStr] = {
          dateStr,
          status: "prediksi_haid",
          dayNumber: i + 1,
          logId: log.id,
          title: meta.title,
          worshipNote: meta.worshipNote,
        };
      }
    }

    if (currentHaidEndCandidate) {
      lastValidHaidEnd = currentHaidEndCandidate;
    }
  }

  const latestHaidLog = [...sortedLogs]
    .filter((l) => !l.inputs?.is_nifas)
    .pop();

  if (latestHaidLog) {
    const latestStart = startOfDay(parseISO(latestHaidLog.start_date));
    for (let cycle = 1; cycle <= 3; cycle++) {
      const nextStart = addDays(latestStart, avgCycleLength * cycle);
      for (let d = 0; d < avgHaidDays; d++) {
        const predDate = addDays(nextStart, d);
        const dateStr = format(predDate, "yyyy-MM-dd");
        if (!map[dateStr] && !isBefore(predDate, today)) {
          const meta = getStatusMeta("prediksi_haid");
          map[dateStr] = {
            dateStr,
            status: "prediksi_haid",
            dayNumber: d + 1,
            title: meta.title,
            worshipNote: meta.worshipNote,
          };
        }
      }
    }
  }

  return map;
}

export function getDayEvaluation(
  date: Date,
  map: Record<string, DayEvaluation>
): DayEvaluation {
  const dateStr = format(date, "yyyy-MM-dd");
  if (map[dateStr]) return map[dateStr];
  const meta = getStatusMeta("suci");
  return {
    dateStr,
    status: "suci",
    title: meta.title,
    worshipNote: meta.worshipNote,
  };
}

export function getNextPeriodDate(
  logs: CycleLog[],
  profile?: CycleProfile | null
): Date | null {
  const haidLogs = logs
    .filter((l) => !l.inputs?.is_nifas)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  if (haidLogs.length === 0) return null;
  const latest = haidLogs[haidLogs.length - 1];
  const { avgCycleLength } = getCycleAverages(profile, logs);
  return addDays(parseISO(latest.start_date), avgCycleLength);
}