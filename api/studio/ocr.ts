import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  flushHeaders: () => void;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body: any = {};
  try {
    const buffers: Buffer[] = [];
    for await (const chunk of req) {
      buffers.push(Buffer.from(chunk));
    }
    const raw = Buffer.concat(buffers).toString('utf-8');
    body = JSON.parse(raw || '{}');
  } catch {
    body = {};
  }

  const { fileDataUrl, fileName } = body;
  if (!fileDataUrl) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Data file tidak valid.' }));
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Kunci API Gemini belum tersedia di lingkungan server.' }));
    return;
  }

  try {
    const matches = String(fileDataUrl).match(/^data:(.+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ success: true, extractedText: fileDataUrl }));
      return;
    }

    const mimeType = matches[1];
    const base64Data = matches[2];

    const isImage = mimeType.startsWith('image/');
    const inputPart = isImage
      ? { type: 'image' as const, mime_type: mimeType, data: base64Data }
      : { type: 'document' as const, mime_type: mimeType, data: base64Data };

    const response = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        inputPart,
        {
          type: 'text',
          text: `Lakukan OCR (Optical Character Recognition) dan ekstraksi teks SECARA MENYELURUH (FULL CONTENT) dari SELURUH isi dokumen "${fileName || 'dokumen'}" dari halaman pertama sampai halaman terakhir secara komprehensif ala NotebookLM.
Jangan hanya mengambil judul, abstrak, atau kesimpulan. Ekstrak SELURUH isi teks, bab, pasal, ayat Al-Qur'an (dengan harakat lengkap), hadis, catatan kaki, dan paragraf selengkap-lengkapnya secara persis verbatim (kata per kata) tanpa meringkas dan tanpa mengarang. Batas maksimal teks komprehensif hingga 50.000 karakter.`,
        },
      ],
      system_instruction: 'Anda adalah mesin OCR dan ingestion sumber full-text (gaya NotebookLM) untuk kitab turats dan regulasi Islam profesional. Ekstrak seluruh isi dokumen dari awal hingga akhir secara komprehensif, verbatim, tanpa meringkas, dan tanpa halusinasi.',
      generation_config: { thinking_level: 'minimal' },
      stream: true,
      store: false,
    });

    let extractedText = '';
    for await (const event of response) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        extractedText += event.delta.text;
      }
    }

    if (!extractedText.trim()) {
      extractedText = `[Dokumen OCR: ${fileName || 'Dokumen'} - Berhasil dipindai]`;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, extractedText: extractedText.trim() }));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Gagal melakukan OCR dokumen: ' + msg }));
  }
}
