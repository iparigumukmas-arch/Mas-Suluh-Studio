import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileDown,
  Loader2,
  Pencil,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { MODE_MAP, STUDIO_MODES, getPenyuluhHeaderTitle } from '../data/modes';
import { PenyuluhProfile, SavedProduction, StudioModeId } from '../types';
import { exportElementToPdf } from '../utils/pdf';
import { downloadMarkdownFile, slugifyFilename } from '../utils/storage';
import { AiHelperWarning } from './AiHelperWarning';
import { CeramahDocument } from './CeramahDocument';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SignatureBlock } from './SignatureBlock';

interface ArchiveViewProps {
  items: SavedProduction[];
  profile: PenyuluhProfile;
  onDelete: (id: string) => void;
  onUpdateItem: (id: string, nextContent: string) => void;
  onOpenInStudio: (item: SavedProduction) => void;
  onStartNew: () => void;
}

export function ArchiveView({
  items,
  profile,
  onDelete,
  onUpdateItem,
  onOpenInStudio,
  onStartNew,
}: ArchiveViewProps) {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | StudioModeId>('all');
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.brief.toLowerCase().includes(q) ||
        MODE_MAP[item.mode].command.toLowerCase().includes(q)
      );
    });
  }, [items, query, modeFilter]);

  const activeItem = filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const handleCopy = async (item: SavedProduction) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleExportPdf = async (item: SavedProduction) => {
    if (isExportingPdf) return;
    if (isEditing) {
      setIsEditing(false);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))
      );
    }
    if (!previewRef.current) return;
    setActionNotice(null);
    setIsExportingPdf(true);
    try {
      await exportElementToPdf({
        element: previewRef.current,
        title: item.title,
        mode: item.mode,
        profile,
        docHeading:
          item.mode === 'penyuluh'
            ? getPenyuluhHeaderTitle(item.options?.jenisDokumen)
            : undefined,
      });
      setActionNotice('File PDF berhasil disiapkan dan diunduh.');
      window.setTimeout(() => setActionNotice(null), 3500);
    } catch (err) {
      console.error('[Archive PDF export error]', err);
      setActionNotice('Gagal membuat file PDF. Silakan coba kembali.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrint = async () => {
    setActionNotice(null);
    if (isEditing) {
      setIsEditing(false);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))
      );
    }
    const inIframe = window.self !== window.top;
    try {
      window.print();
      if (inIframe) {
        setActionNotice(
          'Jika dialog cetak tidak muncul di pratinjau, gunakan tombol Unduh PDF.'
        );
      }
    } catch {
      setActionNotice('Dialog cetak dibatasi oleh pratinjau. Silakan gunakan tombol Unduh PDF.');
    }
  };

  if (items.length === 0) {
    return (
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14">
        <div className="bg-white border border-[#E4DFD5] rounded-xl px-8 py-16 text-center max-w-2xl mx-auto">
          <p className="text-xs tracking-wide text-[#94662A] font-medium mb-3">
            Arsip Produksi
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143A2F] mb-3">
            Belum ada naskah yang tersimpan
          </h1>
          <p className="text-[#635C52] leading-relaxed mb-8 max-w-md mx-auto">
            Setiap video dakwah, naskah ceramah, analisis kitab, atau modul SI-Ber yang Anda simpan akan tersusun rapi di perangkat ini agar mudah dibuka kembali.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-[#F8F6F1] bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer"
          >
            Mulai Produksi Pertama
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1440px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD5]">
        <div>
          <p className="text-xs tracking-wide text-[#94662A] font-medium mb-1">
            Dokumentasi Lokal · {items.length} materi tersimpan
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143A2F]">
            Arsip Produksi Dakwah
          </h1>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#635C52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul atau topik..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E4DFD5] rounded-lg text-[#24211D] placeholder:text-[#8A8276] focus:outline-none focus:ring-2 focus:ring-[#143A2F]/25 focus:border-[#143A2F]"
          />
        </div>
      </div>

      {/* Mode filter segmented row */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-4 border-b border-[#E4DFD5]">
        <button
          type="button"
          onClick={() => {
            setModeFilter('all');
            setIsEditing(false);
          }}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            modeFilter === 'all'
              ? 'bg-[#143A2F] text-[#F8F6F1]'
              : 'text-[#635C52] hover:bg-[#F0ECE3] hover:text-[#24211D]'
          }`}
        >
          Semua ({items.length})
        </button>
        {STUDIO_MODES.map((m) => {
          const count = items.filter((item) => item.mode === m.id).length;
          if (count === 0) return null;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setModeFilter(m.id);
                setIsEditing(false);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                modeFilter === m.id
                  ? 'bg-[#143A2F] text-[#F8F6F1]'
                  : 'text-[#635C52] hover:bg-[#F0ECE3] hover:text-[#24211D]'
              }`}
            >
              {m.shortTitle} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-[#635C52]">
          <p className="text-sm">Tidak ada materi yang cocok dengan kata kunci tersebut.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-start">
          {/* Archive list */}
          <div className="lg:col-span-4 divide-y divide-[#E4DFD5] bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
            {filtered.map((item) => {
              const modeInfo = MODE_MAP[item.mode];
              const isSelected = activeItem?.id === item.id;
              const dateLabel = new Date(item.createdAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setIsEditing(false);
                  }}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#F0ECE3]' : 'bg-white hover:bg-[#F8F6F1]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-[#635C52] mb-1.5">
                    <span className="font-medium text-[#94662A]">{modeInfo.command}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{dateLabel}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#24211D] leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#635C52] mt-1 line-clamp-1">{item.brief}</p>
                </button>
              );
            })}
          </div>

          {/* Preview pane */}
          {activeItem && (
            <div className="lg:col-span-8 bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4DFD5] flex flex-wrap items-center justify-between gap-3 bg-[#F8F6F1]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#635C52]">
                    <span className="font-medium text-[#94662A]">{MODE_MAP[activeItem.mode].title}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(activeItem.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#143A2F] truncate">
                    {activeItem.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      isEditing
                        ? 'bg-[#EAF1EE] border-[#143A2F] text-[#143A2F]'
                        : 'border-[#E4DFD5] bg-white text-[#24211D] hover:bg-[#F0ECE3]'
                    }`}
                  >
                    {isEditing ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                    <span>{isEditing ? 'Selesai Edit' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInStudio(activeItem)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#143A2F] text-[#F8F6F1] rounded-lg hover:bg-[#1F5343] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>Lanjutkan di Studio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeItem)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E4DFD5] bg-white text-[#24211D] rounded-lg hover:bg-[#F0ECE3] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedId === activeItem.id ? (
                      <Check className="w-3.5 h-3.5 text-[#143A2F]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeItem.id ? 'Tersalin' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportPdf(activeItem)}
                    disabled={isExportingPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E4DFD5] bg-white text-[#143A2F] rounded-lg hover:bg-[#F0ECE3] transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5" />
                    )}
                    <span>{isExportingPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    aria-label="Cetak dokumen"
                    className="inline-flex items-center justify-center w-9 h-9 border border-[#E4DFD5] bg-white text-[#24211D] rounded-lg hover:bg-[#F0ECE3] transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadMarkdownFile(
                        `${activeItem.mode}-${slugifyFilename(activeItem.title)}.md`,
                        activeItem.content
                      )
                    }
                    aria-label="Unduh file Markdown"
                    className="inline-flex items-center justify-center w-9 h-9 border border-[#E4DFD5] bg-white text-[#24211D] rounded-lg hover:bg-[#F0ECE3] transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(activeItem.id);
                      setIsEditing(false);
                      if (selectedId === activeItem.id) {
                        setSelectedId(null);
                      }
                    }}
                    aria-label="Hapus dari arsip"
                    className="inline-flex items-center justify-center w-9 h-9 border border-[#E4DFD5] bg-white text-[#8B3A3A] rounded-lg hover:bg-[#F8EDED] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {actionNotice && (
                <div className="no-print px-6 py-2.5 bg-[#F4EFE6] border-b border-[#E4DFD5] text-xs text-[#4E473E]">
                  {actionNotice}
                </div>
              )}

              <div className="no-print px-6 sm:px-9 pt-5">
                <AiHelperWarning compact />
              </div>

              <div ref={previewRef} className="print-canvas px-6 sm:px-8 py-6 max-w-3xl">
                {isEditing ? (
                  <div className="no-print space-y-2.5">
                    <p className="text-xs text-[#635C52]">
                      Edit teks arsip di bawah ini. Perubahan otomatis tersimpan untuk pratinjau, Unduh PDF, Cetak, dan Unduh .md.
                    </p>
                    <textarea
                      aria-label="Editor naskah arsip"
                      value={activeItem.content}
                      onChange={(e) => onUpdateItem(activeItem.id, e.target.value)}
                      rows={22}
                      className="w-full px-4 py-3 text-[14px] leading-relaxed font-mono bg-[#F8F6F1] border border-[#D8D1C4] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F] resize-y"
                    />
                  </div>
                ) : activeItem.mode === 'ceramah' ? (
                  <CeramahDocument
                    content={activeItem.content}
                    profile={profile}
                    options={activeItem.options}
                    showSignature
                  />
                ) : (
                  <>
                    <MarkdownRenderer content={activeItem.content} />
                    {activeItem.mode === 'penyuluh' && (
                      <SignatureBlock
                        profile={profile}
                        tanggal={activeItem.options?.tanggal}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
