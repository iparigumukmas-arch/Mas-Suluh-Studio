import { AlertTriangle } from 'lucide-react';

interface AiHelperWarningProps {
  compact?: boolean;
}

export function AiHelperWarning({ compact = false }: AiHelperWarningProps) {
  return (
    <div
      role="alert"
      className={`no-print flex items-start sm:items-center gap-3 rounded-lg bg-[#DC2626] border-2 border-[#991B1B] text-white shadow-sm ${
        compact ? 'px-4 py-2.5' : 'px-4 sm:px-5 py-3.5'
      }`}
    >
      <div className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FEF08A] text-[#991B1B] flex items-center justify-center mt-0.5 sm:mt-0">
        <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
      </div>
      <div className="min-w-0 leading-snug">
        <p className={`${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'} font-extrabold tracking-wide`}>
          PERINGATAN: <span className="text-[#FEF08A]">AI hanya PEMBANTU, bukan PENENTU.</span>
        </p>
        {!compact && (
          <p className="text-xs text-[#FEE2E2] mt-0.5 leading-relaxed">
            Selalu periksa dan verifikasi kembali ayat, hadis, harakat, takhrij, regulasi, serta simpulan hukum kepada kitab mu’tabar dan ulama/ahli yang berwenang.
          </p>
        )}
      </div>
    </div>
  );
}
