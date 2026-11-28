import {
  addDays,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isAfter,
  isBefore,
  parseISO,
  startOfDay,
} from "date-fns";
import {
  BloodColor,
  CycleLog,
  CycleProfile,
  CycleStatus,
  DailyBloodRecord,
  DayEvaluation,
} from "./types";

const MAX_HAID_DAYS = 15;
const MIN_SUCI_DAYS = 15;
const MAX_NIFAS_DAYS = 60;
const STANDARD_CYCLE_MONTH = 30;

const COLOR_STRENGTH: Record<BloodColor, number> = {
  hitam: 5,
  merah: 4,
  cokelat: 3,
  kuning: 2,
  keruh: 1,
};

interface MergedCycleGroup {
  primaryLogId: string;
  start: Date;
  end: Date;
  isNifas: boolean;
  daily: Record<string, DailyBloodRecord>;
  logIdByDate: Record<string, string>;
}

/**
 * Menghitung skor kekuatan darah sesuai ekuivalensi Mazhab Syafi'i:
 * Warna (1-5) + Kental (+1) + Berbau (+1)
 * Contoh: Merah + Kental (5) setara dengan Cokelat + Kental + Bau (5).
 */
function getBloodScore(record?: DailyBloodRecord): number | null {
  if (!record || record.clean || !record.color) return null;
  let score = COLOR_STRENGTH[record.color];
  if (record.thick) score += 1;
  if (record.smelly) score += 1;
  return score;
}

/**
 * Metadata status hukum & checklist ibadah praktis sesuai Mazhab Syafi'i.
 */
export function getStatusMeta(
  status: CycleStatus,
  profile?: CycleProfile | null
): { title: string; worshipNote: string; actionItems: string[] } {
  const stopTime = profile?.settings?.remembered_stop_time?.trim();

  switch (status) {
    case "haid_biyaqin":
      return {
        title: "Haid",
        worshipNote:
          "Tidak wajib shalat dan haram berpuasa, menyentuh Al-Qur'an, serta berdiam di masjid. Shalat tidak perlu di-qadha, sedangkan puasa Ramadhan wajib di-qadha.",
        actionItems: [
          "Catat warna darah setiap hari untuk akurasi Tamyiz.",
          "Catat jumlah hari puasa Ramadhan yang ditinggalkan untuk qadha.",
          "Jika darah berhenti total, segera mandi wajib sebelum shalat.",
        ],
      };

    case "nifas":
      return {
        title: "Nifas",
        worshipNote:
          "Masa darah pasca melahirkan (maksimal 60 hari). Larangan dan keringanan ibadahnya sama persis seperti haid.",
        actionItems: [
          "Tidak wajib shalat dan haram berpuasa.",
          "Jika darah berhenti total sebelum 60 hari, segera mandi wajib dan kembali shalat.",
        ],
      };

    case "istihadhah":
      return {
        title: "Istihadhah",
        worshipNote:
          "Hukum ibadahnya seperti orang suci: tetap wajib shalat 5 waktu dan berpuasa. Tidak wajib mandi besar saat darah berhenti.",
        actionItems: [
          "Bersihkan area kemaluan dari darah dan ganti pembalut.",
          "Jika sedang berpuasa, jangan menyumpal bagian dalam (cukup pembalut luar).",
          "Berwudhu SETELAH masuk waktu shalat dengan niat istibahah.",
          "Langsung shalat tanpa jeda (1 wudhu untuk 1 shalat fardhu).",
        ],
      };

    case "haid_masykuk":
      return {
        title: "Haid Masykuk (Ragu)",
        worshipNote:
          "Status ragu antara haid atau suci. Tetap WAJIB shalat 5 waktu dan puasa Ramadhan (dengan tata cara wudhu istihadhah), namun tetap terkena larangan haid seperti menyentuh Al-Qur'an, masuk masjid, dan berhubungan suami istri.",
        actionItems: [
          "Tetap kerjakan shalat 5 waktu (bersihkan darah, pakai pembalut, wudhu tiap masuk waktu).",
          "Tetap wajib berpuasa jika berada di bulan Ramadhan.",
          "Jauhi larangan haid (menyentuh mushaf, berdiam di masjid, hubungan suami istri).",
        ],
      };

    case "tuhr_masykuk":
      return {
        title: "Tuhr Masykuk (Ihtiyat)",
        worshipNote: stopTime
          ? `Masa kehati-hatian (Ihtiyat). Karena kamu ingat darah biasanya berhenti sekitar waktu ${stopTime}, cukup mandi besar 1 kali sehari di waktu ${stopTime}, dan waktu shalat lainnya cukup wudhu istihadhah. Tetap wajib puasa Ramadhan dan jauhi larangan haid.`
          : "Masa kehati-hatian (Ihtiyat). Tetap wajib shalat 5 waktu dan puasa Ramadhan, dengan MANDI BESAR setiap kali masuk waktu shalat fardhu. Tetap jauhi larangan menyentuh Al-Qur'an dan masuk masjid.",
        actionItems: stopTime
          ? [
            `Mandi besar 1x sehari sekitar waktu ${stopTime}.`,
            "Untuk shalat di waktu lain, cukup wudhu istihadhah setelah masuk waktu.",
            "Tetap wajib puasa Ramadhan dan jauhi larangan haid.",
          ]
          : [
            "Mandi besar setiap kali masuk waktu shalat fardhu, lalu pakai pembalut dan langsung shalat.",
            "Tetap wajib berpuasa jika di bulan Ramadhan.",
            "Tetap jauhi larangan haid (menyentuh mushaf & berdiam di masjid).",
          ],
      };

    case "prediksi_haid":
      return {
        title: "Perkiraan Haid",
        worshipNote:
          "Estimasi awal siklus haid berikutnya berdasarkan riwayatmu. Ibadah tetap berjalan normal seperti orang suci selama darah belum keluar.",
        actionItems: [
          "Siapkan pembalut untuk berjaga-jaga.",
          "Ibadah shalat & puasa tetap wajib sampai darah benar-benar keluar.",
        ],
      };

    case "suci":
    default:
      return {
        title: "Suci",
        worshipNote:
          "Dalam keadaan suci. Seluruh kewajiban shalat 5 waktu, puasa, dan ibadah lainnya berjalan normal.",
        actionItems: [
          "Pastikan sudah mandi wajib jika baru selesai dari haid atau nifas.",
        ],
      };
  }
}

/**
 * Menggabungkan log non-nifas yang terpisah namun masih dalam rentang <= 15 hari
 * dari awal siklus pertama (Aturan Naqa' / jeda bersih di tengah haid).
 */
function mergeNaqaGroups(logs: CycleLog[], today: Date): MergedCycleGroup[] {
  const sorted = [...logs].sort(
    (a, b) => parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime()
  );

  const groups: MergedCycleGroup[] = [];

  for (const log of sorted) {
    const start = startOfDay(parseISO(log.start_date));
    const end = log.end_date
      ? startOfDay(parseISO(log.end_date))
      : startOfDay(today);
    const safeEnd = isBefore(end, start) ? start : end;
    const isNifas = Boolean(log.inputs?.is_nifas);
    const prev = groups[groups.length - 1];

    const canMergeNaqa =
      prev &&
      !prev.isNifas &&
      !isNifas &&
      differenceInCalendarDays(start, prev.start) < MAX_HAID_DAYS;

    if (canMergeNaqa) {
      // Tandai hari jeda di antara prev.end dan start sebagai Naqa' (clean: true)
      const gapDays = differenceInCalendarDays(start, prev.end) - 1;
      for (let g = 1; g <= gapDays; g++) {
        const gapDateStr = format(addDays(prev.end, g), "yyyy-MM-dd");
        prev.daily[gapDateStr] = {
          ...(prev.daily[gapDateStr] || {}),
          clean: true,
        };
        prev.logIdByDate[gapDateStr] = prev.primaryLogId;
      }

      // Gabungkan data harian log baru
      const logDaily = log.inputs?.daily || {};
      const span = differenceInCalendarDays(safeEnd, start);
      for (let d = 0; d <= span; d++) {
        const dStr = format(addDays(start, d), "yyyy-MM-dd");
        if (logDaily[dStr]) {
          prev.daily[dStr] = { ...(prev.daily[dStr] || {}), ...logDaily[dStr] };
        }
        prev.logIdByDate[dStr] = log.id;
      }

      if (isAfter(safeEnd, prev.end)) {
        prev.end = safeEnd;
      }
    } else {
      const daily: Record<string, DailyBloodRecord> = {
        ...(log.inputs?.daily || {}),
      };
      const logIdByDate: Record<string, string> = {};
      const span = differenceInCalendarDays(safeEnd, start);
      for (let d = 0; d <= span; d++) {
        const dStr = format(addDays(start, d), "yyyy-MM-dd");
        logIdByDate[dStr] = log.id;
      }

      groups.push({
        primaryLogId: log.id,
        start,
        end: safeEnd,
        isNifas,
        daily,
        logIdByDate,
      });
    }
  }

  return groups;
}

/**
 * Mengevaluasi apakah syarat sah Tamyiz terpenuhi untuk darah > 15 hari:
 * 1. Ada perbedaan kekuatan darah (kuat vs lemah) secara relatif.
 * 2. Darah kuat minimal 1 hari (24 jam) dan maksimal 15 hari.
 * 3. Darah kuat keluar berkesinambungan (tidak terputus darah lemah di tengahnya).
 * 4. Darah lemah minimal 15 hari berturut-turut (jika catatan sudah melewati 30 hari, atau tersisa >= 15 hari).
 */
function evaluateTamyizDays(
  dayDates: string[],
  daily: Record<string, DailyBloodRecord>
): Set<string> | null {
  const scoredDays = dayDates.map((dateStr) => ({
    dateStr,
    score: getBloodScore(daily[dateStr]),
    isClean: Boolean(daily[dateStr]?.clean),
  }));

  const validScores = scoredDays
    .map((d) => d.score)
    .filter((s): s is number => s !== null);

  if (validScores.length < 2) return null;

  const maxScore = Math.max(...validScores);
  const minScore = Math.min(...validScores);
  if (maxScore === minScore) return null; // Satu jenis darah saja -> Ghairu Mumayyizah

  // Ambang batas relatif: darah kuat adalah yang skornya mendekati maxScore (di atas titik tengah)
  const threshold = (maxScore + minScore) / 2;

  const strongIndices: number[] = [];
  for (let i = 0; i < scoredDays.length; i++) {
    const s = scoredDays[i].score;
    if (s !== null && s > threshold) {
      strongIndices.push(i);
    }
  }

  if (strongIndices.length === 0) return null;

  const firstStrong = strongIndices[0];
  const lastStrong = strongIndices[strongIndices.length - 1];
  const strongSpan = lastStrong - firstStrong + 1;

  // Syarat 1 & 2: Darah kuat min 1 hari, max 15 hari
  if (strongSpan < 1 || strongSpan > MAX_HAID_DAYS) return null;

  // Syarat 3: Darah kuat harus berkesinambungan (tidak diselingi darah lemah di tengahnya)
  for (let i = firstStrong; i <= lastStrong; i++) {
    const item = scoredDays[i];
    if (!item.isClean && item.score !== null && item.score <= threshold) {
      return null; // Terputus oleh darah lemah -> Tamyiz batal
    }
  }

  // Syarat 4: Darah lemah harus berjumlah minimal 15 hari BERTURUT-TURUT (mutawalian)
  // di salah satu sisi (sebelum atau sesudah blok darah kuat) jika sudah >= 30 hari.
  if (dayDates.length >= STANDARD_CYCLE_MONTH) {
    const weakBefore = firstStrong;
    const weakAfter = dayDates.length - 1 - lastStrong;
    if (Math.max(weakBefore, weakAfter) < MIN_SUCI_DAYS) return null;
  }

  const strongSet = new Set<string>();
  for (let i = firstStrong; i <= lastStrong; i++) {
    strongSet.add(scoredDays[i].dateStr);
  }
  return strongSet;
}

/**
 * Evaluasi status hari untuk kasus Mutahayyirah (Lupa kebiasaan & Ghairu Mumayyizah).
 */
function evaluateMutahayyirahDay(
  dayIndex1Based: number,
  date: Date,
  profile: CycleProfile
): CycleStatus {
  const subtype = profile.settings?.mutahayyirah_subtype || "mutlaqah";
  const dayOfMonth = date.getDate();
  const daysInMonth = getDaysInMonth(date);

  if (subtype === "mutlaqah") {
    return "tuhr_masykuk";
  }

  if (subtype === "dzakirah_waqt") {
    const rawStart = profile.settings?.remembered_start_day ?? 1;
    const startDay = Math.min(Math.max(1, rawStart), daysInMonth);
    const offset = (dayOfMonth - startDay + daysInMonth) % daysInMonth;

    if (offset === 0) return "haid_biyaqin"; // Tanggal mulai pasti haid (min 1 hari)
    if (offset >= 1 && offset <= 14) return "tuhr_masykuk"; // Berpotensi masih haid / sudah suci (hari ke-2 s/d 15)
    return "istihadhah"; // Hari ke-16 dst. pasti suci (tuhr biyaqin)
  }

  if (subtype === "dzakirah_adad") {
    const adad = Math.min(
      MAX_HAID_DAYS,
      Math.max(1, profile.settings?.remembered_haid_days ?? 6)
    );
    const rawStart = profile.settings?.range_start_day ?? 1;
    const rawEnd = profile.settings?.range_end_day ?? 10;

    const rangeStart = Math.min(Math.max(1, rawStart), daysInMonth);
    const rangeEnd = Math.min(Math.max(1, rawEnd), daysInMonth);

    // Normalisasi posisi terhadap rangeStart (aman untuk rentang lintas bulan, misal tgl 25 - tgl 5)
    const rangeLen = ((rangeEnd - rangeStart + daysInMonth) % daysInMonth) + 1;
    const posFromStart = (dayOfMonth - rangeStart + daysInMonth) % daysInMonth;

    // Di luar rentang yang diingat -> Tuhr Biyaqin (Istihadhah)
    if (posFromStart >= rangeLen) {
      return "istihadhah";
    }

    const pos1Based = posFromStart + 1;
    const intersectStart = rangeLen - adad + 1;
    const intersectEnd = adad;

    if (intersectStart <= intersectEnd) {
      if (pos1Based >= intersectStart && pos1Based <= intersectEnd) {
        return "haid_biyaqin";
      }
      if (pos1Based < intersectStart) {
        return "haid_masykuk";
      }
      return "tuhr_masykuk";
    }

    // Jika rentang terlalu lebar sehingga tidak ada hari irisan pasti:
    return pos1Based <= adad ? "haid_masykuk" : "tuhr_masykuk";
  }

  return dayIndex1Based <= MAX_HAID_DAYS ? "tuhr_masykuk" : "istihadhah";
}

/**
 * Membangun peta evaluasi fiqih per tanggal (yyyy-MM-dd) untuk seluruh kalender.
 */
export function buildCalendarMap(
  logs: CycleLog[],
  profile: CycleProfile | null,
  today: Date = new Date()
): Record<string, DayEvaluation> {
  const map: Record<string, DayEvaluation> = {};
  const groups = mergeNaqaGroups(logs, today);

  let lastValidHaidEnd: Date | null = null;

  for (const group of groups) {
    const totalDays = differenceInCalendarDays(group.end, group.start) + 1;
    const dayDates: string[] = [];
    for (let i = 0; i < totalDays; i++) {
      dayDates.push(format(addDays(group.start, i), "yyyy-MM-dd"));
    }

    // Kasus 1: Nifas
    if (group.isNifas) {
      for (let i = 0; i < dayDates.length; i++) {
        const dateStr = dayDates[i];
        const dayNum = i + 1;
        const status: CycleStatus =
          dayNum <= MAX_NIFAS_DAYS ? "nifas" : "istihadhah";
        const meta = getStatusMeta(status, profile);
        map[dateStr] = {
          dateStr,
          status,
          ...meta,
          dayNumber: dayNum,
          logId: group.logIdByDate[dateStr] || group.primaryLogId,
          isNaqa: Boolean(group.daily[dateStr]?.clean),
        };
      }
      // Jika nifas berhenti < 60 hari, darah berikutnya butuh jeda suci >= 15 hari untuk jadi haid.
      // Jika nifas mentok 60 hari, darah berikutnya setelah bersih sebentar langsung dihukumi haid.
      if (totalDays < MAX_NIFAS_DAYS) {
        lastValidHaidEnd = addDays(group.start, totalDays - 1);
      } else {
        lastValidHaidEnd = null;
      }
      continue;
    }

    // Kasus 2: Haid / Istihadhah
    // Cek jarak suci minimal 15 hari dari haid sah terakhir
    let forcedIstihadhahUntil: Date | null = null;
    if (lastValidHaidEnd) {
      const cleanGap = differenceInCalendarDays(group.start, lastValidHaidEnd) - 1;
      if (cleanGap < MIN_SUCI_DAYS) {
        forcedIstihadhahUntil = addDays(lastValidHaidEnd, MIN_SUCI_DAYS);
      }
    }

    // Filter hari-hari yang masuk jendela aktif (setelah forcedIstihadhahUntil)
    const activeDayDates = dayDates.filter((dStr) => {
      if (!forcedIstihadhahUntil) return true;
      return isAfter(parseISO(dStr), forcedIstihadhahUntil);
    });

    const isProlonged = activeDayDates.length > MAX_HAID_DAYS;
    const tamyizStrongSet = isProlonged
      ? evaluateTamyizDays(activeDayDates, group.daily)
      : null;

    const category = profile?.category || "mutadah";
    const typicalHaid = Math.min(
      MAX_HAID_DAYS,
      Math.max(1, profile?.typical_haid_days ?? 7)
    );

    let activeDayCounter = 0;
    let groupLastHaidDate: Date | null = null;

    for (let i = 0; i < dayDates.length; i++) {
      const dateStr = dayDates[i];
      const currentDate = parseISO(dateStr);
      const record = group.daily[dateStr];
      const isNaqa = Boolean(record?.clean);
      const logId = group.logIdByDate[dateStr] || group.primaryLogId;

      // Jika belum genap 15 hari suci dari haid sebelumnya -> Istihadhah
      if (forcedIstihadhahUntil && !isAfter(currentDate, forcedIstihadhahUntil)) {
        const meta = getStatusMeta("istihadhah", profile);
        map[dateStr] = {
          dateStr,
          status: "istihadhah",
          ...meta,
          dayNumber: i + 1,
          logId,
          isNaqa,
        };
        continue;
      }

      activeDayCounter += 1;
      let status: CycleStatus = "haid_biyaqin";

      if (!isProlonged) {
        // Total darah <= 15 hari -> seluruh rangkaian (termasuk Naqa') sah sebagai haid
        status = "haid_biyaqin";
      } else if (tamyizStrongSet) {
        // Syarat Tamyiz terpenuhi (Mumayyizah)
        status = tamyizStrongSet.has(dateStr) ? "haid_biyaqin" : "istihadhah";
      } else if (category === "mutahayyirah" && profile) {
        // Mutahayyirah (Ghairu Mumayyizah & lupa 'adah)
        status = evaluateMutahayyirahDay(activeDayCounter, currentDate, profile);
      } else if (category === "mubtadaah") {
        // Mubtada'ah Ghairu Mumayyizah: 1 hari haid, 29 hari istihadhah (berulang per 30 hari)
        const cyclePos = ((activeDayCounter - 1) % STANDARD_CYCLE_MONTH) + 1;
        status = cyclePos === 1 ? "haid_biyaqin" : "istihadhah";
      } else {
        // Mu'tadah Ghairu Mumayyizah: kembali ke kebiasaan ('adah)
        const cycleLen = Math.max(
          typicalHaid + MIN_SUCI_DAYS,
          typicalHaid + (profile?.typical_suci_days ?? 21)
        );
        const cyclePos = ((activeDayCounter - 1) % cycleLen) + 1;
        status = cyclePos <= typicalHaid ? "haid_biyaqin" : "istihadhah";
      }

      if (status === "haid_biyaqin") {
        groupLastHaidDate = currentDate;
      }

      const meta = getStatusMeta(status, profile);
      map[dateStr] = {
        dateStr,
        status,
        ...meta,
        dayNumber: activeDayCounter,
        logId,
        isNaqa,
      };
    }

    if (groupLastHaidDate) {
      lastValidHaidEnd = groupLastHaidDate;
    }
  }

  // Tambahkan penanda prediksi haid berikutnya
  const nextPeriod = getNextPeriodDate(logs, profile);
  if (nextPeriod) {
    const predDays = Math.min(
      MAX_HAID_DAYS,
      Math.max(1, profile?.typical_haid_days ?? 6)
    );
    const meta = getStatusMeta("prediksi_haid", profile);
    for (let i = 0; i < predDays; i++) {
      const dStr = format(addDays(nextPeriod, i), "yyyy-MM-dd");
      if (!map[dStr]) {
        map[dStr] = {
          dateStr: dStr,
          status: "prediksi_haid",
          ...meta,
          dayNumber: i + 1,
        };
      }
    }
  }

  return map;
}

export function getDayEvaluation(
  date: Date,
  calendarMap: Record<string, DayEvaluation>,
  profile?: CycleProfile | null
): DayEvaluation {
  const dateStr = format(date, "yyyy-MM-dd");
  if (calendarMap[dateStr]) return calendarMap[dateStr];
  const meta = getStatusMeta("suci", profile);
  return {
    dateStr,
    status: "suci",
    ...meta,
  };
}

/**
 * Mencari log haid non-nifas terakhir yang sudah ditutup namun masih dalam rentang <= 15 hari
 * dari selectedDate (untuk fitur "Lanjutkan Siklus Sebelumnya / Naqa'").
 */
export function findContinuableLog(
  selectedDate: Date,
  logs: CycleLog[]
): CycleLog | null {
  const target = startOfDay(selectedDate);
  const nonNifasClosed = logs
    .filter((l) => !l.inputs?.is_nifas && Boolean(l.end_date))
    .sort(
      (a, b) =>
        parseISO(b.start_date).getTime() - parseISO(a.start_date).getTime()
    );

  for (const log of nonNifasClosed) {
    const start = startOfDay(parseISO(log.start_date));
    const end = startOfDay(parseISO(log.end_date!));
    const daysFromStart = differenceInCalendarDays(target, start);
    if (isAfter(target, end) && daysFromStart < MAX_HAID_DAYS) {
      return log;
    }
  }
  return null;
}

export function getCycleAverages(
  profile: CycleProfile | null,
  logs: CycleLog[]
): { avgCycleLength: number; isEstimated: boolean } {
  const nonNifas = logs
    .filter((l) => !l.inputs?.is_nifas)
    .sort(
      (a, b) =>
        parseISO(a.start_date).getTime() - parseISO(b.start_date).getTime()
    );

  const gaps: number[] = [];
  for (let i = 1; i < nonNifas.length; i++) {
    const diff = differenceInCalendarDays(
      parseISO(nonNifas[i].start_date),
      parseISO(nonNifas[i - 1].start_date)
    );
    // Hanya hitung jarak siklus yang masuk akal (>= 16 hari dan <= 60 hari)
    if (diff >= 16 && diff <= 60) {
      gaps.push(diff);
    }
  }

  if (gaps.length > 0) {
    const sum = gaps.reduce((acc, n) => acc + n, 0);
    return {
      avgCycleLength: Math.round(sum / gaps.length),
      isEstimated: false,
    };
  }

  const fallback =
    (profile?.typical_haid_days ?? 7) + (profile?.typical_suci_days ?? 21);
  return { avgCycleLength: fallback, isEstimated: true };
}

export function getNextPeriodDate(
  logs: CycleLog[],
  profile: CycleProfile | null
): Date | null {
  const nonNifas = logs
    .filter((l) => !l.inputs?.is_nifas)
    .sort(
      (a, b) =>
        parseISO(b.start_date).getTime() - parseISO(a.start_date).getTime()
    );

  if (nonNifas.length === 0) return null;
  const latest = nonNifas[0];
  if (!latest.end_date) return null; // Sedang aktif haid

  const { avgCycleLength } = getCycleAverages(profile, logs);
  return addDays(parseISO(latest.start_date), avgCycleLength);
}

export function formatHijriDate(date: Date): string {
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