import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  FileDown,
  Loader2,
  Pencil,
  Printer,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  detectModeFromCommand,
  getPenyuluhHeaderTitle,
  MODE_GROUPS,
  MODE_MAP,
  STUDIO_IMAGES,
  STUDIO_MODES,
} from '../data/modes';
import { LibraryDocument, PenyuluhProfile, StudioMessage, StudioModeId } from '../types';
import { exportElementToPdf } from '../utils/pdf';
import {
  downloadMarkdownFile,
  extractDocumentTitle,
  resizeSignatureImage,
  slugifyFilename,
} from '../utils/storage';
import { AiHelperWarning } from './AiHelperWarning';
import { CeramahDocument } from './CeramahDocument';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SignatureBlock } from './SignatureBlock';

interface StudioWorkspaceProps {
  activeMode: StudioModeId;
  onModeChange: (mode: StudioModeId) => void;
  profile: PenyuluhProfile;
  onProfileChange: (next: PenyuluhProfile) => void;
  messages: StudioMessage[];
  onMessagesChange: (next: StudioMessage[]) => void;
  options: Record<string, string>;
  onOptionsChange: (next: Record<string, string>) => void;
  prompt: string;
  onPromptChange: (next: string) => void;
  onSaveArchive: (title: string, brief: string, content: string, mode: StudioModeId, options: Record<string, string>, messages: StudioMessage[]) => void;
  isArchivedCurrent: boolean;
  onResetSession: () => void;
  libraryDocs: LibraryDocument[];
}

export function StudioWorkspace({
  activeMode,
  onModeChange,
  profile,
  onProfileChange,
  messages,
  onMessagesChange,
  options,
  onOptionsChange,
  prompt,
  onPromptChange,
  onSaveArchive,
  isArchivedCurrent,
  onResetSession,
  libraryDocs,
}: StudioWorkspaceProps) {
  const [followUp, setFollowUp] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [initialBrief, setInitialBrief] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const outputEndRef = useRef<HTMLDivElement | null>(null);
  const outputContentRef = useRef<HTMLDivElement | null>(null);
  const signatureInputRef = useRef<HTMLInputElement | null>(null);

  const handleQuickSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorText(null);
    try {
      const dataUrl = await resizeSignatureImage(file);
      onProfileChange({ ...profile, signatureDataUrl: dataUrl });
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal memuat gambar tanda tangan.');
    }
  };

  const modeConfig = MODE_MAP[activeMode];
  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const firstUser = messages.find((m) => m.role === 'user');
  const hasOutput = messages.length > 0;

  useEffect(() => {
    setJustSaved(isArchivedCurrent);
  }, [isArchivedCurrent]);

  useEffect(() => {
    setIsEditing(false);
  }, [activeMode]);

  const handlePromptInput = (value: string) => {
    const detected = detectModeFromCommand(value);
    if (detected.mode && detected.mode !== activeMode) {
      onModeChange(detected.mode);
      onPromptChange(detected.strippedText);
      return;
    }
    onPromptChange(value);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const runGeneration = async (
    userText: string,
    targetMode: StudioModeId,
    priorMessages: StudioMessage[],
    clearFollowUp: boolean
  ) => {
    const trimmed = userText.trim();
    if (!trimmed || isStreaming) return;

    setErrorText(null);
    setJustSaved(false);
    setIsEditing(false);
    if (priorMessages.length === 0) {
      setInitialBrief(trimmed);
    }

    const userMsg: StudioMessage = {
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const assistantPlaceholder: StudioMessage = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...priorMessages, userMsg, assistantPlaceholder];
    onMessagesChange(nextMessages);
    if (clearFollowUp) {
      setFollowUp('');
    }
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: targetMode,
          prompt: trimmed,
          options,
          profile,
          libraryDocs,
          history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let serverError = 'Gagal terhubung ke layanan studio. Silakan coba kembali.';
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) serverError = data.error;
        } catch {
          // Use fallback
        }
        throw new Error(serverError);
      }

      if (!response.body) {
        throw new Error('Aliran respons tidak tersedia. Silakan coba kembali.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      const processChunk = (chunk: string) => {
        const line = chunk.trim();
        if (!line || line.startsWith(':') || !line.startsWith('data:')) return;
        const rawJson = line.slice(5).trim();
        if (!rawJson) return;
        let parsed: { type?: string; text?: string; error?: string };
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          return;
        }

        if (parsed.type === 'delta' && parsed.text) {
          accumulated += parsed.text;
          const updated = [...nextMessages];
          updated[updated.length - 1] = {
            ...assistantPlaceholder,
            content: accumulated,
          };
          onMessagesChange(updated);
        } else if (parsed.type === 'error') {
          throw new Error(parsed.error || 'Terjadi kendala saat menyusun materi.');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          if (buffer.trim()) {
            for (const tail of buffer.replace(/\r\n/g, '\n').split('\n\n')) {
              processChunk(tail);
            }
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          processChunk(chunk);
        }
      }

      if (!accumulated.trim()) {
        throw new Error('Layanan tidak mengembalikan teks. Silakan periksa kembali topik Anda dan coba ulang.');
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala saat menyusun materi. Silakan coba kembali.';
      setErrorText(message);
      // Remove empty assistant placeholder on error
      onMessagesChange(priorMessages);
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const detected = detectModeFromCommand(prompt);
    const targetMode = detected.mode ?? activeMode;
    const cleanedPrompt = detected.mode ? detected.strippedText : prompt;
    if (detected.mode && detected.mode !== activeMode) {
      onModeChange(detected.mode);
    }
    if (!cleanedPrompt.trim()) {
      const namaKegiatan = (options.namaKegiatan || '').trim();
      if (targetMode === 'penyuluh' && namaKegiatan) {
        const docLabel = getPenyuluhHeaderTitle(options.jenisDokumen);
        void runGeneration(
          `Susun ${docLabel.toLowerCase()} untuk kegiatan "${namaKegiatan}".`,
          targetMode,
          [],
          false
        );
        return;
      }
      setErrorText(
        targetMode === 'penyuluh'
          ? 'Mohon isi Nama Kegiatan atau tuliskan arahan kegiatan terlebih dahulu.'
          : 'Mohon tuliskan topik, ayat, teks Arab, atau kebutuhan materi terlebih dahulu.'
      );
      return;
    }
    void runGeneration(cleanedPrompt, targetMode, [], false);
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp.trim()) return;
    void runGeneration(followUp, activeMode, messages, true);
  };

  const handleCopyOutput = async () => {
    if (!latestAssistant?.content) return;
    try {
      await navigator.clipboard.writeText(latestAssistant.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadOutput = () => {
    if (!latestAssistant?.content) return;
    const title = extractDocumentTitle(latestAssistant.content, firstUser?.content || modeConfig.title);
    downloadMarkdownFile(`${activeMode}-${slugifyFilename(title)}.md`, latestAssistant.content);
  };

  const handleSaveToArchive = () => {
    if (!latestAssistant?.content) return;
    const brief = firstUser?.content || initialBrief || modeConfig.title;
    const title = extractDocumentTitle(latestAssistant.content, brief);
    onSaveArchive(title, brief, latestAssistant.content, activeMode, options, messages);
    setJustSaved(true);
  };

  const handleUpdateLatestAssistant = (nextContent: string) => {
    const idx = [...messages].map((m) => m.role).lastIndexOf('assistant');
    if (idx < 0) return;
    const updated = messages.map((m, i) => (i === idx ? { ...m, content: nextContent } : m));
    onMessagesChange(updated);
    setJustSaved(false);
  };

  const handleExportPdf = async () => {
    if (!latestAssistant?.content || isExportingPdf) return;
    if (isEditing) {
      setIsEditing(false);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined)))
      );
    }
    if (!outputContentRef.current) return;
    setActionNotice(null);
    setIsExportingPdf(true);
    try {
      const title = extractDocumentTitle(
        latestAssistant.content,
        firstUser?.content || modeConfig.title
      );
      await exportElementToPdf({
        element: outputContentRef.current,
        title,
        mode: activeMode,
        profile,
        docHeading:
          activeMode === 'penyuluh'
            ? getPenyuluhHeaderTitle(options.jenisDokumen)
            : undefined,
      });
      setActionNotice('File PDF berhasil disiapkan dan diunduh.');
      window.setTimeout(() => setActionNotice(null), 3500);
    } catch (err) {
      console.error('[PDF export error]', err);
      setActionNotice('Gagal membuat file PDF. Silakan coba kembali atau gunakan Unduh .md.');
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
          'Jika dialog cetak tidak muncul di pratinjau, gunakan tombol Unduh PDF atau buka aplikasi di tab baru setelah Publish.'
        );
      }
    } catch {
      setActionNotice('Dialog cetak dibatasi oleh pratinjau. Silakan gunakan tombol Unduh PDF.');
    }
  };

  const handleRegenerate = () => {
    const first = firstUser?.content || prompt;
    if (!first.trim()) return;
    void runGeneration(first, activeMode, [], false);
  };

  useEffect(() => {
    if (isStreaming && outputEndRef.current) {
      const rect = outputEndRef.current.getBoundingClientRect();
      if (rect.bottom > window.innerHeight + 60) {
        outputEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }
  }, [latestAssistant?.content, isStreaming]);

  const showLetterhead = activeMode === 'ceramah' || activeMode === 'penyuluh';

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8 items-start">
        {/* Left Mode Rail (Desktop) */}
        <aside className="no-print hidden lg:block sticky top-24 space-y-6">
          <div className="bg-white border border-[#E4DFD5] rounded-xl p-4 space-y-5">
            {MODE_GROUPS.map((group) => {
              const items = STUDIO_MODES.filter((m) => m.group === group.id);
              return (
                <div key={group.id}>
                  <p className="px-2.5 text-[11px] font-medium text-[#8A8276] tracking-wide mb-2">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const active = item.id === activeMode;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (isStreaming) return;
                            onModeChange(item.id);
                            setErrorText(null);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#143A2F] text-[#F8F6F1]'
                              : 'text-[#2D2924] hover:bg-[#F0ECE3]'
                          } ${isStreaming ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <span className="text-sm font-medium truncate">{item.shortTitle}</span>
                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              active ? 'text-[#E2C899]' : 'text-[#8A8276]'
                            }`}
                          >
                            {item.command}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-3 text-xs text-[#635C52] leading-relaxed">
            <p className="font-medium text-[#24211D]">{profile.brandName} · {profile.unitKerja}</p>
            <p className="mt-1 italic">“{profile.tagline}”</p>
          </div>
        </aside>

        {/* Mobile Mode Selector Strip */}
        <div className="no-print lg:hidden -mx-5 px-5 overflow-x-auto pb-1">
          <div className="flex items-center gap-2 min-w-max">
            {STUDIO_MODES.map((item) => {
              const active = item.id === activeMode;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isStreaming) return;
                    onModeChange(item.id);
                    setErrorText(null);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#143A2F] text-[#F8F6F1] border-[#143A2F]'
                      : 'bg-white text-[#2D2924] border-[#E4DFD5] hover:bg-[#F0ECE3]'
                  }`}
                >
                  {item.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Production Canvas */}
        <div className="min-w-0 space-y-6">
          {/* Editorial Hero Split — shown on fresh canvas */}
          {!hasOutput && (
            <section className="no-print space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-0 bg-white border border-[#E4DFD5] rounded-xl overflow-hidden items-stretch">
                <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
                  <p className="text-xs font-medium tracking-wide text-[#94662A] mb-3">
                    ISDA' Prodio · {profile.brandName} · {profile.unitKerja}
                  </p>
                  <h1 className="font-display text-3xl sm:text-[42px] font-semibold text-[#143A2F] leading-[1.12] mb-4">
                    Islamic Da’wah AI Production Studio
                  </h1>
                  <p className="text-[15px] text-[#575046] leading-relaxed max-w-xl mb-5">
                    Studio terpadu untuk menyusun naskah ceramah, video dakwah vertikal, kajian kitab turats, tafsir Al-Qur’an, desain flyer instansi, hingga modul SI-Ber IPARI dengan bahasa yang ramah dan rujukan yang jelas.
                  </p>
                  <p className="text-sm font-display italic text-[#143A2F]">
                    “{profile.tagline}”
                  </p>
                </div>
                <div className="md:col-span-5 min-h-[210px] bg-[#143A2F]">
                  <img
                    src={STUDIO_IMAGES.heroGeometry}
                    alt="Cahaya keemasan pagi menembus kisi kayu geometris Islami di dalam masjid"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* 4-column studio overview strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E4DFD5] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E4DFD5] overflow-hidden">
                <div className="p-5">
                  <p className="font-display text-2xl font-semibold text-[#143A2F] tabular-nums">11 Mode</p>
                  <p className="text-xs text-[#635C52] mt-1">Produksi dakwah & sistem</p>
                </div>
                <div className="p-5 border-l lg:border-l-0 border-[#E4DFD5]">
                  <p className="font-display text-2xl font-semibold text-[#143A2F] tabular-nums">9:16</p>
                  <p className="text-xs text-[#635C52] mt-1">Video Reels & Veo siap pakai</p>
                </div>
                <div className="p-5">
                  <p className="font-display text-2xl font-semibold text-[#143A2F]">RTL Arab</p>
                  <p className="text-xs text-[#635C52] mt-1">Harakat & nahwu sharaf rapi</p>
                </div>
                <div className="p-5 border-l lg:border-l-0 border-[#E4DFD5]">
                  <p className="font-display text-2xl font-semibold text-[#143A2F]">Siap Cetak</p>
                  <p className="text-xs text-[#635C52] mt-1">Kop & tanda tangan penyuluh</p>
                </div>
              </div>
            </section>
          )}

          {/* Prominent AI Disclaimer — always visible in every Studio mode */}
          <AiHelperWarning />

          {/* Mode Composer Card */}
          <form
            onSubmit={handleSubmit}
            className="no-print bg-white border border-[#E4DFD5] rounded-xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E4DFD5] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#635C52] mb-1">
                  <span className="font-mono font-medium text-[#94662A]">{modeConfig.command}</span>
                  <span aria-hidden="true">·</span>
                  <span>{modeConfig.formatLabel}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#143A2F]">
                  {modeConfig.title}
                </h2>
                <p className="text-sm text-[#575046] mt-1 max-w-2xl leading-relaxed">
                  {modeConfig.description}
                </p>
              </div>
              {hasOutput && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    onResetSession();
                  }}
                  disabled={isStreaming}
                  className="self-start inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#635C52] border border-[#E4DFD5] rounded-lg hover:bg-[#F0ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Topik Baru</span>
                </button>
              )}
            </div>

            {/* Mode-Specific Fields */}
            {modeConfig.fields.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {modeConfig.fields.map((field) => {
                  const value = options[field.key] ?? field.defaultValue;
                  return (
                    <div key={field.key}>
                      <label
                        htmlFor={`opt-${field.key}`}
                        className="block text-xs font-medium text-[#635C52] mb-1.5"
                      >
                        {field.label}
                      </label>
                      {field.type === 'select' ? (
                        <select
                          id={`opt-${field.key}`}
                          value={value}
                          onChange={(e) =>
                            onOptionsChange({ ...options, [field.key]: e.target.value })
                          }
                          className="w-full px-3.5 py-2 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
                        >
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <input
                            id={`opt-${field.key}`}
                            type={field.type}
                            list={field.options?.length ? `list-${field.key}` : undefined}
                            value={value}
                            placeholder={field.placeholder}
                            onChange={(e) =>
                              onOptionsChange({ ...options, [field.key]: e.target.value })
                            }
                            className="w-full px-3.5 py-2 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
                          />
                          {field.options?.length ? (
                            <datalist id={`list-${field.key}`}>
                              {field.options.map((opt) => (
                                <option key={opt.value} value={opt.value} />
                              ))}
                            </datalist>
                          ) : null}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Signature Upload for Ceramah & Penyuluh */}
            {showLetterhead && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg">
                <div className="flex items-center gap-3 min-w-0">
                  {profile.signatureDataUrl ? (
                    <div className="bg-white border border-[#E4DFD5] rounded px-2.5 py-1 h-11 flex items-center justify-center shrink-0">
                      <img
                        src={profile.signatureDataUrl}
                        alt={`Tanda tangan ${profile.nama}`}
                        className="max-h-9 max-w-[110px] object-contain mix-blend-multiply"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#24211D]">
                      Tanda Tangan Penyuluh ({profile.nama})
                    </p>
                    <p className="text-[11px] text-[#635C52] truncate">
                      {profile.signatureDataUrl
                        ? 'Otomatis disisipkan di akhir naskah, cetak & PDF.'
                        : 'Unggah PNG/JPG tanda tangan untuk langsung disisipkan di naskah.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={signatureInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQuickSignatureUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => signatureInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4DFD5] text-[#143A2F] rounded-md hover:border-[#143A2F] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{profile.signatureDataUrl ? 'Ganti' : 'Unggah TTD'}</span>
                  </button>
                  {profile.signatureDataUrl && (
                    <button
                      type="button"
                      onClick={() => onProfileChange({ ...profile, signatureDataUrl: '' })}
                      aria-label="Hapus tanda tangan"
                      className="inline-flex items-center justify-center w-8 h-8 border border-[#E4DFD5] bg-white text-[#8B3A3A] rounded-md hover:bg-[#F8EDED] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Main Brief Input */}
            <div>
              <label htmlFor="studio-prompt" className="block text-xs font-medium text-[#635C52] mb-1.5">
                Topik, teks Arab, atau arahan produksi (ketik <span className="font-mono text-[#143A2F]">/</span> + nama mode untuk berpindah cepat)
              </label>
              <textarea
                id="studio-prompt"
                rows={hasOutput ? 2 : 4}
                value={prompt}
                onChange={(e) => handlePromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit(e as unknown as React.FormEvent);
                  }
                }}
                placeholder={modeConfig.placeholder}
                className="w-full px-4 py-3 text-[15px] leading-relaxed bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] placeholder:text-[#8A8276] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F] resize-y"
              />
            </div>

            {/* Quick Example Prompts + Submit */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-xs text-[#8A8276] shrink-0">Contoh:</span>
                {modeConfig.examples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => onPromptChange(ex)}
                    className="px-3 py-1.5 text-xs text-[#4E473E] bg-[#F8F6F1] border border-[#E4DFD5] rounded-md hover:border-[#143A2F] hover:text-[#143A2F] transition-colors truncate max-w-[260px] cursor-pointer"
                  >
                    {ex}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#8B3A3A] text-white rounded-lg hover:bg-[#742F2F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Hentikan</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#143A2F] text-[#F8F6F1] rounded-lg hover:bg-[#1F5343] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Susun Materi</span>
                  </button>
                )}
              </div>
            </div>

            {errorText && (
              <div
                role="alert"
                className="px-4 py-3 text-sm text-[#7A2727] bg-[#FBF2F2] border border-[#E8CACA] rounded-lg"
              >
                {errorText}
              </div>
            )}
          </form>

          {/* Deliverables hint when idle */}
          {!hasOutput && (
            <div className="no-print px-1 text-xs text-[#635C52] leading-relaxed">
              <span className="font-medium text-[#24211D]">Struktur hasil {modeConfig.command}:</span>{' '}
              {modeConfig.deliverables.join(' · ')}
            </div>
          )}

          {/* Output Canvas */}
          {hasOutput && (
            <article className="print-canvas bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
              {/* Printable Official Header for /penyuluh only (/ceramah renders its own green block kop) */}
              {activeMode === 'penyuluh' && (
                <div
                  className="print-only bg-[#143A2F] text-[#FFFFFF] text-center py-2.5 px-4 mb-5"
                  style={{
                    backgroundColor: '#143A2F',
                    color: '#FFFFFF',
                    WebkitPrintColorAdjust: 'exact',
                    printColorAdjust: 'exact',
                  }}
                >
                  <p className="text-[14px] font-bold tracking-[0.06em] uppercase">
                    {getPenyuluhHeaderTitle(options.jenisDokumen)}
                  </p>
                </div>
              )}

              {/* Action Bar */}
              <div className="no-print px-6 py-3.5 border-b border-[#E4DFD5] bg-[#F8F6F1] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#635C52]">
                  <span className="font-mono font-medium text-[#94662A]">{modeConfig.command}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isStreaming
                      ? 'Sedang menyusun materi...'
                      : `Selesai · ${Math.ceil(messages.length / 2)} putaran`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing((prev) => !prev)}
                    disabled={!latestAssistant?.content || isStreaming}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap ${
                      isEditing
                        ? 'bg-[#EAF1EE] border-[#143A2F] text-[#143A2F]'
                        : 'bg-white border-[#E4DFD5] text-[#24211D] hover:bg-[#F0ECE3]'
                    }`}
                  >
                    {isEditing ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                    <span>{isEditing ? 'Selesai Edit' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyOutput}
                    disabled={!latestAssistant?.content}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4DFD5] text-[#24211D] rounded-md hover:bg-[#F0ECE3] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#143A2F]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadOutput}
                    disabled={!latestAssistant?.content || isStreaming}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4DFD5] text-[#24211D] rounded-md hover:bg-[#F0ECE3] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .md</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={!latestAssistant?.content || isStreaming || isExportingPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4DFD5] text-[#143A2F] rounded-md hover:bg-[#F0ECE3] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
                    disabled={!latestAssistant?.content || isStreaming}
                    title="Cetak langsung melalui dialog printer browser"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#E4DFD5] text-[#24211D] rounded-md hover:bg-[#F0ECE3] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToArchive}
                    disabled={!latestAssistant?.content || isStreaming || justSaved}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors disabled:opacity-80 cursor-pointer whitespace-nowrap ${
                      justSaved
                        ? 'bg-[#EAF1EE] border-[#C5D8D0] text-[#143A2F]'
                        : 'bg-[#143A2F] border-[#143A2F] text-[#F8F6F1] hover:bg-[#1F5343]'
                    }`}
                  >
                    {justSaved ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    <span>{justSaved ? 'Tersimpan' : 'Simpan Arsip'}</span>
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

              {/* Conversation Thread */}
              <div className="px-6 sm:px-9 py-7 space-y-8">
                {messages.map((msg, idx) => {
                  if (msg.role === 'user') {
                    return (
                      <div
                        key={`${idx}-u`}
                        className="no-print pb-5 border-b border-[#EFEAE0]"
                      >
                        <p className="text-xs font-medium text-[#94662A] mb-1">
                          {idx === 0 ? 'Permintaan Awal' : 'Arahan Penyempurnaan'}
                        </p>
                        <p className="text-[15px] text-[#24211D] whitespace-pre-wrap leading-relaxed">
                          {msg.content}
                        </p>
                      </div>
                    );
                  }

                  const isLatestAssistant =
                    latestAssistant !== undefined &&
                    messages[idx] === latestAssistant;

                  return (
                    <div
                      key={`${idx}-a`}
                      ref={isLatestAssistant ? outputContentRef : undefined}
                      className={`max-w-3xl ${isLatestAssistant ? '' : 'no-print'}`}
                    >
                      {msg.content ? (
                        isLatestAssistant && isEditing ? (
                          <div className="no-print space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#635C52]">
                              <span>
                                Edit teks materi di bawah ini. Perubahan langsung diterapkan ke pratinjau, Unduh PDF, Cetak, dan Simpan Arsip.
                              </span>
                            </div>
                            <textarea
                              aria-label="Editor naskah materi"
                              value={msg.content}
                              onChange={(e) => handleUpdateLatestAssistant(e.target.value)}
                              rows={22}
                              className="w-full px-4 py-3 text-[14px] leading-relaxed font-mono bg-[#F8F6F1] border border-[#D8D1C4] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F] resize-y"
                            />
                          </div>
                        ) : activeMode === 'ceramah' && isLatestAssistant ? (
                          <CeramahDocument
                            content={msg.content}
                            profile={profile}
                            options={options}
                            showSignature={!isStreaming}
                          />
                        ) : (
                          <>
                            <MarkdownRenderer content={msg.content} />
                            {isLatestAssistant && activeMode === 'penyuluh' && !isStreaming && (
                              <SignatureBlock profile={profile} tanggal={options.tanggal} />
                            )}
                          </>
                        )
                      ) : (
                        <div className="space-y-3 py-2" aria-label="Sedang memuat konten">
                          <div className="h-5 w-48 bg-[#F0ECE3] rounded animate-pulse" />
                          <div className="h-4 w-full bg-[#F5F2EB] rounded animate-pulse" />
                          <div className="h-4 w-11/12 bg-[#F5F2EB] rounded animate-pulse" />
                          <div className="h-4 w-3/4 bg-[#F5F2EB] rounded animate-pulse" />
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={outputEndRef} />
              </div>

              {/* Follow-up Refinement Bar */}
              {!isStreaming && latestAssistant?.content && (
                <form
                  onSubmit={handleFollowUpSubmit}
                  className="no-print border-t border-[#E4DFD5] bg-[#F8F6F1] px-6 sm:px-9 py-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      type="text"
                      value={followUp}
                      onChange={(e) => setFollowUp(e.target.value)}
                      placeholder="Minta revisi lanjutan, misalnya: Perpendek narasi, tambahkan kisah sahabat, atau buat versi remaja..."
                      className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#E4DFD5] rounded-lg text-[#24211D] placeholder:text-[#8A8276] focus:outline-none focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="submit"
                        disabled={!followUp.trim()}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium bg-[#143A2F] text-[#F8F6F1] rounded-lg hover:bg-[#1F5343] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Perbarui</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium bg-white border border-[#E4DFD5] text-[#24211D] rounded-lg hover:bg-[#F0ECE3] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Ulangi</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
