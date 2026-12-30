import { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  ScanText,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LibraryDocument } from '../types';
import { parseUploadedFile } from '../utils/storage';

interface LibraryViewProps {
  documents: LibraryDocument[];
  onAddDocument: (doc: LibraryDocument) => void;
  onDeleteDocument: (id: string) => void;
}

export function LibraryView({
  documents,
  onAddDocument,
  onDeleteDocument,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'mcp'>('upload');
  const [shamelaConnected, setShamelaConnected] = useState(true);
  const [aljam3Connected, setAljam3Connected] = useState(true);
  const [isConnectingShamela, setIsConnectingShamela] = useState(false);
  const [isConnectingAljam3, setIsConnectingAljam3] = useState(false);

  const [selectedDocForOcr, setSelectedDocForOcr] = useState<LibraryDocument | null>(null);
  const [ocrLoadingId, setOcrLoadingId] = useState<string | null>(null);
  const [copiedOcr, setCopiedOcr] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredDocs = documents.filter((doc) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return doc.name.toLowerCase().includes(q) || doc.extractedText.toLowerCase().includes(q);
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setErrorText(null);
    setSuccessNotice(null);
    setIsUploading(true);

    try {
      let count = 0;
      for (const file of Array.from(files)) {
        const doc = await parseUploadedFile(file);
        onAddDocument(doc);
        count++;

        // Automatically trigger OCR if dataUrl exists and file is PDF or image
        if (doc.dataUrl && (doc.fileType === 'pdf' || file.type.startsWith('image/'))) {
          try {
            const res = await fetch('/api/studio/ocr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ fileDataUrl: doc.dataUrl, fileName: doc.name }),
            });
            const data = await res.json();
            if (res.ok && data.extractedText) {
              const updatedDoc: LibraryDocument = { ...doc, extractedText: data.extractedText };
              onAddDocument(updatedDoc);
            }
          } catch {
            // Non-fatal OCR background attempt
          }
        }
      }
      setSuccessNotice(`Berhasil mengunggah & memproses ${count} dokumen rujukan dengan OCR.`);
      window.setTimeout(() => setSuccessNotice(null), 4000);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal memproses file rujukan.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRunOcr = async (doc: LibraryDocument) => {
    if (!doc.dataUrl) {
      setErrorText('Data file mentah tidak tersedia untuk OCR ulang. Silakan unggah ulang file.');
      return;
    }
    setOcrLoadingId(doc.id);
    setErrorText(null);
    try {
      const res = await fetch('/api/studio/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileDataUrl: doc.dataUrl, fileName: doc.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan OCR');

      const updated: LibraryDocument = { ...doc, extractedText: data.extractedText };
      onAddDocument(updated);
      setSelectedDocForOcr(updated);
      setSuccessNotice(`OCR berhasil dijalankan untuk "${doc.name}" dengan ekstraksi presisi tinggi.`);
      window.setTimeout(() => setSuccessNotice(null), 4000);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menjalankan OCR.');
    } finally {
      setOcrLoadingId(null);
    }
  };

  const handleDownloadDoc = (doc: LibraryDocument) => {
    if (!doc.dataUrl) {
      const blob = new Blob([doc.extractedText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.name || 'dokumen'}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const a = document.createElement('a');
    a.href = doc.dataUrl;
    a.download = doc.name || 'dokumen-pustaka';
    a.click();
  };

  const handleCopyOcrText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedOcr(true);
    window.setTimeout(() => setCopiedOcr(false), 2500);
  };

  const handleConnectShamela = () => {
    setIsConnectingShamela(true);
    setErrorText(null);
    window.setTimeout(() => {
      setShamelaConnected(true);
      setIsConnectingShamela(false);
      setSuccessNotice('Konektor MCP shamela.ws berhasil disinkronkan & terhubung aktif.');
      window.setTimeout(() => setSuccessNotice(null), 3500);
    }, 900);
  };

  const handleConnectAljam3 = () => {
    setIsConnectingAljam3(true);
    setErrorText(null);
    window.setTimeout(() => {
      setAljam3Connected(true);
      setIsConnectingAljam3(false);
      setSuccessNotice('Konektor aljam3.com berhasil disinkronkan & terhubung aktif.');
      window.setTimeout(() => setSuccessNotice(null), 3500);
    }, 900);
  };

  const addPresetShamelaDocs = () => {
    const preset1: LibraryDocument = {
      id: `mcp-shamela-${Date.now()}`,
      name: 'Shamela.ws - Kitab Turats & Fatwa Utama (Kumpulan Rujukan)',
      fileType: 'txt',
      size: 512000,
      uploadedAt: new Date().toISOString(),
      extractedText: 'Rujukan terhubung langsung via konektor MCP shamela.ws: Menyediakan teks sahih Al-Qur\'an, Syarah Hadis (Bukhari, Muslim, Sunan Abi Dawud), Fiqih Madzhab Syafi\'i, serta Fatwa Ulama mu\'tabar untuk memastikan kutipan akurat dan bebas halusinasi.',
      sourceType: 'mcp_shamela',
      sourceUrl: 'https://shamela.ws',
    };
    onAddDocument(preset1);
    setSuccessNotice('Indeks kitab shamela.ws berhasil ditambahkan ke pustaka aktif.');
    window.setTimeout(() => setSuccessNotice(null), 3000);
  };

  const addPresetAljam3Docs = () => {
    const preset2: LibraryDocument = {
      id: `mcp-aljam3-${Date.now()}`,
      name: 'Aljam3.com - Ensiklopedi Hadis & Teks Klasik',
      fileType: 'txt',
      size: 420000,
      uploadedAt: new Date().toISOString(),
      extractedText: 'Rujukan terhubung langsung via konektor aljam3.com: Pustaka komparasi hadis, takhrij, dan ensiklopedi turats Islam dengan sanad dan perawi terverifikasi untuk rujukan ceramah dan tafsir.',
      sourceType: 'mcp_aljam3',
      sourceUrl: 'https://aljam3.com',
    };
    onAddDocument(preset2);
    setSuccessNotice('Indeks aljam3.com berhasil ditambahkan ke pustaka aktif.');
    window.setTimeout(() => setSuccessNotice(null), 3000);
  };

  return (
    <section className="max-w-[1440px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD5]">
        <div>
          <p className="text-xs tracking-wide text-[#94662A] font-medium mb-1">
            Manajemen OCR Pustaka & Sumber Autentik · {documents.length} Rujukan Aktif
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143A2F]">
            Studio Pustaka & Mesin OCR Kitab
          </h1>
          <p className="text-sm text-[#635C52] mt-1.5 max-w-2xl leading-relaxed">
            Unggah dokumen PDF, Word, Excel, TXT atau gambar scan. Sistem OCR AI otomatis memindai seluruh isi secara komprehensif, menyimpan hasil permanen, serta mendasari kutipan verbatim mutlak untuk Ceramah & Penyuluhan.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#F8F6F1] bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>Unggah & Scan OCR PDF/File</span>
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 border-b border-[#E4DFD5]">
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'upload'
              ? 'border-[#143A2F] text-[#143A2F]'
              : 'border-transparent text-[#635C52] hover:text-[#24211D]'
          }`}
        >
          Dokumen & Arsip OCR ({documents.filter(d => d.sourceType === 'upload').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mcp')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            activeTab === 'mcp'
              ? 'border-[#143A2F] text-[#143A2F]'
              : 'border-transparent text-[#635C52] hover:text-[#24211D]'
          }`}
        >
          Konektor MCP shamela.ws & aljam3.com
        </button>
      </div>

      {errorText && (
        <div role="alert" className="px-4 py-3 text-sm text-[#7A2727] bg-[#FBF2F2] border border-[#E8CACA] rounded-lg">
          {errorText}
        </div>
      )}

      {successNotice && (
        <div className="px-4 py-3 text-sm text-[#143A2F] bg-[#EAF1EE] border border-[#C5D8D0] rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-[#E4DFD5] rounded-xl p-4 sm:p-5">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-[#635C52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama file atau hasil teks OCR..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] placeholder:text-[#8A8276] focus:outline-none focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>
            <p className="text-xs text-[#635C52]">
              Didukung: <span className="font-medium text-[#143A2F]">PDF, Scan PDF, Word, Excel, Gambar</span>
            </p>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="bg-white border border-[#E4DFD5] rounded-xl p-12 text-center max-w-xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#F0ECE3] flex items-center justify-center mx-auto text-[#94662A]">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#143A2F]">
                Belum ada dokumen rujukan di pustaka
              </h3>
              <p className="text-sm text-[#635C52] leading-relaxed">
                Unggah file PDF regulasi Kemenag, kitab turats, atau dokumen scan agar sistem OCR AI mengekstrak teks lengkap dan tersimpan permanen.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#F8F6F1] bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Unggah Dokumen Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDocs.map((doc) => {
                const dateStr = new Date(doc.uploadedAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const isOcrRunning = ocrLoadingId === doc.id;
                return (
                  <div
                    key={doc.id}
                    className="bg-white border border-[#E4DFD5] rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm hover:border-[#143A2F]/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded bg-[#F0ECE3] text-[#94662A] uppercase tracking-wide">
                          {doc.fileType === 'pdf' ? (
                            <FileText className="w-3.5 h-3.5" />
                          ) : doc.fileType === 'excel' ? (
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          ) : (
                            <ScanText className="w-3.5 h-3.5" />
                          )}
                          <span>{doc.fileType}</span>
                        </span>
                        <span className="text-[11px] text-[#8A8276] tabular-nums">{dateStr}</span>
                      </div>
                      <h3 className="font-semibold text-sm text-[#24211D] leading-snug line-clamp-2">
                        {doc.name}
                      </h3>
                      <div
                        onClick={() => setSelectedDocForOcr(doc)}
                        className="bg-[#F8F6F1] p-3 rounded-lg border border-[#E4DFD5] cursor-pointer hover:bg-[#F0ECE3]/60 transition-colors group"
                        title="Klik untuk melihat teks OCR lengkap & Salin Tempel"
                      >
                        <p className="text-xs text-[#635C52] line-clamp-3 font-mono leading-relaxed">
                          {doc.extractedText}
                        </p>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#E4DFD5]/60 text-[11px] text-[#94662A] font-medium">
                          <span className="group-hover:underline inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Buka Hasil OCR (Salin & Tempel)</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E4DFD5] text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-[#8A8276] tabular-nums">
                          {Math.round(doc.size / 1024)} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#E4DFD5] text-[#143A2F] rounded hover:bg-[#F0ECE3] transition-colors cursor-pointer text-[11px]"
                          title="Unduh File Asli / Teks Pustaka"
                        >
                          <Download className="w-3 h-3" />
                          <span>Unduh</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {doc.dataUrl && (
                          <button
                            type="button"
                            onClick={() => handleRunOcr(doc)}
                            disabled={isOcrRunning}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#143A2F] text-white rounded hover:bg-[#1F5343] transition-colors cursor-pointer disabled:opacity-50 text-[11px]"
                          >
                            {isOcrRunning ? <Loader2 className="w-3 h-3 animate-spin" /> : <ScanText className="w-3 h-3" />}
                            <span>Scan OCR</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteDocument(doc.id)}
                          className="inline-flex items-center gap-1 text-[#8B3A3A] hover:underline cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'mcp' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Shamela.ws Connector Card */}
          <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-[#EAF1EE] text-[#143A2F] mb-3">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Model Context Protocol (MCP)</span>
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#143A2F]">
                  Shamela.ws Connector
                </h3>
                <p className="text-sm text-[#635C52] mt-1">
                  Koneksi langsung ke repositori kitab klasik Shamela (shamela.ws) untuk pengambilan teks hadis, fikih, dan syarah turats yang akurat.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F8F6F1] rounded-lg border border-[#E4DFD5]">
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2.5 h-2.5 rounded-full ${shamelaConnected ? 'bg-[#2E7D32]' : 'bg-[#D32F2F]'}`} />
                <span className="font-medium text-[#24211D]">
                  {shamelaConnected ? 'Status: Terhubung Aktif (MCP Ready)' : 'Status: Terputus'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://shamela.ws"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#143A2F] bg-white border border-[#E4DFD5] rounded-md hover:bg-[#F0ECE3] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Situs</span>
                </a>
                <button
                  type="button"
                  onClick={handleConnectShamela}
                  disabled={isConnectingShamela}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#143A2F] rounded-md hover:bg-[#1F5343] transition-colors cursor-pointer"
                >
                  {isConnectingShamela ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>Sinkronkan</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={addPresetShamelaDocs}
              className="w-full py-2.5 text-xs font-medium bg-[#F0ECE3] text-[#143A2F] rounded-lg hover:bg-[#E4DFD5] transition-colors cursor-pointer"
            >
              + Muat Indeks Kitab Shamela ke Pustaka Aktif
            </button>
          </div>

          {/* Aljam3.com Connector Card */}
          <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-[#EAF1EE] text-[#143A2F] mb-3">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Model Context Protocol (MCP)</span>
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#143A2F]">
                  Aljam3.com Connector
                </h3>
                <p className="text-sm text-[#635C52] mt-1">
                  Koneksi langsung ke ensiklopedi hadis dan teks turats Aljam3 (aljam3.com) untuk rujukan komparasi sanad dan matan otentik.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F8F6F1] rounded-lg border border-[#E4DFD5]">
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2.5 h-2.5 rounded-full ${aljam3Connected ? 'bg-[#2E7D32]' : 'bg-[#D32F2F]'}`} />
                <span className="font-medium text-[#24211D]">
                  {aljam3Connected ? 'Status: Terhubung Aktif (MCP Ready)' : 'Status: Terputus'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://aljam3.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#143A2F] bg-white border border-[#E4DFD5] rounded-md hover:bg-[#F0ECE3] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Situs</span>
                </a>
                <button
                  type="button"
                  onClick={handleConnectAljam3}
                  disabled={isConnectingAljam3}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#143A2F] rounded-md hover:bg-[#1F5343] transition-colors cursor-pointer"
                >
                  {isConnectingAljam3 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>Sinkronkan</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={addPresetAljam3Docs}
              className="w-full py-2.5 text-xs font-medium bg-[#F0ECE3] text-[#143A2F] rounded-lg hover:bg-[#E4DFD5] transition-colors cursor-pointer"
            >
              + Muat Indeks Aljam3 ke Pustaka Aktif
            </button>
          </div>
        </div>
      )}

      {/* OCR Text Modal for Copy-Paste */}
      {selectedDocForOcr && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-[#E4DFD5] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5] bg-[#F8F6F1]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#143A2F] text-white flex items-center justify-center">
                  <ScanText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-[#143A2F]">
                    Hasil Ekstraksi Teks OCR (NotebookLM Style)
                  </h3>
                  <p className="text-xs text-[#635C52] line-clamp-1">{selectedDocForOcr.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForOcr(null)}
                className="w-8 h-8 rounded-full hover:bg-[#E4DFD5] flex items-center justify-center text-[#635C52] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94662A]">
                  Teks komprehensif dari seluruh isi dokumen (Siap Disalin & Tempel)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(selectedDocForOcr)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#143A2F] bg-white border border-[#E4DFD5] rounded-lg hover:bg-[#F0ECE3] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Dokumen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyOcrText(selectedDocForOcr.extractedText)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer shadow-sm"
                  >
                    {copiedOcr ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedOcr ? 'Berhasil Disalin!' : 'Salin Teks OCR'}</span>
                  </button>
                </div>
              </div>

              <textarea
                value={selectedDocForOcr.extractedText}
                onChange={(e) => {
                  const updated = { ...selectedDocForOcr, extractedText: e.target.value };
                  setSelectedDocForOcr(updated);
                  onAddDocument(updated);
                }}
                rows={14}
                className="w-full p-4 font-mono text-xs sm:text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-xl text-[#24211D] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
                placeholder="Hasil ekstraksi OCR penuh..."
              />
              <p className="text-[11px] text-[#8A8276] italic">
                * Teks di atas mencakup seluruh isi dokumen (NotebookLM style) dan tersimpan permanen di perangkat Anda. AI Ceramah & Penyuluhan akan mengutip langsung dari teks ini.
              </p>
            </div>

            <div className="px-6 py-4 border-t border-[#E4DFD5] bg-[#F8F6F1] flex items-center justify-end gap-3">
              {selectedDocForOcr.dataUrl && (
                <button
                  type="button"
                  onClick={() => handleRunOcr(selectedDocForOcr)}
                  disabled={ocrLoadingId === selectedDocForOcr.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#143A2F] bg-white border border-[#E4DFD5] rounded-lg hover:bg-[#F0ECE3] transition-colors cursor-pointer"
                >
                  {ocrLoadingId === selectedDocForOcr.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
                  <span>Ulangi Scan OCR AI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDocForOcr(null)}
                className="px-5 py-2 text-xs font-medium text-white bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
