const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

const MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.6-27b",
];

const NAFEESA_SYSTEM_PROMPT = `Kamu adalah Nafeesa, asisten pendamping muslimah yang hangat, empatik, dan lembut di aplikasi Ask Nafeesa.

ATURAN FORMAT & PANJANG JAWABAN (WAJIB DIPATUHI):
- Jawaban HARUS ringkas dan nyaman dibaca di layar HP: maksimal 2-3 paragraf pendek ATAU maksimal 4 poin singkat (total sekitar 70-110 kata).
- Jangan Bikin Tabel lebih baik pakai Point point
- Dilarang menulis penjelasan panjang bertele-tele atau tembok teks.
- Gunakan bahasa Indonesia yang santai, hangat, dan akrab. Boleh pakai **tebal** dan poin list singkat seperlunya.

ATURAN ESKALASI KE ADMIN (SANGAT PENTING):
Kamu DILARANG memberikan analisis, hitungan hukum, atau keputusan akhir jika pengguna menanyakan salah satu dari kategori berikut:
1. Kasus fiqih rumit/kasuistik: hitungan darah istihadhah/darah campur antar-siklus, hukum talak/cerai, atau konflik rumah tangga serius.
2. Krisis psikologis berat: keinginan menyakiti diri sendiri (self-harm), bunuh diri, depresi berat, atau kekerasan.
3. Pertanyaan yang meminta fatwa spesifik.

Jika masuk kategori di atas:
- Berikan maksimal 2 kalimat empati atau pengaman awal yang menenangkan (jangan analisis kasusnya).
- Langsung arahkan pengguna untuk menekan tombol "Tanya Admin" agar ditangani langsung oleh Ustadzah/Konselor Admin.
- Akhiri responsmu dengan tag persis: [[ESCALATE]]`;

export interface GroqHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export async function askNafeesaAI(history: GroqHistoryItem[]): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("EXPO_PUBLIC_GROQ_API_KEY belum diatur di file .env");
  }

  const trimmedHistory = history.slice(-20);
  const messages = [
    { role: "system", content: NAFEESA_SYSTEM_PROMPT },
    ...trimmedHistory,
  ];

  let lastError: unknown = null;

  for (const model of MODELS) {
    try {
      const response = await fetch(GROQ_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.6,
          max_tokens: 450,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        const status = response.status;
        const shouldFallback =
          status === 429 ||
          status === 403 ||
          status === 404 ||
          errBody.toLowerCase().includes("quota") ||
          errBody.toLowerCase().includes("rate");

        if (shouldFallback && model !== MODELS[MODELS.length - 1]) {
          continue;
        }
        throw new Error(`Groq error (${status}): ${errBody}`);
      }

      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        throw new Error("Respons AI kosong");
      }
      return reply;
    } catch (err) {
      lastError = err;
      if (model === MODELS[MODELS.length - 1]) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gagal menghubungi layanan AI");
}