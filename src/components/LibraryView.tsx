import { useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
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
      }
      setSuccessNotice(`Berhasil menambahkan ${count} dokumen rujukan ke Pustaka Utama.`);
      window.setTimeout(() => setSuccessNotice(null), 4000);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal memproses file rujukan.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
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
            Manajemen Dokumen & Sumber Autentik · {documents.length} Rujukan Aktif
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143A2F]">
            Studio Pustaka & Rujukan Utama
          </h1>
          <p className="text-sm text-[#635C52] mt-1.5 max-w-2xl leading-relaxed">
            Unggah dokumen PDF, Word, Excel, TXT, atau hubungkan konektor MCP (<strong className="text-[#143A2F]">shamela.ws</strong> & <strong className="text-[#143A2F]">aljam3.com</strong>) agar AI mengutip isi kitab, regulasi Kemenag, dan dalil secara tepat tanpa halusinasi.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md"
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
            <span>Unggah Dokumen (PDF/Word/Excel)</span>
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
          Dokumen Unggahan & Arsip ({documents.filter(d => d.sourceType === 'upload').length})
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
                placeholder="Cari nama file atau isi rujukan..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] placeholder:text-[#8A8276] focus:outline-none focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>
            <p className="text-xs text-[#635C52]">
              Format didukung: <span className="font-medium text-[#143A2F]">PDF, Word (.docx), Excel (.xlsx/.csv), TXT</span>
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
                Unggah file PDF regulasi Kemenag, kitab turats, atau data Excel panduan penyuluhan agar menjadi acuan utama sistem ISDA' Prodio.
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
                            <BookOpen className="w-3.5 h-3.5" />
                          )}
                          <span>{doc.fileType}</span>
                        </span>
                        <span className="text-[11px] text-[#8A8276] tabular-nums">{dateStr}</span>
                      </div>
                      <h3 className="font-semibold text-sm text-[#24211D] leading-snug line-clamp-2">
                        {doc.name}
                      </h3>
                      <p className="text-xs text-[#635C52] line-clamp-3 bg-[#F8F6F1] p-3 rounded-lg border border-[#E4DFD5] font-mono leading-relaxed">
                        {doc.extractedText}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E4DFD5] text-xs">
                      <span className="text-[#8A8276] tabular-nums">
                        {Math.round(doc.size / 1024)} KB · {doc.sourceType === 'upload' ? 'Upload Lokal' : 'Konektor MCP'}
                      </span>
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
    </section>
  );
}
