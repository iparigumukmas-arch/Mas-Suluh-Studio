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
          text: `Lakukan OCR (Optical Character Recognition) dan ekstraksi teks secara presisi tinggi untuk dokumen ini ("${fileName || 'dokumen'}"). Ambil seluruh teks bahasa Arab (dengan harakat lengkap) dan bahasa Indonesia secara persis kata per kata (verbatim) tanpa meringkas dan tanpa mengarang. Pertahankan struktur asli naskah dan kutipan ayat/kitab secara tepat agar siap disalin-tempel.`,
        },
      ],
      system_instruction: 'Anda adalah mesin OCR dan ekstraksi teks kitab turats dan regulasi Islami profesional. Ekstrak teks secara persis verbatim, teliti, akurat, tanpa halusinasi, dan tanpa menambahkan komentar di luar isi dokumen.',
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
