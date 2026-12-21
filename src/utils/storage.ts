import { DEFAULT_PROFILE } from '../data/modes';
import { PenyuluhProfile, SavedProduction } from '../types';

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
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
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
  return fallback.slice(0, 88) || 'Dokumen Produksi IDAPS';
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
  return slug || 'materi-idaps';
}
