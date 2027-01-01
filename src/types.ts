export type StudioModeId =
  | 'motion'
  | 'ceramah'
  | 'kitab'
  | 'hadits'
  | 'flyer'
  | 'infografis'
  | 'penyuluh'
  | 'reels'
  | 'siber'
  | 'tafsir'
  | 'publikasi';

export type AppView = 'studio' | 'arsip' | 'pustaka' | 'panduan' | 'profil';

export interface LibraryDocument {
  id: string;
  name: string;
  fileType: 'pdf' | 'word' | 'excel' | 'txt' | 'other';
  size: number;
  uploadedAt: string;
  extractedText: string;
  sourceType: 'upload' | 'mcp_shamela' | 'mcp_aljam3';
  sourceUrl?: string;
  dataUrl?: string;
}

export interface PenyuluhProfile {
  nama: string;
  nip: string;
  pangkat: string;
  unitKerja: string;
  brandName: string;
  tagline: string;
  lokasi: string;
  photoDataUrl?: string;
  signatureDataUrl?: string;
}

export interface ModeFieldOption {
  value: string;
  label: string;
}

export interface ModeField {
  key: string;
  label: string;
  type: 'select' | 'text' | 'date';
  placeholder?: string;
  defaultValue: string;
  options?: ModeFieldOption[];
}

export interface StudioModeConfig {
  id: StudioModeId;
  command: string;
  title: string;
  shortTitle: string;
  group: 'video_visual' | 'dakwah_kajian' | 'distribusi_sistem';
  description: string;
  formatLabel: string;
  deliverables: string[];
  placeholder: string;
  examples: string[];
  fields: ModeField[];
}

export interface StudioMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface SavedProduction {
  id: string;
  mode: StudioModeId;
  title: string;
  brief: string;
  content: string;
  options: Record<string, string>;
  createdAt: string;
  messages: StudioMessage[];
}

export interface GenerateRequestPayload {
  mode: StudioModeId;
  prompt: string;
  options: Record<string, string>;
  profile: PenyuluhProfile;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}
