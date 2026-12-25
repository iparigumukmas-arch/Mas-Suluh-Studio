import { ArrowRight } from 'lucide-react';
import { CORE_PRINCIPLES, STUDIO_IMAGES, STUDIO_MODES } from '../data/modes';
import { StudioModeId } from '../types';

interface GuideViewProps {
  onSelectMode: (mode: StudioModeId) => void;
}

export function GuideView({ onSelectMode }: GuideViewProps) {
  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-16">
      {/* Editorial Intro Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs tracking-wide text-[#94662A] font-medium mb-3">
            Pedoman Studio · Mas Suluh KUA Gumukmas
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#143A2F] leading-[1.12] mb-5">
            Menyusun dakwah yang ramah, berdasar, dan menenangkan
          </h1>
          <p className="text-[16px] text-[#4E473E] leading-relaxed max-w-xl">
            Setiap mode produksi dalam ISDA' Prodio (Islamic Da’wah AI Production Studio) dirancang mengikuti etika penyampaian ilmu Islam—mengutamakan hikmah, kejelasan rujukan, serta bahasa yang mudah diterima oleh masyarakat luas.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="h-64 sm:h-72 lg:h-full rounded-xl overflow-hidden border border-[#E4DFD5] bg-[#EBE6DF]">
            <img
              src={STUDIO_IMAGES.scriptDesk}
              alt="Manuskrip klasik Arab terbuka di samping lentera kuningan hangat"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 6 Core Principles */}
      <div className="border-t border-[#E4DFD5] pt-12">
        <div className="mb-8">
          <h2 className="font-display text-3xl font-semibold text-[#143A2F]">
            Prinsip Utama Produksi
          </h2>
          <p className="text-sm text-[#635C52] mt-1.5">
            Aturan dasar yang senantiasa dijaga pada setiap naskah, tafsir, video, dan rancangan visual.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
          {CORE_PRINCIPLES.map((item) => (
            <div key={item.number} className="pt-5 border-t border-[#E4DFD5]">
              <p className="font-mono text-xs text-[#94662A] tabular-nums mb-2">{item.number}</p>
              <h3 className="text-base font-semibold text-[#24211D] mb-2">{item.title}</h3>
              <p className="text-sm text-[#635C52] leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 10 Modes Catalog */}
      <div className="border-t border-[#E4DFD5] pt-12">
        <div className="mb-8">
          <h2 className="font-display text-3xl font-semibold text-[#143A2F]">
            Daftar 10 Mode Perintah
          </h2>
          <p className="text-sm text-[#635C52] mt-1.5">
            Ketik perintah langsung di kolom studio (misalnya <span className="font-mono text-[#143A2F]">/ceramah</span> atau <span className="font-mono text-[#143A2F]">/kitab</span>) atau klik salah satu mode di bawah ini.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STUDIO_MODES.map((mode) => (
            <div
              key={mode.id}
              className="bg-white border border-[#E4DFD5] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-[#635C52] mb-2">
                  <span className="font-mono font-medium text-[#94662A]">{mode.command}</span>
                  <span>{mode.formatLabel}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#143A2F] mb-2">
                  {mode.title}
                </h3>
                <p className="text-sm text-[#575046] leading-relaxed mb-4">
                  {mode.description}
                </p>
                <p className="text-xs text-[#635C52] leading-relaxed">
                  Output: {mode.deliverables.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className="self-start inline-flex items-center gap-1.5 text-sm font-medium text-[#143A2F] hover:text-[#94662A] transition-colors cursor-pointer"
              >
                <span>Gunakan mode {mode.command}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
