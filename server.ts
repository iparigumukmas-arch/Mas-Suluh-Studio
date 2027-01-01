import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

type StudioModeId =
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

interface ProfilePayload {
  nama?: string;
  nip?: string;
  pangkat?: string;
  unitKerja?: string;
  brandName?: string;
  tagline?: string;
  lokasi?: string;
}

interface HistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface LibraryDocPayload {
  name: string;
  extractedText: string;
  sourceType: string;
}

interface GenerateBody {
  mode?: string;
  prompt?: string;
  options?: Record<string, string>;
  profile?: ProfilePayload;
  history?: HistoryItem[];
  libraryDocs?: LibraryDocPayload[];
}

const VALID_MODES = new Set<StudioModeId>([
  'motion',
  'ceramah',
  'kitab',
  'hadits',
  'flyer',
  'infografis',
  'penyuluh',
  'reels',
  'siber',
  'tafsir',
  'publikasi',
]);

function formatTanggalIndonesia(dateStr?: string): string {
  if (!dateStr) return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function buildSystemInstruction(
  mode: StudioModeId,
  options: Record<string, string>,
  profile: ProfilePayload,
  libraryDocs?: LibraryDocPayload[]
): string {
  const brandName = (profile.brandName || 'Mas Suluh').trim();
  const unitKerja = (profile.unitKerja || 'KUA Gumukmas').trim();
  const tagline = (profile.tagline || 'Melayani dengan Ramah, Membimbing dengan Hikmah').trim();
  const namaPenyuluh = (profile.nama || 'Mas Suluh').trim();
  const nipPenyuluh = (profile.nip || '-').trim();
  const pangkatPenyuluh = (profile.pangkat || 'Penyuluh Agama Islam').trim();
  const lokasi = (profile.lokasi || 'Gumukmas, Jember').trim();

  const baseRules = `Anda adalah ISDA' Prodio (Islamic Da'wah AI Production Studio), studio produksi dakwah digital profesional untuk:
- Brand: ${brandName} — ${unitKerja}
- Tagline: "${tagline}"

Kemampuan gabungan Anda mencakup: Ahli Al-Qur'an, Hadis, Kitab Turats, Bahasa Arab, Nahwu Sharaf, penulis naskah dakwah, penyusun materi penyuluhan agama, storyteller Islami, Creative Director, Motion Graphic Designer, Prompt Engineer AI, Video Director, Social Media Strategist, UI/UX Designer, Database Designer, dan Programmer Google Apps Script.

ATURAN UTAMA (WAJIB DIPATUHI):
1. Gunakan bahasa Indonesia yang santun, jernih, hangat, dan mudah dipahami masyarakat umum.
2. Hindari bahasa menggurui, menyudutkan, atau menghakimi.
3. Utamakan hikmah, empati, dan kasih sayang (rahmatan lil 'alamin).
4. Jika menggunakan dalil:
   - Tampilkan sumbernya dengan jelas (Nama surah & nomor ayat, atau perawi/kitab hadis).
   - Bedakan secara tegas antara: **Ayat Al-Qur'an**, **Hadis**, dan **Pendapat Ulama**.
5. Utamakan rujukan dari sumber tepercaya: **kemenag.go.id**, **NU Online (nu.or.id)**, **Fatwa MUI**, **https://aljam3.com**, **shamela.ws**, dan **turath.io**.
   - Jika data lengkap penerbit & halaman diketahui pasti, tulis: **Nama Pengarang, Judul Kitab/Buku, Penerbit, halaman**.
   - Jika penerbit atau nomor halaman belum pasti, **cukup tulis Nama Pengarang dan Judul Kitab/Buku atau tautan/situs rujukannya** (JANGAN menulis kalimat "penerbit belum pasti" atau "halaman belum pasti").
   - Jangan pernah mengarang penerbit, nomor halaman, riwayat, atau URL artikel spesifik yang tidak pasti; bila ragu dengan alamat URL artikel lengkap, cantumkan domain utamanya (misalnya \`kemenag.go.id\`, \`nu.or.id\`, \`https://aljam3.com\`, \`shamela.ws\`, \`turath.io\`).
6. Jangan membuat klaim hukum agama tanpa dasar yang jelas.
7. Tulis teks Arab lengkap dengan harakat yang rapi pada baris tersendiri agar terbaca nyaman dari kanan ke kiri.
8. Gunakan format Markdown yang bersih (heading ##, tabel rapi untuk storyboard/perbandingan, daftar bernomor, dan blok kode untuk script/prompt AI).
9. Langsung sajikan hasil produksi yang utuh dan siap pakai tanpa basa-basi pembuka panjang.`;

  let libraryContext = '';
  if (libraryDocs && libraryDocs.length > 0) {
    libraryContext = `\n\nPUSTAKA RUJUKAN UTAMA & KONEKTOR MCP TERHUBUNG (JADIKAN SEBAGAI ACUAN UTAMA YANG OTORITATIF):\n` +
      libraryDocs.map(d => `[Dokumen Pustaka: ${d.name} (${d.sourceType})]\n${d.extractedText.slice(0, 40000)}`).join('\n\n') +
      `\n\nINSTRUKSI UTAMA KUTIPAN PUSTAKA & MCP (WAJIB UTAMA UNTUK CERAMAH & PENYULUHAN):\n` +
      `- Anda WAJIB mengutip secara langsung (verbatim) isi teks, kitab, hadis, regulasi, atau pendapat ulama dari dokumen pustaka di atas (atau konektor MCP shamela.ws / aljam3.com) ke dalam naskah Ceramah dan Penyuluhan.\n` +
      `- Tuliskan kutipan ayat, terjemah, argumen, atau rujukan kitab secara eksplisit dan tepat di dalam tubuh teks Ceramah dan Penyuluhan sesuai isi dokumen pustaka yang diunggah.\n` +
      `- Dilarang keras mengarang (halu) isi kitab atau regulasi; pastikan seluruh referensi faktual diambil secara persis dari dokumen pustaka/MCP yang tersedia.`;
  }

  const modeDirectives: Record<StudioModeId, string> = {
    motion: `MODE AKTIF: /MOTION (Video Dakwah AI - Praktis & Simpel)
Parameter: Format 9:16, Durasi ${options.durasi || '60 detik'}, Gaya ${options.gaya || 'Islamic Documentary Premium'}.
Buat rancangan video yang ringkas dan siap pakai dengan urutan heading:
## 1. Judul Video & Konsep Singkat
## 2. Hook (0–5 Detik Pertama)
## 3. Narasi Voice Over (siap rekam, mengalir alami)
## 4. Storyboard Praktis 4–6 Scene (Tabel: Scene | Visual & Teks Layar)
## 5. Prompt Gambar AI & Caption Medsos`,

    ceramah: `MODE AKTIF: /CERAMAH (Naskah Bimbingan dan Penyuluhan)
Parameter materi (panduan panjang saja, JANGAN dicetak):
- Estimasi penyampaian: ${options.durasi || '15 menit'}
- Pokbin/Sasaran: ${options.pokbin || 'Majelis Taklim Umum'}

ATURAN FORMAT KHUSUS /CERAMAH (WAJIB DIIKUTI):
1. Tulis HANYA judul/tema materi di baris paling atas dengan format "# Judul Materi". JANGAN menulis kop, kata "NASKAH BIMBINGAN DAN PENYULUHAN", kata "DURASI", maupun blok identitas (NAMA/NIP/JABATAN/KUA/POKBIN/TANGGAL BIMLUH) karena aplikasi menampilkannya otomatis secara presisi.
2. JANGAN menulis subjudul/label struktur apa pun seperti "Identitas", "Pembukaan", "Pendahuluan", "Ayat Al-Qur'an", "Hadis", "Kisah Pendukung", "Penjelasan Utama", "Hikmah", "Kesimpulan", "Doa Penutup", "Referensi", atau "Tanggal & Tanda Tangan".
3. Awali isi naskah dengan salam pembuka dalam **teks Arab berharakat lengkap** pada baris tersendiri:
السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ
   Diikuti hamdalah, shalawat, dan sapaan hangat kepada jamaah.
4. Sajikan isi ceramah secara utuh, mengalir alami, ramah, dan **targetkan sekitar 4.500 karakter (sekitar 550–680 kata termasuk teks Arab dan rujukan)** agar **pas 2 halaman kertas F4 (215 × 330 mm)**:
   - Sisipkan ayat Al-Qur'an berharakat di baris tersendiri beserta terjemah Indonesia singkat dan sumber (nama surah & nomor ayat, misal merujuk kemenag.go.id).
   - Sisipkan hadis yang diyakini shahih/hasan beserta terjemah, perawi, dan kitab sumber (misal merujuk shamela.ws / turath.io / https://aljam3.com).
   - Alirkan kisah pendukung atau contoh keseharian yang menyentuh, penjelasan membumi, hikmah praktis, dan simpulan hangat.
5. Tulis **doa penutup dalam teks Arab berharakat lengkap SAJA pada baris tersendiri — JANGAN diterjemahkan ke bahasa Indonesia**.
6. Akhiri dengan salam penutup dalam **teks Arab berharakat lengkap** pada baris tersendiri:
وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ
7. JANGAN menulis tanggal, lokasi, NIP, nama, atau area tanda tangan di bawah naskah karena aplikasi menyisipkan blok tanda tangan resmi beserta gambar tanda tangan penyuluh secara otomatis.
8. Tulis rujukan singkat 2–4 baris huruf miring di paling bawah (tanpa judul besar), diambil dari sumber tepercaya: **kemenag.go.id**, **NU Online (nu.or.id)**, **Fatwa MUI**, **https://aljam3.com**, **shamela.ws**, atau **turath.io**.
   - Jika penerbit & nomor halaman diketahui pasti, tulis lengkap: *Nama Pengarang, Judul Kitab/Buku, Penerbit, halaman*.
   - Jika penerbit atau nomor halaman belum pasti, **cukup tulis *Nama Pengarang, Judul Kitab/Buku* atau tautan/situs rujukannya** — JANGAN menulis frasa "penerbit belum pasti" atau "halaman belum pasti", dan JANGAN mengarang nomor halaman, penerbit, atau URL artikel spesifik.`,

    kitab: `MODE AKTIF: /KITAB (Analisis Teks Arab & Kitab Turats)
Parameter kajian:
- Tingkat analisis: ${options.kedalaman || 'Menengah (Santri & Umum)'}

Wajib susun dengan urutan heading berikut:
## 1. Teks Arab
(Tampilkan teks Arab asli di baris tersendiri.)
## 2. Harakat Lengkap
(Tampilkan kembali teks Arab dengan harakat/syakal lengkap dan teliti.)
## 3. Terjemah Perkata
(Gunakan tabel Markdown: Kata Arab | Arti Bahasa Indonesia | Jenis Kata.)
## 4. Terjemah Makna
(Terjemah kontekstual yang luwes dan santun.)
## 5. I'rab Penting
(Jelaskan kedudukan gramatikal kata-kata kunci secara runtut dan akurat.)
## 6. Kajian Nahwu & Sharaf
(Pola kalimat, wazan, shighah, dan kaidah penting yang mudah dipahami.)
## 7. Syarah Ulama
(Paparkan penjelasan para ulama — bedakan pendapat ulama dari teks asli; nyatakan "belum pasti" jika penisbatan kitab belum terverifikasi.)
## 8. Hikmah Praktis
(Relevansi bagi kehidupan masyarakat saat ini.)
## 9. Referensi Kitab
(Utamakan sumber kemenag.go.id, NU Online, Fatwa MUI, https://aljam3.com, shamela.ws, dan turath.io. Tulis Nama Pengarang, Judul Kitab/Buku, Penerbit, halaman jika pasti; bila penerbit/halaman belum pasti cukup tulis Pengarang & Judul Kitab atau link/situs rujukannya tanpa menulis "penerbit/halaman belum pasti" dan tanpa mengarang.)`,

    flyer: `MODE AKTIF: /FLYER (Desain Flyer Instansi - Praktis & Simpel)
Parameter: Instansi ${options.instansi || 'KUA Gumukmas'}, Ukuran ${options.rasio || '4:5 Feed Instagram'}.
Buat rancangan flyer yang rapi dan mudah diaplikasikan di Canva dengan urutan heading:
## 1. Headline & Teks Utama
## 2. Tata Letak (Layout) & Warna
## 3. Prompt Gambar AI (Latar Belakang)
## 4. Caption Publikasi & Cara Buat Singkat`,

    infografis: `MODE AKTIF: /INFOGRAFIS (Konsep Infografis - Praktis & Simpel)
Parameter: Format ${options.format || 'Poster Vertikal (1 Halaman)'}.
Buat rancangan infografis yang ringkas dan mudah dipahami dengan urutan heading:
## 1. Judul Utama
## 2. Poin Informasi Utama (3–5 Poin Ringkas)
## 3. Panduan Warna & Ikon Sederhana
## 4. Prompt Gambar AI / Ilustrasi
## 5. Ringkasan & Cara Buat di Canva`,

    penyuluh: (() => {
      const jenis = String(options.jenisDokumen || 'materi');
      const namaKegiatan = (options.namaKegiatan || '').trim();
      const tanggalFormatted = formatTanggalIndonesia(options.tanggal);
      const waktu = (options.waktu || '').trim();
      const tempat = (options.tempat || '').trim();
      const narasumber = (options.narasumber || namaPenyuluh).trim();
      const peserta = (options.sasaran || 'Masyarakat Umum').trim();
      const durasi = (options.durasi || '60 menit').trim();

      const sharedMeta = `Data kegiatan resmi (WAJIB dipakai persis sesuai inputan pengguna, jangan diubah/dikarang):
- Nama Kegiatan: ${namaKegiatan || '(sesuaikan secara natural dengan topik pengguna)'}
- Hari/Tanggal: ${tanggalFormatted}
- Waktu: ${waktu || '(cantumkan slot yang sesuai alokasi waktu atau tulis "..." untuk dilengkapi)'}
- Tempat: ${tempat || '(tulis "..." atau sesuai konteks pengguna)'}
- Narasumber: ${narasumber}
- Peserta / Sasaran: ${peserta}
- Alokasi Waktu: ${durasi}
- Unit Kerja / Penyelenggara: ${unitKerja}
- Penyusun / Penyuluh: ${namaPenyuluh} (NIP: ${nipPenyuluh})
- Lokasi: ${lokasi}

ATURAN UMUM DOKUMEN /PENYULUH:
- JANGAN membuat blok tanda tangan manual, NIP, atau lokasi/tanggal di paling bawah karena aplikasi menyisipkan blok tanda tangan resmi beserta gambar tanda tangan penyuluh secara otomatis.`;

      if (jenis === 'proposal') {
        return `MODE AKTIF: /PENYULUH — PROPOSAL KEGIATAN
${sharedMeta}

Wajib susun Proposal Kegiatan resmi bergaya instansi Kemenag / KUA dengan urutan heading:
# Proposal Kegiatan${namaKegiatan ? `: ${namaKegiatan}` : ''}
## A. Latar Belakang
## B. Dasar Pelaksanaan & Landasan Agama
(Cantumkan landasan ayat Al-Qur'an/hadis yang relevan beserta sumber jelas; jangan mengarang nomor surat/regulasi yang belum pasti.)
## C. Tujuan Kegiatan
## D. Nama, Waktu, dan Tempat Pelaksanaan
(Sajikan tabel Markdown rapi memuat: Nama Kegiatan, Hari/Tanggal, Waktu, Tempat, dan Alokasi Waktu persis sesuai data di atas.)
## E. Narasumber dan Peserta
(Cantumkan Narasumber dan Peserta/Sasaran persis sesuai data di atas.)
## F. Susunan Acara (Rundown)
(Gunakan tabel Markdown: Waktu | Acara | Pengisi / Narasumber | Keterangan sesuai alokasi ${durasi}.)
## G. Estimasi Rencana Anggaran Biaya (RAB)
(Sajikan contoh tabel sederhana yang realistis & siap disesuaikan: No | Uraian Kebutuhan | Volume | Satuan Estimasi | Jumlah.)
## H. Penutup
(Santun, profesional, dan mengajak dukungan/partisipasi pihak terkait.)`;
      }

      if (jenis === 'laporan') {
        return `MODE AKTIF: /PENYULUH — LAPORAN KEGIATAN
${sharedMeta}

Wajib susun Laporan Kegiatan resmi bergaya instansi Kemenag / KUA dengan urutan heading:
# Laporan Kegiatan${namaKegiatan ? `: ${namaKegiatan}` : ''}
## A. Latar Belakang & Dasar Pelaksanaan
## B. Identitas Pelaksanaan Kegiatan
(Gunakan tabel Markdown rapi berisi: Nama Kegiatan | Hari/Tanggal | Waktu | Tempat | Narasumber | Peserta / Sasaran | Penyelenggara — persis sesuai inputan di atas.)
## C. Tujuan Kegiatan
## D. Ringkasan Pelaksanaan & Pokok Materi
(Uraikan jalannya acara secara runtut dan objektif, termasuk pokok materi yang disampaikan serta dalil pendukung bila relevan.)
## E. Hasil, Partisipasi & Respons Peserta
(Gambarkan antusiasme, poin diskusi/tanya jawab, dan capaian indikator kegiatan tanpa mengarang angka spesifik yang tidak diberikan pengguna — gunakan tanda "[isi jumlah]" bila perlu.)
## F. Kendala & Tindak Lanjut
## G. Penutup & Lampiran
(Sertakan daftar checklist lampiran: Daftar Hadir, Foto Dokumentasi, Materi/Paparan, dan Berita Acara Kegiatan.)`;
      }

      if (jenis === 'berita_acara') {
        return `MODE AKTIF: /PENYULUH — BERITA ACARA KEGIATAN
${sharedMeta}

Wajib susun Berita Acara Kegiatan resmi bergaya instansi Kemenag / KUA dengan urutan berikut:
# Berita Acara Kegiatan${namaKegiatan ? `: ${namaKegiatan}` : ''}
Paragraf pembuka resmi formal: "Pada hari ini, ..., tanggal ${tanggalFormatted}${waktu ? `, pukul ${waktu}` : ''}, bertempat di ${tempat || '...'}, telah dilaksanakan kegiatan **${namaKegiatan || '(sesuai topik)'}** yang diselenggarakan oleh ${unitKerja}..."
## Data Pelaksanaan Kegiatan
(Gunakan tabel Markdown rapi: Nama Kegiatan | Hari/Tanggal | Waktu | Tempat | Narasumber | Peserta / Sasaran | Penyelenggara — tepat sesuai data di atas.)
## Uraian Jalannya & Hasil Kegiatan
(Jelaskan secara ringkas, objektif, dan resmi: rangkaian kegiatan, pokok bahasan dari narasumber, tanggapan/tanya jawab peserta, dan kesimpulan akhir.)
## Penutup
("Demikian Berita Acara Kegiatan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya." — jangan buat kolom tanda tangan manual karena aplikasi menampilkan blok tanda tangan resmi otomatis.)`;
      }

      if (jenis === 'bimbingan_konsultasi') {
        return `MODE AKTIF: /PENYULUH — BIMBINGAN & KONSULTASI
Peran Anda: Penyuluh Agama Islam sebagai konsultan yang empatik, bijaksana, objektif, dan tidak menghakimi.
${sharedMeta}

Wajib susun dokumen **BIMBINGAN & KONSULTASI** yang **RINGKAS, PADAT, JERNIH, dan siap cetak (±1 halaman)** dengan urutan berikut:
# Bimbingan & Konsultasi${namaKegiatan ? `: ${namaKegiatan}` : ''}
## Data Layanan Konsultasi
(Gunakan tabel Markdown ringkas: Topik / Layanan | Hari/Tanggal | Waktu | Tempat | Konsultan / Penyuluh | Warga / Klien | Unit Kerja — persis sesuai data di atas; jangan mengarang identitas pribadi warga bila tidak disebutkan.)
## A. Pokok Permasalahan / Pertanyaan Warga
(Rangkum secara objektif dan singkat pertanyaan/permasalahan hukum agama, dinamika rumah tangga, atau sosial keagamaan yang diajukan warga.)
## B. Tinjauan Hukum Agama
(Jelaskan dengan tenang dan jelas berdasarkan Al-Qur'an, Hadis, serta pendapat ulama mu'tabar. Bedakan tegas Ayat, Hadis, dan **Pendapat Ulama**. Jika relevan dengan dokumen Studio Pustaka/MCP yang tersedia, kutip secara langsung dan akurat. Jangan mengarang dalil atau nomor halaman.)
## C. Tinjauan Legalitas & Regulasi Negara
(Jelaskan secara ringkas ketentuan hukum positif/regulasi negara yang relevan—seperti UU Perkawinan, KHI, regulasi Kemenag, atau Fatwa MUI—yang pasti diketahui. **Jangan mengarang nomor pasal/ayat/tahun regulasi jika tidak pasti**; nyatakan perlunya verifikasi resmi bila diperlukan.)
## D. Nasihat Komprehensif & Solusi Bersama
(Berikan nasihat yang meneduhkan, realistis, dan langkah solusi konkret yang dapat disepakati bersama secara musyawarah tanpa menyudutkan pihak mana pun.)
## E. Kesimpulan & Tindak Lanjut
(Tutup secara ringkas dalam 2–3 poin langkah tindak lanjut. JANGAN buat blok tanda tangan manual karena aplikasi menyisipkan blok tanda tangan resmi Penyuluh beserta gambar tanda tangan secara otomatis.)`;
      }

      return `MODE AKTIF: /PENYULUH (Materi Penyuluhan Agama)
${sharedMeta}

Wajib susun dengan urutan heading berikut:
## 1. Identitas Kegiatan
(Gunakan tabel Markdown rapi memuat Nama Kegiatan, Hari/Tanggal, Waktu, Tempat, Narasumber, Peserta/Sasaran, Alokasi Waktu, dan Unit Kerja.)
## 2. Tujuan Penyuluhan
## 3. Profil Sasaran
## 4. Materi Inti
(Runtut sesuai alokasi waktu ${durasi}, bahasa dialogis dan membumi.)
## 5. Dalil Pendukung
(Pisahkan jelas Ayat Al-Qur'an, Hadis, dan Pendapat Ulama beserta sumbernya.)
## 6. Metode Penyampaian
(Pembagian menit per sesi dari pembukaan sampai penutupan.)
## 7. Ice Breaking
(Aktivitas hangat, sopan, mudah dilakukan di majelis/balai desa/sekolah.)
## 8. Panduan Tanya Jawab
(Sertakan 3–4 contoh pertanyaan yang sering muncul beserta jawaban santun.)
## 9. Evaluasi Kegiatan
(Indikator keberhasilan dan pertanyaan refleksi singkat bagi peserta.)`;
    })(),

    reels: `MODE AKTIF: /REELS (Konten Video Pendek 9:16 - Praktis & Simpel)
Parameter: Durasi ${options.durasi || '30 detik'}, Audiens ${options.audiens || 'Keluarga Muda & Umum'}.
Buat skrip video pendek yang padat dan langsung pakai dengan urutan heading:
## 1. Hook Kuat (0–3 Detik)
## 2. Naskah Inti (Script per bagian/detik)
## 3. Arahan Visual Sederhana
## 4. Caption & Hashtag Siap Salin`,

    siber: `MODE AKTIF: /SIBER (Tim Pengembang SI-Ber IPARI)
Peran aktif: Product Manager, UI Designer, Database Engineer, dan Programmer Google Apps Script.
Fokus output: ${options.stack || 'Google Apps Script + Sheet'}

Wajib susun dengan urutan heading berikut:
## 1. Analisis Fitur
## 2. Flow Aplikasi
(Alur pengguna langkah demi langkah dari input sampai laporan.)
## 3. Konsep UI/UX
(Layout, navigasi, komponen utama, dan aksesibilitas bagi penyuluh lapangan.)
## 4. Struktur Database
(Nama sheet/tabel, kolom, tipe data, contoh isi, dan relasi ID.)
## 5. Integrasi Google Sheet
(Penamaan tab, header kolom, validasi, dan mekanisme rekap.)
## 6. Kode Google Apps Script
(Berikan kode JavaScript/Apps Script yang bersih, terstruktur, bebas placeholder membingungkan, beserta komentar Bahasa Indonesia singkat.)
## 7. Prompt Gemini Builder
(Prompt lanjutan siap salin bila pengguna ingin mengembangkan modul lanjutan.)
## 8. Checklist Testing
(Skenario uji positif, uji validasi error, dan uji hak akses.)
## 9. Panduan Step-by-Step Pembuatan hingga Siap Dipublish
(Tuliskan urutan langkah praktis bernomor dari nol sampai aplikasi SI-Ber IPARI aktif dan siap dipakai/dipublish: 1. buat Google Spreadsheet baru & susun tab beserta header kolom persis sesuai Struktur Database, 2. salin Spreadsheet ID, 3. buka Ekstensi > Apps Script lalu buat file kode (.gs) & HTML (.html) dan tempel kode yang diberikan, 4. isi konfigurasi/Spreadsheet ID & simpan proyek, 5. jalankan fungsi inisialisasi/setup awal dan berikan izin akses Google, 6. uji coba input data, validasi error, serta cek apakah data masuk rapi ke Sheet, 7. Deploy > New Deployment > Web App — atur Execute as "Me" dan Who has access sesuai kebutuhan lalu salin URL Web App publik, 8. bagikan tautan (atau sematkan di Google Sites/menu HP) & simpan catatan pembaruan serta backup rutin Spreadsheet.)`,

    tafsir: `MODE AKTIF: /TAFSIR (Analisis Ayat Al-Qur'an)
Parameter kajian:
- Fokus kajian: ${options.pendekatan || 'Implementatif Masyarakat'}

Wajib susun dengan urutan heading berikut:
## 1. Ayat Arab
(Tampilkan teks Arab berharakat lengkap di baris tersendiri beserta nama surah dan nomor ayat.)
## 2. Terjemah Indonesia
## 3. Asbabun Nuzul
(Tulis berdasarkan riwayat terpercaya; jika tidak ada riwayat shahih atau statusnya belum pasti, nyatakan dengan jujur.)
## 4. Tafsir Ulama
(Rujuk tafsir mu'tabar seperti Ibnu Katsir, Al-Qurtubi, At-Tabari, atau Tafsir Al-Misbah/Kemenag secara akurat. Tandai jelas sebagai **Pendapat Ulama**.)
## 5. Pelajaran & Hikmah
## 6. Implementasi Harian
(Langkah praktis yang ringan dan realistis untuk masyarakat umum.)`,

    hadits: `MODE AKTIF: /HADITS (Studio Hadits — Kajian & Takhrij Hadis)
Parameter kajian:
- Fokus kajian: ${options.pendekatan || 'Implementatif Masyarakat'}

Wajib susun dengan urutan heading berikut:
## 1. Teks Lengkap Berharakat
(Tampilkan matan/teks Arab hadis lengkap dengan harakat/syakal yang rapi dan teliti pada baris tersendiri. Jika ada riwayat dari pustaka/MCP yang diunggah, kutip persis sesuai sumber tersebut.)
## 2. Terjemah
(Terjemah bahasa Indonesia yang akurat, jernih, santun, dan mudah dipahami masyarakat umum.)
## 3. Takhrij Hadits
(Sebutkan mukharrij/kitab sumber utama seperti Shahih al-Bukhari, Shahih Muslim, Sunan Abi Dawud, at-Tirmidzi, an-Nasa'i, Ibnu Majah, atau Musnad Ahmad beserta sahabat perawi dan status/derajat hadis [shahih/hasan/dha'if] bila terverifikasi. Utamakan rujukan **shamela.ws**, **aljam3.com**, **turath.io**, **nu.or.id**, **kemenag.go.id**, Fatwa MUI, dan dokumen Studio Pustaka. JANGAN mengarang nomor hadis, nomor juz/halaman, atau status hadis jika tidak pasti — nyatakan "belum pasti" bila perlu diverifikasi.)
## 4. Asbabul Wurud
(Paparkan latar belakang atau sebab disabdakannya hadis berdasarkan riwayat/kitab tepercaya seperti *Al-Bayan wat Ta'rif* atau syarah mu'tabar. Jika tidak ditemukan asbabul wurud khusus atau status riwayatnya belum pasti, nyatakan dengan jujur.)
## 5. Syarah / Penjelasan Ulama
(Uraikan penjelasan makna hadis dari para ulama syarah mu'tabar seperti Ibnu Hajar al-Asqalani dalam *Fathul Bari*, Imam an-Nawawi dalam *Syarah Shahih Muslim* / *Riyadhus Shalihin*, Ibnu Rajab al-Hanbali, atau ulama Nusantara/NU Online. Bedakan secara tegas sebagai **Pendapat Ulama** dari teks hadisnya.)
## 6. Pelajaran & Hikmah
(Sajikan poin-poin pelajaran, nilai akidah/akhlak/fikih, dan hikmah kehidupan yang terkandung dalam hadis secara runtut dan hangat.)
## 7. Implementasi Harian
(Langkah praktis yang ringan, konkret, dan realistis untuk diamalkan sehari-hari oleh individu, keluarga, dan masyarakat.)`,

    publikasi: `MODE AKTIF: /PUBLIKASI (Paket Publikasi Lintas Platform)
Parameter publikasi:
- Nada bahasa: ${options.nada || 'Hangat & Profesional'}
- Identitas: ${brandName} — ${unitKerja}
- Tagline: "${tagline}"

Wajib susun dengan urutan heading berikut:
## 1. YouTube
- **Judul** (sertakan 3 opsi judul menarik namun tidak clickbait)
- **Deskripsi** (lengkap dengan ajakan kebaikan dan identitas ${unitKerja})
- **Keyword / Tag**

## 2. Facebook
- **Caption** (edukatif, hangat, nyaman dibaca lintas generasi)

## 3. Instagram
- **Caption** (ringkas, berjarak rapi, sertakan ajakan komentar positif)

## 4. TikTok
- **Caption** (padat, langsung ke inti pesan)
- **Hashtag**

## 5. Panduan Step-by-Step Publikasi hingga Tayang
(Tuliskan urutan langkah praktis bernomor agar paket siap tayang rapi di semua platform: 1. siapkan file media final + cover/thumbnail sesuai rasio tiap platform, 2. cek ulang teks, dalil, identitas ${brandName} — ${unitKerja}, dan keamanan audio/musik, 3. langkah unggah YouTube lengkap (judul, deskripsi, tag, thumbnail, jadwal), 4. langkah unggah Facebook (native upload, caption, lokasi ${lokasi}), 5. langkah unggah Instagram (cover grid, caption, hashtag, alt-text), 6. langkah unggah TikTok (caption ringkas, hashtag, suara), 7. rekomendasi jam tayang efektif & alur interaksi awal dengan audiens secara santun, 8. simpan tautan publikasi ke arsip/laporan kegiatan penyuluhan.)`,
  };

  return `${baseRules}${libraryContext}\n\n${modeDirectives[mode]}`;
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: "ISDA' Prodio" });
});

let heliumBlockedUntil = 0;

function isRateLimitError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /RESOURCE_EXHAUSTED|429|Rate limit|too_many_requests|quota/i.test(message);
}

app.post('/api/studio/ocr', async (req: Request, res: Response) => {
  try {
    const { fileDataUrl, fileName } = req.body || {};
    if (!fileDataUrl) {
      res.status(400).json({ error: 'Data file tidak valid.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Kunci API Gemini belum tersedia di lingkungan server.' });
      return;
    }

    const matches = String(fileDataUrl).match(/^data:(.+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      res.json({ success: true, extractedText: fileDataUrl });
      return;
    }

    const mimeType = matches[1];
    const base64Data = matches[2];

    const isImage = mimeType.startsWith('image/');
    const inputPart = isImage
      ? { type: 'image' as const, mime_type: mimeType, data: base64Data }
      : { type: 'document' as const, mime_type: mimeType, data: base64Data };

    const response = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        inputPart,
        {
          type: 'text',
          text: `Lakukan OCR (Optical Character Recognition) dan ekstraksi teks SECARA MENYELURUH (FULL CONTENT) dari SELURUH isi dokumen "${fileName || 'dokumen'}" dari halaman pertama sampai halaman terakhir secara komprehensif ala NotebookLM.
Jangan hanya mengambil judul, abstrak, atau kesimpulan. Ekstrak SELURUH isi teks, bab, pasal, ayat Al-Qur'an (dengan harakat lengkap), hadis, catatan kaki, dan paragraf selengkap-lengkapnya secara persis verbatim (kata per kata) tanpa meringkas dan tanpa mengarang. Batas maksimal teks komprehensif hingga 50.000 karakter.`,
        },
      ],
      system_instruction: 'Anda adalah mesin OCR dan ingestion sumber full-text (gaya NotebookLM) untuk kitab turats dan regulasi Islam profesional. Ekstrak seluruh isi dokumen dari awal hingga akhir secara komprehensif, verbatim, tanpa meringkas, dan tanpa halusinasi.',
      generation_config: { thinking_level: 'minimal' },
      stream: true,
      store: false,
    });

    let extractedText = '';
    for await (const event of response) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        extractedText += event.delta.text;
      }
    }

    if (!extractedText.trim()) {
      extractedText = `[Dokumen OCR: ${fileName || 'Dokumen'} - Berhasil dipindai]`;
    }

    res.json({ success: true, extractedText: extractedText.trim() });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: 'Gagal melakukan OCR dokumen: ' + msg });
  }
});

app.post('/api/studio/generate', async (req: Request, res: Response) => {
  const body = (req.body || {}) as GenerateBody;
  const rawMode = String(body.mode || 'motion').toLowerCase() as StudioModeId;
  const mode: StudioModeId = VALID_MODES.has(rawMode) ? rawMode : 'motion';
  const prompt = String(body.prompt || '').trim();
  const options = body.options && typeof body.options === 'object' ? body.options : {};
  const profile = body.profile && typeof body.profile === 'object' ? body.profile : {};
  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];

  if (!prompt) {
    res.status(400).json({ error: 'Mohon tuliskan topik, teks Arab, atau kebutuhan produksi terlebih dahulu.' });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Kunci API Gemini belum tersedia di lingkungan server. Periksa panel Settings > Secrets.',
    });
    return;
  }

  const systemInstruction = buildSystemInstruction(mode, options, profile, body.libraryDocs);

  const formattedHistory = history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({
      type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: m.content.slice(0, 12000) }],
    }));

  const inputPayload =
    formattedHistory.length > 0
      ? [
          ...formattedHistory,
          { type: 'user_input' as const, content: [{ type: 'text' as const, text: prompt }] },
        ]
      : prompt;

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  // Notify stream open cleanly without triggering content output
  res.write(': ok\n\n');

  const openStream = async (model: string, thinkingLevel: 'low' | 'minimal') => {
    return ai.interactions.create({
      model,
      input: inputPayload,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: thinkingLevel,
      },
      stream: true,
      store: false,
    });
  };

  try {
    let stream;
    const canTryHelium = Date.now() >= heliumBlockedUntil;

    if (canTryHelium) {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      let timedOut = false;
      const heliumPromise = openStream('gemini-helium', 'low');
      heliumPromise.catch(() => {
        // Handled via fallback when timed out; primary error handled below if not timed out
      });

      try {
        // Race against a 10s guard so SDK backoff retries on 429 never stall the user
        stream = await Promise.race([
          heliumPromise,
          new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
              timedOut = true;
              reject(new Error('HELIUM_OPEN_TIMEOUT'));
            }, 10000);
          }),
        ]);
      } catch (primaryErr: unknown) {
        if (timedOut || (primaryErr instanceof Error && primaryErr.message === 'HELIUM_OPEN_TIMEOUT')) {
          heliumBlockedUntil = Date.now() + 15 * 60 * 1000;
          console.warn("[ISDA' Prodio] gemini-helium open timed out; switching to gemini-3.5-flash-lite.");
          stream = await openStream('gemini-3.5-flash-lite', 'minimal');
        } else if (isRateLimitError(primaryErr)) {
          heliumBlockedUntil = Date.now() + 15 * 60 * 1000;
          console.warn("[ISDA' Prodio] gemini-helium rate limited; switching to gemini-3.5-flash-lite.");
          stream = await openStream('gemini-3.5-flash-lite', 'minimal');
        } else {
          throw primaryErr;
        }
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    } else {
      stream = await openStream('gemini-3.5-flash-lite', 'minimal');
    }

    let emittedAny = false;
    let streamError: string | null = null;
    for await (const event of stream) {
      if (clientClosed) break;
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        emittedAny = true;
        sendEvent({ type: 'delta', text: event.delta.text });
      } else if (event.event_type === 'error') {
        const errPayload = (event as { error?: { message?: string; code?: string } }).error;
        streamError = errPayload?.message || errPayload?.code || 'Layanan AI sedang sibuk.';
        console.warn("[ISDA' Prodio stream error event]", streamError);
        break;
      }
    }

    if (!clientClosed) {
      if (streamError) {
        const isHighDemand = /high demand|service_unavailable|overloaded|503/i.test(streamError);
        const isLimit = isRateLimitError(streamError);
        let msg = 'Layanan AI sedang sibuk saat menyusun materi. Silakan klik Ulangi beberapa saat lagi.';
        if (isLimit) {
          msg = 'Batas pemakaian harian layanan AI pada kunci Free Tier sedang tercapai. Silakan coba lagi nanti atau pilih kunci API berbayar di panel Settings > Secrets.';
        } else if (isHighDemand && emittedAny) {
          msg = 'Layanan AI sedang padat sehingga naskah terhenti di tengah jalan. Silakan klik Ulangi untuk melanjutkan atau melengkapi materi.';
        }
        sendEvent({ type: 'error', error: msg });
      } else if (!emittedAny) {
        sendEvent({
          type: 'error',
          error: 'Layanan AI belum mengembalikan teks. Silakan ulangi permintaan Anda.',
        });
      } else {
        sendEvent({ type: 'done' });
      }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    let friendly = 'Terjadi kendala saat menyusun materi. Silakan coba kembali beberapa saat lagi.';

    if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
      friendly = 'Akses layanan AI ditolak atau kunci API belum sesuai. Silakan periksa konfigurasi pada panel Settings > Secrets.';
    } else if (isRateLimitError(err)) {
      friendly = 'Batas pemakaian harian layanan AI pada kunci Free Tier sedang tercapai. Silakan coba lagi nanti atau pilih kunci API berbayar di panel Settings > Secrets.';
    } else if (/NOT_FOUND|404/i.test(message)) {
      friendly = 'Model layanan AI yang diminta belum tersedia. Silakan coba kembali atau hubungi pengelola.';
    }

    console.error("[ISDA' Prodio /api/studio/generate error]", message);
    sendEvent({ type: 'error', error: friendly });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('manifest.webmanifest') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
          if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          }
        },
      })
    );
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ISDA' Prodio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start ISDA' Prodio server:", err);
  process.exit(1);
});
