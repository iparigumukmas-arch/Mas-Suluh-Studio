import { useState } from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
  fullWidth?: boolean;
}

export function PWAInstallButton({ className = '', fullWidth = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Already running as an installed app on Android, iOS, or Windows
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#143A2F] border border-[#D8D1C4] bg-white rounded-lg hover:border-[#143A2F] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143A2F] ${
          fullWidth ? 'w-full py-2.5 text-sm' : ''
        } ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Instal Aplikasi</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261F]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-[#F8F6F1] border border-[#E4DFD5] p-6 space-y-4 text-[#24211D] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="pwa-guide-title" className="font-display text-2xl font-semibold text-[#143A2F]">
                  Instal ISDA' Prodio
                </h2>
                <p className="text-xs text-[#635C52] mt-1">
                  Pasang di layar utama HP atau sebagai aplikasi desktop di Windows agar lebih cepat dibuka.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E4DFD5] text-[#635C52] hover:bg-[#F0ECE3] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="rounded-lg bg-white border border-[#E4DFD5] p-4 space-y-2 text-sm leading-relaxed">
                <p className="font-medium text-[#143A2F] flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  iPhone / iPad (Safari)
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#4E473E]">
                  <li>
                    Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                  </li>
                  <li>
                    Gulir lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </li>
                  <li>
                    Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-white border border-[#E4DFD5] p-4 space-y-2 text-sm leading-relaxed">
                  <p className="font-medium text-[#143A2F] flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    HP Android (Chrome / Edge)
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-xs text-[#4E473E]">
                    <li>
                      Ketuk ikon menu <strong>titik tiga (⋮)</strong> di pojok kanan atas browser.
                    </li>
                    <li>
                      Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.
                    </li>
                    <li>
                      Ketuk <strong>Instal</strong> untuk memasang ikon di layar utama HP.
                    </li>
                  </ol>
                </div>

                <div className="rounded-lg bg-white border border-[#E4DFD5] p-4 space-y-2 text-sm leading-relaxed">
                  <p className="font-medium text-[#143A2F] flex items-center gap-2">
                    <Monitor className="w-4 h-4" />
                    Komputer Windows (Chrome / Edge)
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-xs text-[#4E473E]">
                    <li>
                      Buka tautan aplikasi melalui <strong>Google Chrome</strong> atau <strong>Microsoft Edge</strong>.
                    </li>
                    <li>
                      Klik ikon <strong>Instal (komputer / tanda plus)</strong> di sisi kanan bilah alamat URL, atau buka menu <strong>⋮ → Simpan dan bagikan → Instal ISDA' Prodio</strong>.
                    </li>
                  </ol>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-medium bg-[#143A2F] text-[#F8F6F1] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
