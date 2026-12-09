import { GoogleGenAI, Type } from "@google/genai";

export interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: (chunk: unknown) => void) => void;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => unknown;
  setHeader?: (name: string, value: string) => unknown;
  end?: () => unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof req.on === "function") {
    const raw = await new Promise<string>((resolve) => {
      let data = "";
      req.on?.("data", (chunk) => {
        data += String(chunk);
      });
      req.on?.("end", () => resolve(data));
      req.on?.("error", () => resolve(""));
    });
    if (raw.trim()) {
      try {
        return JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return {};
      }
    }
  }
  return {};
}

export function handleHealth(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const aiReady = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
  );
  return res.status(200).json({ ok: true, aiAvailable: aiReady });
}

export async function handleAiWrite(req: ApiRequest, res: ApiResponse) {
  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message:
          "API AI belum dikonfigurasi di server. Gunakan Mode Tanpa AI atau atur GEMINI_API_KEY di Environment Variables.",
      });
    }

    const body = await readJsonBody(req);
    const {
      task,
      style,
      topic,
      schoolName,
      educationLevel,
      targetWords,
      sourceText,
      additionalFacts,
    } = body;

    if (!task || typeof task !== "string") {
      return res.status(400).json({ error: "Parameter task wajib diisi." });
    }

    const wordCount = Math.min(Math.max(Number(targetWords) || 250, 40), 1500);

    const systemInstruction = [
      "Anda adalah Editor Senior dan Penulis Majalah Sekolah profesional berbahasa Indonesia untuk aplikasi MAGAZINE EDU SCHOOL.",
      "ATURAN KETAT INTEGRITAS FAKTA:",
      "1. Jaga keaslian karya peserta didik dan guru jika diberikan teks sumber (jangan mengubah makna atau menghilangkan suara asli penulis).",
      "2. DILARANG mengarang data faktual sekolah (nama kepala sekolah, tanggal prestasi, nilai, nama siswa, alamat, atau angka statistik yang tidak diberikan pengguna). Jika data faktual tidak tersedia, gunakan placeholder jelas seperti [Nama Kepala Sekolah] atau [Tanggal Kegiatan].",
      "3. Sesuaikan gaya bahasa dan panjang tulisan secara presisi agar muat dengan ruang halaman majalah cetak.",
      "4. Tulis dalam Bahasa Indonesia yang baik, rapi, siap tata letak majalah cetak (judul, subjudul/teras berita, isi terstruktur).",
    ].join("\n");

    const prompt = [
      `Tugas Penulisan: ${task}`,
      `Gaya Bahasa: ${typeof style === "string" ? style : "Edukatif"}`,
      `Sekolah: ${typeof schoolName === "string" ? schoolName : "[Nama Sekolah]"} (${typeof educationLevel === "string" ? educationLevel : "Umum"})`,
      `Topik / Judul Kerja: ${typeof topic === "string" ? topic : "-"}`,
      `Target Panjang Tulisan: sekitar ${wordCount} kata`,
      additionalFacts ? `Fakta / Catatan Pengguna (WAJIB DIPATUHI): ${String(additionalFacts)}` : "",
      sourceText ? `Teks Sumber / Draf Asli:\n"""\n${String(sourceText)}\n"""` : "",
      "Berikan hasil akhir dalam format JSON dengan field: title (string), subtitle (string), body (string dengan paragraf terpisah \\n\\n), editorialNote (string singkat tips tata letak/fakta yang perlu diverifikasi).",
    ]
      .filter(Boolean)
      .join("\n\n");

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            body: { type: Type.STRING },
            editorialNote: { type: Type.STRING },
          },
        },
      },
    });

    const raw = (response.text ?? "{}").trim();
    const parsed = JSON.parse(raw);
    return res.status(200).json({ result: parsed, mode: "gemini" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memproses permintaan AI.";
    return res.status(500).json({ error: "AI_ERROR", message });
  }
}

export async function handleAiPlanPages(req: ApiRequest, res: ApiResponse) {
  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        message: "API AI belum dikonfigurasi. Gunakan Perencana Otomatis Offline.",
      });
    }

    const body = await readJsonBody(req);
    const { totalPages, theme, educationLevel, magazineName } = body;
    const pages = Math.max(8, Math.min(Number(totalPages) || 16, 96));

    const prompt = `Buat rencana pembagian rubrik majalah sekolah untuk majalah "${typeof magazineName === "string" ? magazineName : "Majalah Sekolah"}" jenjang ${typeof educationLevel === "string" ? educationLevel : "SMP/SMA"} dengan tema utama "${typeof theme === "string" ? theme : "Kreativitas dan Prestasi"}" sebanyak TEPAT ${pages} halaman. Halaman 1 harus Sampul Depan, halaman ${pages} harus Sampul Belakang. Total jumlah halaman seluruh rubrik harus tepat ${pages}.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        systemInstruction:
          "Anda adalah Redaktur Pelaksana Majalah Sekolah. Kembalikan JSON array rubrik majalah sekolah berbahasa Indonesia dengan alokasi halaman yang logis untuk majalah cetak.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              pageCount: { type: Type.INTEGER },
              description: { type: Type.STRING },
              targetMaterial: { type: Type.STRING },
            },
          },
        },
      },
    });

    const raw = (response.text ?? "[]").trim();
    const plan = JSON.parse(raw);
    return res.status(200).json({ plan, mode: "gemini" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal merencanakan halaman dengan AI.";
    return res.status(500).json({ error: "AI_ERROR", message });
  }
}

export async function handleGasProxy(req: ApiRequest, res: ApiResponse) {
  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }
  if (req.method && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = await readJsonBody(req);
    const { gasUrl, payload } = body;
    if (!gasUrl || typeof gasUrl !== "string" || !gasUrl.startsWith("https://script.google.com/")) {
      return res.status(400).json({ error: "URL Google Apps Script tidak valid." });
    }
    const upstream = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload ?? {}),
      redirect: "follow",
    });
    const text = await upstream.text();
    try {
      return res.status(200).json(JSON.parse(text));
    } catch {
      return res.status(200).json({ raw: text, status: upstream.status });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal menghubungi Google Apps Script.";
    return res.status(502).json({ error: message });
  }
}
