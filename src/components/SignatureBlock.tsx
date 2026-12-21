import { PenyuluhProfile } from '../types';
import { formatTanggalIndo } from '../utils/storage';

interface SignatureBlockProps {
  profile: PenyuluhProfile;
  tanggal?: string;
}

export function SignatureBlock({ profile, tanggal }: SignatureBlockProps) {
  const lokasi = (profile.lokasi || 'Gumukmas, Jember').trim();
  const formattedDate = formatTanggalIndo(tanggal);
  const nama = (profile.nama || 'Mas Suluh').trim();
  const nip = (profile.nip || '').trim();
  const unitKerja = (profile.unitKerja || 'KUA Gumukmas').trim();
  const pangkat = (profile.pangkat || 'Penyuluh Agama Islam').trim();

  return (
    <div
      data-signature-block="true"
      className="mt-10 pt-4 flex justify-end break-inside-avoid"
      style={{ pageBreakInside: 'avoid' }}
    >
      <div className="w-64 sm:w-72 text-left text-[14.5px] leading-snug text-[#24211D]">
        <p className="text-[#4E473E]">
          {lokasi}, {formattedDate}
        </p>
        <p className="mt-0.5 text-[#24211D]">{pangkat}</p>
        <p className="text-[#4E473E]">{unitKerja}</p>

        <div className="h-20 my-2 flex items-end justify-start">
          {profile.signatureDataUrl ? (
            <img
              src={profile.signatureDataUrl}
              alt={`Tanda tangan ${nama}`}
              className="max-h-20 max-w-[220px] w-auto object-contain object-left-bottom mix-blend-multiply"
            />
          ) : (
            <div className="h-16" aria-hidden="true" />
          )}
        </div>

        <p className="font-semibold text-[#143A2F] underline underline-offset-4 decoration-[#143A2F]/50">
          {nama}
        </p>
        {nip && nip !== '-' && (
          <p className="text-xs text-[#635C52] font-mono tabular-nums mt-1">
            NIP. {nip}
          </p>
        )}
      </div>
    </div>
  );
}
