import { PenyuluhProfile } from '../types';
import { formatTanggalIndo } from '../utils/storage';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SignatureBlock } from './SignatureBlock';

interface CeramahDocumentProps {
  content: string;
  profile: PenyuluhProfile;
  options?: Record<string, string>;
  showSignature?: boolean;
}

function splitTitleAndBody(raw: string): { title: string; body: string } {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let startIdx = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('#')) {
      title = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
      startIdx = i + 1;
      break;
    }
    // If first non-empty line is bolded standalone title
    if (/^\*\*[^*]+\*\*$/.test(trimmed) && trimmed.length < 130) {
      title = trimmed.replace(/^\*\*|\*\*$/g, '').trim();
      startIdx = i + 1;
      break;
    }
    break;
  }

  // Skip any accidental blank lines, identity echo lines, or leading horizontal rule right under the title
  while (startIdx < lines.length) {
    const t = lines[startIdx].trim();
    if (!t || t === '---' || /^[-*_]{3,}$/.test(t)) {
      startIdx++;
      continue;
    }
    if (/^(nama|nip|jabatan|pangkat|kua|unit kerja|pokbin|sasaran|penyuluh|durasi|tanggal(\s+bimluh)?)\s*[:·]/i.test(t)) {
      startIdx++;
      continue;
    }
    break;
  }

  const body = lines.slice(startIdx).join('\n').trim();
  return { title, body: body || (title ? '' : raw) };
}

export function CeramahDocument({
  content,
  profile,
  options = {},
  showSignature = true,
}: CeramahDocumentProps) {
  const { title, body } = splitTitleAndBody(content);

  const identityRows = [
    { label: 'NAMA', value: (profile.nama || 'Mas Suluh').trim() },
    { label: 'NIP', value: (profile.nip || '-').trim() || '-' },
    { label: 'JABATAN', value: (profile.pangkat || 'Penyuluh Agama Islam').trim() },
    { label: 'KUA', value: (profile.unitKerja || 'KUA Gumukmas').trim() },
    {
      label: 'POKBIN/SASARAN',
      value: (options.pokbin || 'Majelis Taklim Umum').trim(),
    },
    {
      label: 'TANGGAL BIMLUH',
      value: formatTanggalIndo(options.tanggal),
    },
  ];

  return (
    <div data-ceramah-document="true" className="ceramah-doc text-[#1F1C18]">
      {/* Kop hijau sederhana sesuai format resmi */}
      <div
        data-ceramah-kop="true"
        className="bg-[#143A2F] text-[#FFFFFF] text-center py-2.5 px-4 mb-5 break-inside-avoid"
        style={{
          backgroundColor: '#143A2F',
          color: '#FFFFFF',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        <p className="text-[13.5px] sm:text-[15px] font-bold tracking-[0.06em] uppercase leading-snug">
          NASKAH BIMBINGAN DAN PENYULUHAN
        </p>
      </div>

      {/* Judul / Tema rata tengah */}
      {title && (
        <h1 className="text-center font-display text-[22px] sm:text-[26px] font-bold text-[#143A2F] leading-tight mb-5 px-2 break-after-avoid">
          {title}
        </h1>
      )}

      {/* Identitas rata kiri dengan titik dua lurus sempurna */}
      <table
        data-ceramah-identity="true"
        className="w-full text-[13.5px] leading-[1.6] mb-5 border-collapse break-inside-avoid"
      >
        <tbody>
          {identityRows.map((row) => (
            <tr key={row.label} className="align-top">
              <td className="w-[148px] sm:w-[162px] py-0.5 pr-1 font-medium text-[#1F1C18] whitespace-nowrap">
                {row.label}
              </td>
              <td className="w-[14px] py-0.5 text-center font-medium text-[#1F1C18]">
                :
              </td>
              <td className="py-0.5 pl-1 text-[#1F1C18]">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <hr className="border-t border-[#143A2F]/35 mb-5" />

      {/* Isi naskah ceramah mengalir alami */}
      {body && (
        <div className="ceramah-body">
          <MarkdownRenderer content={body} />
        </div>
      )}

      {/* Blok tanda tangan resmi + gambar TTD penyuluh */}
      {showSignature && (
        <SignatureBlock profile={profile} tanggal={options.tanggal} />
      )}
    </div>
  );
}
