export interface FiqhTerm {
  id: string;
  term: string;
  shortSummary: string;
  fullExplanation: string;
  worshipRule: string;
}

export const FIQH_GLOSSARY: FiqhTerm[] = [
  {
    id: "haid",
    term: "Haid",
    shortSummary: "Darah alami dari rahim wanita sehat secara berkala.",
    fullExplanation:
      "Minimal keluar 24 jam (sehari semalam), umumnya 6-7 hari, dan maksimal 15 hari. Jika darah keluar kurang dari 24 jam, tidak dihukumi haid.",
    worshipRule:
      "Haram shalat, puasa, tawaf, menyentuh Al-Qur'an, berdiam di masjid, dan berhubungan suami istri. Shalat tidak perlu di-qadha, sedangkan puasa Ramadhan wajib di-qadha.",
  },
  {
    id: "suci",
    term: "Masa Suci (Tuhr)",
    shortSummary: "Jeda bersih di antara dua siklus haid.",
    fullExplanation:
      "Masa minimal suci pemisah antara dua haid adalah 15 hari. Jika darah keluar lagi sebelum genap 15 hari suci (dan sudah melewati batas 15 hari haid pertama), darah tersebut dihukumi istihadhah.",
    worshipRule:
      "Wajib mandi besar saat haid selesai, lalu seluruh kewajiban shalat dan puasa kembali normal.",
  },
  {
    id: "istihadhah",
    term: "Istihadhah",
    shortSummary: "Darah penyakit/rusak yang keluar di luar masa haid dan nifas.",
    fullExplanation:
      "Terjadi jika darah keluar kurang dari 24 jam, melebihi batas maksimal 15 hari haid, atau keluar sebelum masa minimal suci 15 hari terpenuhi.",
    worshipRule:
      "Hukumnya seperti orang suci: tetap wajib shalat 5 waktu dan puasa. Caranya: bersihkan darah, pakai pembalut (jangan menyumpal bagian dalam saat puasa), wudhu setelah masuk waktu shalat, lalu langsung shalat (1 wudhu untuk 1 shalat fardhu). Tidak wajib mandi besar saat darah berhenti.",
  },
  {
    id: "naqa",
    term: "Naqa' (Jeda Bersih)",
    shortSummary: "Berhentinya darah sementara di tengah masa haid.",
    fullExplanation:
      "Jika darah sempat berhenti 1-2 hari lalu keluar lagi dan keseluruhan harinya masih dalam rentang 15 hari sejak hari pertama haid, jeda bersih tersebut tetap dihitung sebagai rangkaian masa haid.",
    worshipRule:
      "Jika sempat shalat atau puasa saat jeda bersih lalu darah keluar lagi (masih dalam batas 15 hari), tidak berdosa namun ibadah yang dilakukan saat jeda tersebut dianggap tidak sah.",
  },
  {
    id: "tamyiz",
    term: "Tamyiz (Membedakan Darah)",
    shortSummary: "Membedakan darah haid dan istihadhah lewat ciri fisik darah.",
    fullExplanation:
      "Urutan kekuatan warna dari terkuat ke terlemah: Hitam > Merah > Cokelat > Kuning > Keruh, ditambah sifat kental dan berbau. Darah kuat dihukumi haid jika minimal 24 jam, maksimal 15 hari, keluar berkesinambungan (tidak terputus darah lemah), dan darah lemahnya minimal 15 hari berturut-turut.",
    worshipRule:
      "Jika syarat Tamyiz terpenuhi, darah kuat adalah haid dan darah lemah adalah istihadhah. Jika tidak terpenuhi, hukumnya kembali ke pola kebiasaan ('adah).",
  },
  {
    id: "mutadah",
    term: "Mu'tadah",
    shortSummary: "Wanita yang sudah pernah mengalami haid dan suci sebelumnya.",
    fullExplanation:
      "Jika darah keluar melebihi 15 hari dan sifat darahnya tidak bisa dibedakan, hukum haidnya dikembalikan pada pola kebiasaan ('adah) siklus sebelumnya.",
    worshipRule:
      "Hari sesuai kebiasaan lama dihukumi haid, selebihnya dihukumi istihadhah.",
  },
  {
    id: "mubtadaah",
    term: "Mubtada'ah",
    shortSummary: "Wanita yang baru pertama kali mengalami haid seumur hidup.",
    fullExplanation:
      "Jika darah pertamanya keluar melebihi 15 hari dan sifat darahnya bisa dibedakan (Tamyiz), darah kuat menjadi haid. Jika tidak bisa dibedakan, dihukumi 1 hari haid dan 29 hari istihadhah.",
    worshipRule:
      "Sangat disarankan mencatat warna darah setiap hari agar perhitungan hukumnya akurat.",
  },
  {
    id: "mutahayyirah",
    term: "Mutahayyirah",
    shortSummary: "Lupa kebiasaan haid dan darahnya tidak bisa dibedakan.",
    fullExplanation:
      "Terbagi tiga: lupa total (Mutlaqah), ingat tanggal mulai tapi lupa durasi (Dzakirah lil Waqt), dan ingat durasi serta rentang tanggal tapi lupa tanggal pastinya (Dzakirah lil Adad).",
    worshipRule:
      "Wajib menerapkan prinsip Ihtiyat (kehati-hatian) dalam ibadah.",
  },
  {
    id: "ihtiyat",
    term: "Ihtiyat (Kehati-hatian)",
    shortSummary: "Mengambil hukum paling aman saat status darah meragukan.",
    fullExplanation:
      "Pada masa ragu (Haid Masykuk & Tuhr Masykuk), setiap waktu berpotensi menjadi waktu suci sekaligus waktu haid.",
    worshipRule:
      "Tetap wajib shalat 5 waktu dan puasa Ramadhan, tetapi tetap menjauhi larangan haid (menyentuh Al-Qur'an, masuk masjid, dll). Pada masa Tuhr Masykuk wajib mandi besar tiap masuk waktu shalat (atau cukup 1x sehari jika ingat jam biasanya darah berhenti).",
  },
  {
    id: "nifas",
    term: "Nifas",
    shortSummary: "Darah yang keluar setelah melahirkan.",
    fullExplanation:
      "Minimal sebentar (setetes), rata-rata 40 hari, dan maksimal 60 hari. Jika darah berlanjut lewat 60 hari, sisanya dihukumi istihadhah atau haid baru sesuai aturan jeda suci.",
    worshipRule:
      "Larangan dan keringanan ibadahnya sama persis dengan haid.",
  },
];