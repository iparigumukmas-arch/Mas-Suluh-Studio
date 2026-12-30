import { DEFAULT_PROFILE } from '../data/modes';
import { LibraryDocument, PenyuluhProfile, SavedProduction } from '../types';

const PROFILE_KEY = 'idaps_profile_v1';
const ARCHIVE_KEY = 'idaps_archive_v1';

export function loadProfile(): PenyuluhProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<PenyuluhProfile>;
    return {
      nama: parsed.nama ?? DEFAULT_PROFILE.nama,
      nip: parsed.nip ?? DEFAULT_PROFILE.nip,
      pangkat: parsed.pangkat ?? DEFAULT_PROFILE.pangkat,
      unitKerja: parsed.unitKerja ?? DEFAULT_PROFILE.unitKerja,
      brandName: parsed.brandName ?? DEFAULT_PROFILE.brandName,
      tagline: parsed.tagline ?? DEFAULT_PROFILE.tagline,
      lokasi: parsed.lokasi ?? DEFAULT_PROFILE.lokasi,
      photoDataUrl: parsed.photoDataUrl ?? '',
      signatureDataUrl: parsed.signatureDataUrl ?? '',
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function formatTanggalIndo(dateStr?: string): string {
  if (!dateStr) {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function resizeSignatureImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (PNG, JPG, atau WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak dapat dimuat.'));
      img.onload = () => {
        const maxWidth = 600;
        const maxHeight = 260;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        const ratio = Math.min(1, maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Always output PNG so transparency on signature scans is preserved
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function resizeProfilePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (JPG, PNG, atau WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File foto tidak dapat dimuat.'));
      img.onload = () => {
        const size = 320;
        const naturalW = img.naturalWidth || img.width;
        const naturalH = img.naturalHeight || img.height;
        const cropSize = Math.min(naturalW, naturalH);
        const sx = Math.max(0, Math.round((naturalW - cropSize) / 2));
        const sy = Math.max(0, Math.round((naturalH - cropSize) / 2));

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function saveProfile(profile: PenyuluhProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadArchive(): SavedProduction[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveArchive(items: SavedProduction[]): void {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function extractDocumentTitle(content: string, fallback: string): string {
  const lines = content.split('\n');
  for (const line of lines) {
    const cleaned = line.trim();
    if (!cleaned) continue;
    if (/^##?\s+\d*\.?\s*(judul|headline)/i.test(cleaned)) continue;
    if (cleaned.startsWith('#')) {
      const candidate = cleaned.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
      if (candidate.length > 4 && !/^(judul|1\.|hook)/i.test(candidate)) {
        return candidate.slice(0, 88);
      }
      continue;
    }
    const stripped = cleaned.replace(/^\*\*|\*\*$/g, '').replace(/^[-*]\s+/, '').trim();
    if (stripped.length >= 6 && stripped.length <= 120) {
      return stripped.slice(0, 88);
    }
  }
  return fallback.slice(0, 88) || "Dokumen Produksi ISDA' Prodio";
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return slug || 'materi-isda-prodio';
}

const LIBRARY_KEY = 'isda_library_v1';

export function loadLibrary(): LibraryDocument[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLibrary(items: LibraryDocument[]): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage quota
  }
}

export function parseUploadedFile(file: File): Promise<LibraryDocument> {
  return new Promise((resolve, reject) => {
    const lowerName = file.name.toLowerCase();
    let fileType: LibraryDocument['fileType'] = 'other';
    if (lowerName.endsWith('.pdf')) fileType = 'pdf';
    else if (lowerName.endsWith('.doc') || lowerName.endsWith('.docx')) fileType = 'word';
    else if (lowerName.endsWith('.xls') || lowerName.endsWith('.xlsx') || lowerName.endsWith('.csv')) fileType = 'excel';
    else if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) fileType = 'txt';

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file pustaka.'));
    reader.onload = () => {
      const resVal = reader.result;
      let extractedText = '';
      if (typeof resVal === 'string' && (fileType === 'txt' || resVal.startsWith('data:text'))) {
        if (resVal.startsWith('data:')) {
          try {
            const base64 = resVal.split(',')[1];
            extractedText = atob(base64);
          } catch {
            extractedText = `[Dokumen ${file.name} - Ukuran ${Math.round(file.size / 1024)} KB]`;
          }
        } else {
          extractedText = resVal;
        }
      } else {
        extractedText = `[Dokumen Referensi: ${file.name} (${fileType.toUpperCase()}, ${Math.round(file.size / 1024)} KB) - Diunggah sebagai rujukan utama pustaka ISDA' Prodio]`;
      }

      const doc: LibraryDocument = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        fileType,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        extractedText: extractedText.slice(0, 50000),
        sourceType: 'upload',
        dataUrl: typeof resVal === 'string' ? resVal : undefined,
      };
      resolve(doc);
    };

    if (fileType === 'txt' || lowerName.endsWith('.csv') || lowerName.endsWith('.md')) {
      reader.readAsText(file, 'utf-8');
    } else {
      reader.readAsDataURL(file);
    }
  });
}
