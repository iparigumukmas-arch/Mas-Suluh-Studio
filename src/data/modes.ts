import { PenyuluhProfile, StudioModeConfig, StudioModeId } from '../types';

export const STUDIO_IMAGES = {
  heroGeometry: '/src/assets/images/hero_islamic_geometry_1797863981924.jpg',
  scriptDesk: '/src/assets/images/studio_script_desk_1797863981399.jpg',
  courtyardArch: '/src/assets/images/kua_courtyard_arch_1797863981833.jpg',
} as const;

export const DEFAULT_PROFILE: PenyuluhProfile = {
  nama: 'Mas Suluh',
  nip: '',
  pangkat: 'Penyuluh Agama Islam',
  unitKerja: 'KUA Gumukmas',
  brandName: 'Mas Suluh',
  tagline: 'Melayani dengan Ramah, Membimbing dengan Hikmah',
  lokasi: 'Gumukmas, Jember',
};

export const MODE_GROUPS = [
  { id: 'dakwah_kajian', label: 'Dakwah & Kajian' },
  { id: 'video_visual', label: 'Video & Visual' },
  { id: 'distribusi_sistem', label: 'Publikasi, Sistem & Penyuluhan' },
] as const;

export const STUDIO_MODES: StudioModeConfig[] = [
  {
    id: 'tafsir',
    command: '/tafsir',
    title: 'Tafsir Ayat Al-Qur’an',
    shortTitle: 'Tafsir',
    group: 'dakwah_kajian',
    description:
      'Kaji ayat pilihan dengan cermat: teks Arab, terjemah, Asbabun Nuzul (bila ada dan shahih), pandangan para ulama tafsir, pelajaran kehidupan, serta langkah implementasi.',
    formatLabel: 'Rujukan ayat & ulama',
    deliverables: [
      'Ayat Arab',
      'Terjemah Indonesia',
      'Asbabun Nuzul',
      'Tafsir ulama',
      'Pelajaran hikmah',
      'Implementasi harian',
    ],
    placeholder: 'Contoh: QS. Ar-Rum ayat 21 tentang sakinah, mawaddah, dan rahmah...',
    examples: [
      'QS. Ar-Rum: 21 tentang ketenangan rumah tangga',
      'QS. Al-Hujurat: 13 tentang saling mengenal dalam keberagaman',
      'QS. Ad-Duha: 1–11 tentang harapan di masa sulit',
    ],
    fields: [
      {
        key: 'pendekatan',
        label: 'Fokus Kajian',
        type: 'select',
        defaultValue: 'Implementatif Masyarakat',
        options: [
          { value: 'Implementatif Masyarakat', label: 'Implementatif Masyarakat' },
          { value: 'Tahlili Ringkas', label: 'Tahlili Ringkas' },
          { value: 'Tematik Keluarga', label: 'Tematik Keluarga' },
        ],
      },
    ],
  },
  {
    id: 'hadits',
    command: '/hadits',
    title: 'Studio Hadits',
    shortTitle: 'Hadits',
    group: 'dakwah_kajian',
    description:
      'Kaji hadis pilihan secara teliti dan tepercaya: teks lengkap berharakat, terjemah, takhrij hadis (mukharrij & derajat), asbabul wurud, syarah/penjelasan ulama, pelajaran & hikmah, serta implementasi harian.',
    formatLabel: 'RTL Arab · Takhrij & Syarah',
    deliverables: [
      'Teks lengkap berharakat',
      'Terjemah',
      'Takhrij Hadits',
      'Asbabul Wurud',
      'Syarah/Penjelasan Ulama',
      'Pelajaran & Hikmah',
      'Implementasi Harian',
    ],
    placeholder: 'Contoh: Hadis tentang niat (Innamal a’malu bin-niyyat) atau hadis senyum adalah sedekah...',
    examples: [
      'Hadis Innama al-a’malu bin-niyyat (HR. Bukhari & Muslim)',
      'Hadis tentang sebaik-baik manusia adalah yang paling bermanfaat',
      'Hadis tentang adab bertetangga dan memuliakan tamu',
    ],
    fields: [
      {
        key: 'pendekatan',
        label: 'Fokus Kajian',
        type: 'select',
        defaultValue: 'Implementatif Masyarakat',
        options: [
          { value: 'Implementatif Masyarakat', label: 'Implementatif Masyarakat' },
          { value: 'Takhrij & Syarah Ringkas', label: 'Takhrij & Syarah Ringkas' },
          { value: 'Tematik Akhlak & Keluarga', label: 'Tematik Akhlak & Keluarga' },
        ],
      },
    ],
  },
  {
    id: 'kitab',
    command: '/kitab',
    title: 'Analisis Kitab Turats',
    shortTitle: 'Kitab',
    group: 'dakwah_kajian',
    description:
      'Bedah teks Arab klasik lengkap dengan harakat, terjemah perkata, terjemah makna, i’rab penting, kajian nahwu sharaf, syarah ulama, hikmah praktis, dan referensi kitab.',
    formatLabel: 'RTL Arab · Nahwu & Sharaf',
    deliverables: [
      'Teks Arab',
      'Harakat lengkap',
      'Terjemah perkata',
      'Terjemah makna',
      'I’rab penting',
      'Nahwu & Sharaf',
      'Syarah ulama',
      'Hikmah',
      'Referensi kitab',
    ],
    placeholder: 'Tempel teks Arab atau sebutkan maqolah/matan yang ingin dikaji...',
    examples: [
      'العلم نور ونور الله لا يهدى لعاصي',
      'Analisis awal bab niat dalam kitab Arbain Nawawi',
      'من جد وجد ومن زرع حصد',
    ],
    fields: [
      {
        key: 'kedalaman',
        label: 'Tingkat Analisis',
        type: 'select',
        defaultValue: 'Menengah (Santri & Umum)',
        options: [
          { value: 'Dasar (Masyarakat Umum)', label: 'Dasar (Masyarakat Umum)' },
          { value: 'Menengah (Santri & Umum)', label: 'Menengah (Santri & Umum)' },
          { value: 'Mendalam (Takhassus)', label: 'Mendalam (Takhassus)' },
        ],
      },
    ],
  },
  {
    id: 'ceramah',
    command: '/ceramah',
    title: 'Naskah Ceramah',
    shortTitle: 'Ceramah',
    group: 'dakwah_kajian',
    description:
      'Susun naskah bimbingan dan penyuluhan pas 2 halaman F4 (~4.500 karakter) lengkap dengan kop hijau, judul rata tengah, identitas titik dua lurus (dengan Tanggal Bimluh), salam Arab pembuka & penutup, doa Arab tanpa terjemahan, rujukan tepercaya (Kemenag, NU Online, Fatwa MUI, aljam3, Shamela, Turath), serta gambar tanda tangan penyuluh.',
    formatLabel: '2 hal. F4 (~4.500 karakter) · Kop hijau',
    deliverables: [
      'Kop hijau NASKAH BIMBINGAN DAN PENYULUHAN',
      'Judul rata tengah & identitas titik dua lurus',
      'TANGGAL BIMLUH otomatis sesuai isian',
      'Salam pembuka & penutup Arab',
      'Doa penutup Arab tanpa terjemahan',
      'Rujukan tepercaya & blok tanda tangan otomatis',
    ],
    placeholder: 'Contoh: Khutbah atau kultum tentang merawat keharmonisan rumah tangga dan saling menghargai...',
    examples: [
      'Merawat kerukunan keluarga melalui komunikasi lembut',
      'Menyambut bulan penuh berkah dengan amal sederhana',
      'Berbakti kepada orang tua di masa lanjut usia',
    ],
    fields: [
      {
        key: 'tanggal',
        label: 'Tanggal Bimluh',
        type: 'date',
        defaultValue: new Date().toISOString().slice(0, 10),
      },
      {
        key: 'pokbin',
        label: 'Pokbin / Sasaran',
        type: 'text',
        defaultValue: 'Majelis Taklim Umum',
        placeholder: 'Contoh: Majelis Taklim Ibu-ibu Desa Gumukmas',
      },
      {
        key: 'durasi',
        label: 'Target Panjang (tidak dicetak)',
        type: 'text',
        defaultValue: '15 menit',
        placeholder: 'Misal: 7 menit, 15 menit, 30 menit',
        options: [
          { value: '7 menit', label: '7 menit' },
          { value: '15 menit', label: '15 menit' },
          { value: '30 menit', label: '30 menit' },
        ],
      },
    ],
  },
  {
    id: 'motion',
    command: '/motion',
    title: 'Video Dakwah AI',
    shortTitle: 'Motion',
    group: 'video_visual',
    description:
      'Susun produksi video dokumenter Islami vertikal 9:16 lengkap dengan naskah voice over, storyboard 8–12 scene, prompt gambar, prompt Google Veo, subtitle, musik, dan caption.',
    formatLabel: 'Vertikal 9:16 · 30–90 detik',
    deliverables: [
      'Judul video & konsep',
      'Hook 5 detik pertama',
      'Narasi voice over',
      'Storyboard praktis 4–6 scene',
      'Prompt gambar AI & caption',
    ],
    placeholder: 'Contoh: Hikmah bersyukur di tengah kesibukan pagi hari untuk pekerja muda dan keluarga...',
    examples: [
      'Hikmah memaafkan sebelum tidur agar hati tenang',
      'Keutamaan menjaga lisan di era media sosial',
      'Makna sabar dalam membangun keluarga sakinah',
    ],
    fields: [
      {
        key: 'durasi',
        label: 'Durasi',
        type: 'select',
        defaultValue: '60 detik',
        options: [
          { value: '30 detik', label: '30 detik' },
          { value: '60 detik', label: '60 detik' },
          { value: '90 detik', label: '90 detik' },
        ],
      },
      {
        key: 'gaya',
        label: 'Gaya Visual',
        type: 'select',
        defaultValue: 'Islamic Documentary Premium',
        options: [
          { value: 'Islamic Documentary Premium', label: 'Islamic Documentary Premium' },
          { value: 'Elegant Motion Graphic', label: 'Elegant Motion Graphic' },
          { value: 'Cinematic Warm Light', label: 'Cinematic Warm Light' },
        ],
      },
    ],
  },
  {
    id: 'flyer',
    command: '/flyer',
    title: 'Desain Flyer Instansi',
    shortTitle: 'Flyer',
    group: 'video_visual',
    description:
      'Rancang konsep flyer profesional bergaya instansi KUA, IPARI, dan Kemenag lengkap dengan headline, isi ringkas, layout, palet warna, tipografi, prompt gambar AI, dan caption.',
    formatLabel: 'KUA · IPARI · Kemenag',
    deliverables: [
      'Headline & teks utama',
      'Layout & palet warna',
      'Prompt gambar AI',
      'Caption publikasi & panduan buat',
    ],
    placeholder: 'Contoh: Flyer jadwal bimbingan perkawinan calon pengantin di KUA Gumukmas bulan depan...',
    examples: [
      'Pengumuman Bimbingan Perkawinan Calon Pengantin KUA Gumukmas',
      'Ajakan Kajian Rutin Majelis Taklim bersama IPARI',
      'Ucapan Hari Besar Islam resmi KUA Gumukmas',
    ],
    fields: [
      {
        key: 'instansi',
        label: 'Identitas Instansi',
        type: 'select',
        defaultValue: 'KUA Gumukmas',
        options: [
          { value: 'KUA Gumukmas', label: 'KUA Gumukmas' },
          { value: 'IPARI', label: 'IPARI' },
          { value: 'Kementerian Agama', label: 'Kementerian Agama' },
        ],
      },
      {
        key: 'rasio',
        label: 'Ukuran Media',
        type: 'select',
        defaultValue: '4:5 Feed Instagram',
        options: [
          { value: '4:5 Feed Instagram', label: '4:5 Feed Instagram' },
          { value: '9:16 Story / Status WA', label: '9:16 Story / Status WA' },
          { value: '16:9 Banner / Layar', label: '16:9 Banner / Layar' },
        ],
      },
    ],
  },
  {
    id: 'infografis',
    command: '/infografis',
    title: 'Struktur Infografis',
    shortTitle: 'Infografis',
    group: 'video_visual',
    description:
      'Ubah materi keagamaan atau layanan KUA menjadi konsep infografis yang mudah dipahami masyarakat: judul, hirarki informasi, saran ikon, warna, tata letak, dan prompt AI.',
    formatLabel: 'Edukasi visual ringkas',
    deliverables: [
      'Judul utama',
      'Poin informasi utama (3–5 poin)',
      'Panduan warna & ikon',
      'Prompt gambar AI / ilustrasi',
      'Ringkasan cara buat',
    ],
    placeholder: 'Contoh: Alur layanan pencatatan nikah di KUA Gumukmas dalam 5 langkah sederhana...',
    examples: [
      '5 langkah alur pendaftaran nikah di KUA Gumukmas',
      'Adab bermedia sosial yang menenangkan hati',
      'Cara menghitung zakat fitrah dan penyalurannya',
    ],
    fields: [
      {
        key: 'format',
        label: 'Format Infografis',
        type: 'select',
        defaultValue: 'Poster Vertikal (1 Halaman)',
        options: [
          { value: 'Poster Vertikal (1 Halaman)', label: 'Poster Vertikal (1 Halaman)' },
          { value: 'Carousel 5–7 Slide', label: 'Carousel 5–7 Slide' },
          { value: 'Leaflet Cetak Lipat', label: 'Leaflet Cetak Lipat' },
        ],
      },
    ],
  },
  {
    id: 'reels',
    command: '/reels',
    title: 'Konten Pendek Reels',
    shortTitle: 'Reels',
    group: 'video_visual',
    description:
      'Rancang skrip video pendek 9:16 siap rekam untuk Instagram Reels, TikTok, dan YouTube Shorts dengan hook kuat, naskah per detik, arahan visual, subtitle, caption, dan hashtag.',
    formatLabel: 'Vertikal 9:16 · Cepat & hangat',
    deliverables: [
      'Hook kuat (0–3 detik)',
      'Naskah inti (script per bagian)',
      'Arahan visual sederhana',
      'Caption & hashtag siap salin',
    ],
    placeholder: 'Contoh: Pesan singkat 30 detik tentang pentingnya sarapan bersama dan doa pagi di keluarga...',
    examples: [
      'Tiga kalimat lembut yang menghangatkan rumah tangga',
      'Tips menenangkan pikiran dalam 1 menit saat lelah',
      'Kenapa akad nikah bukan sekadar tanda tangan?',
    ],
    fields: [
      {
        key: 'durasi',
        label: 'Durasi',
        type: 'select',
        defaultValue: '30 detik',
        options: [
          { value: '15 detik', label: '15 detik' },
          { value: '30 detik', label: '30 detik' },
          { value: '60 detik', label: '60 detik' },
        ],
      },
      {
        key: 'audiens',
        label: 'Target Audiens',
        type: 'text',
        defaultValue: 'Keluarga Muda & Umum',
        placeholder: 'Contoh: Generasi muda, calon pengantin',
      },
    ],
  },
  {
    id: 'publikasi',
    command: '/publikasi',
    title: 'Paket Publikasi Sosial',
    shortTitle: 'Publikasi',
    group: 'distribusi_sistem',
    description:
      'Ubah satu topik atau naskah menjadi paket publikasi lintas platform untuk YouTube, Facebook, Instagram, dan TikTok yang selaras dengan gaya bahasa ramah KUA Gumukmas.',
    formatLabel: 'YouTube · FB · IG · TikTok',
    deliverables: [
      'YouTube: Judul, deskripsi & keyword',
      'Facebook: Caption edukatif',
      'Instagram: Caption visual',
      'TikTok: Caption & hashtag',
      'Step-by-step publikasi hingga tayang',
    ],
    placeholder: 'Tempel ringkasan materi atau topik yang siap dipublikasikan ke semua kanal...',
    examples: [
      'Dokumentasi kegiatan Bimbingan Perkawinan angkatan terbaru',
      'Video pendek tentang hikmah bersedekah sembunyi-sembunyi',
      'Info layanan konsultasi keluarga ramah KUA Gumukmas',
    ],
    fields: [
      {
        key: 'nada',
        label: 'Nada Bahasa',
        type: 'select',
        defaultValue: 'Hangat & Profesional',
        options: [
          { value: 'Hangat & Profesional', label: 'Hangat & Profesional' },
          { value: 'Resmi Instansi', label: 'Resmi Instansi' },
          { value: 'Santai & Dekat', label: 'Santai & Dekat' },
        ],
      },
    ],
  },
  {
    id: 'siber',
    command: '/siber',
    title: 'Pengembang SI-Ber IPARI',
    shortTitle: 'SI-Ber',
    group: 'distribusi_sistem',
    description:
      'Rancang fitur, alur aplikasi, UI/UX, skema database, integrasi Google Sheet, Google Apps Script siap pakai, prompt builder, dan skenario pengujian untuk ekosistem SI-Ber IPARI.',
    formatLabel: 'Apps Script & Google Sheet',
    deliverables: [
      'Analisis fitur',
      'Flow aplikasi',
      'Konsep UI/UX',
      'Struktur database',
      'Integrasi Google Sheet',
      'Kode Google Apps Script',
      'Prompt Gemini Builder',
      'Checklist testing',
      'Step-by-step pembuatan hingga siap publish',
    ],
    placeholder: 'Contoh: Modul pelaporan kegiatan penyuluhan bulanan terhubung otomatis ke Google Sheet...',
    examples: [
      'Form laporan kegiatan penyuluhan dengan rekap otomatis Google Sheet',
      'Dashboard arsip surat tugas dan dokumentasi pokbin',
      'Sistem absensi digital majelis taklim berbasis QR',
    ],
    fields: [
      {
        key: 'stack',
        label: 'Fokus Output Teknis',
        type: 'select',
        defaultValue: 'Google Apps Script + Sheet',
        options: [
          { value: 'Google Apps Script + Sheet', label: 'Google Apps Script + Sheet' },
          { value: 'Arsitektur Produk & UI/UX', label: 'Arsitektur Produk & UI/UX' },
          { value: 'Spesifikasi Database Lengkap', label: 'Spesifikasi Database Lengkap' },
        ],
      },
    ],
  },
  {
    id: 'penyuluh',
    command: '/penyuluh',
    title: 'Penyuluhan & Dokumen',
    shortTitle: 'Penyuluh',
    group: 'distribusi_sistem',
    description:
      'Susun Materi Penyuluhan, Proposal Kegiatan, Laporan Kegiatan, Berita Acara Kegiatan, maupun dokumen Bimbingan & Konsultasi (hukum agama, rumah tangga, sosial keagamaan) yang ringkas dengan tinjauan agama & negara serta blok tanda tangan penyuluh.',
    formatLabel: 'Materi · Proposal · Laporan · BA · Konsultasi',
    deliverables: [
      'Materi Penyuluhan lengkap',
      'Proposal Kegiatan siap ajukan',
      'Laporan Kegiatan resmi',
      'Berita Acara Kegiatan resmi',
      'Bimbingan & Konsultasi (ringkas + aspek agama & negara)',
      'Kop & gambar tanda tangan penyuluh otomatis',
    ],
    placeholder: 'Tambahkan detail khusus, pertanyaan warga, kronologi singkat, tema pokok bahasan, atau hasil kegiatan...',
    examples: [
      'Penguatan ketahanan keluarga bagi pasangan muda',
      'Konsultasi warga terkait rujuk setelah talak dan pencatatan di KUA',
      'Konsultasi dinamika rumah tangga dan komunikasi suami istri',
    ],
    fields: [
      {
        key: 'jenisDokumen',
        label: 'Jenis Dokumen',
        type: 'select',
        defaultValue: 'materi',
        options: [
          { value: 'materi', label: 'Materi Penyuluhan' },
          { value: 'bimbingan_konsultasi', label: 'Bimbingan & Konsultasi' },
          { value: 'proposal', label: 'Proposal Kegiatan' },
          { value: 'laporan', label: 'Laporan Kegiatan' },
          { value: 'berita_acara', label: 'Berita Acara Kegiatan' },
        ],
      },
      {
        key: 'namaKegiatan',
        label: 'Nama Kegiatan',
        type: 'text',
        defaultValue: '',
        placeholder: 'Contoh: Bimbingan Perkawinan Calon Pengantin',
      },
      {
        key: 'tanggal',
        label: 'Tanggal Kegiatan',
        type: 'date',
        defaultValue: new Date().toISOString().slice(0, 10),
      },
      {
        key: 'waktu',
        label: 'Waktu Pelaksanaan',
        type: 'text',
        defaultValue: '',
        placeholder: 'Contoh: 08.30 – 11.00 WIB',
      },
      {
        key: 'tempat',
        label: 'Tempat',
        type: 'text',
        defaultValue: '',
        placeholder: 'Contoh: Aula KUA Gumukmas',
      },
      {
        key: 'narasumber',
        label: 'Narasumber',
        type: 'text',
        defaultValue: '',
        placeholder: 'Contoh: H. Ahmad Suluh, S.Ag.',
      },
      {
        key: 'sasaran',
        label: 'Peserta / Sasaran',
        type: 'text',
        defaultValue: 'Masyarakat Umum',
        placeholder: 'Contoh: 30 Peserta Majelis Taklim',
      },
      {
        key: 'durasi',
        label: 'Alokasi Waktu',
        type: 'select',
        defaultValue: '60 menit',
        options: [
          { value: '45 menit', label: '45 menit' },
          { value: '60 menit', label: '60 menit' },
          { value: '90 menit', label: '90 menit' },
          { value: '120 menit', label: '120 menit' },
          { value: '1 Hari Penuh', label: '1 Hari Penuh' },
        ],
      },
    ],
  },
];

export const MODE_MAP: Record<StudioModeId, StudioModeConfig> = STUDIO_MODES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StudioModeId, StudioModeConfig>
);

export const CORE_PRINCIPLES = [
  {
    number: '01',
    title: 'Bahasa Indonesia yang Santun',
    text: 'Menyapa pembaca dan pendengar dengan pilihan kata ramah, jernih, dan mudah dicerna masyarakat umum.',
  },
  {
    number: '02',
    title: 'Tanpa Nada Menggurui',
    text: 'Mengajak dalam kebaikan dengan empati, kehangatan, dan keterbukaan seperti sahabat yang menemani.',
  },
  {
    number: '03',
    title: 'Hikmah & Kasih Sayang',
    text: 'Menonjolkan pesan rahmatan lil ‘alamin dan keteduhan dalam setiap naskah, visual, maupun caption.',
  },
  {
    number: '04',
    title: 'Kejelasan Sumber Dalil',
    text: 'Mencantumkan sumber rujukan secara terbuka serta membedakan ayat Al-Qur’an, hadis, dan pendapat ulama.',
  },
  {
    number: '05',
    title: 'Jujur Terhadap Ketidakpastian',
    text: 'Menyatakan “belum pasti” secara tegas bila suatu informasi, riwayat, atau penisbatan belum terverifikasi.',
  },
  {
    number: '06',
    title: 'Tanpa Klaim Tanpa Dasar',
    text: 'Menjaga kehati-hatian ilmiah dengan tidak menyusun hukum atau klaim agama tanpa sandaran yang jelas.',
  },
];

export function detectModeFromCommand(text: string): { mode: StudioModeId | null; strippedText: string } {
  const match = text.match(/^\s*\/(motion|ceramah|kitab|hadits|flyer|infografis|penyuluh|reels|siber|tafsir|publikasi)(?:\s+([\s\S]*))?$/i);
  if (!match) {
    return { mode: null, strippedText: text };
  }
  const modeId = match[1].toLowerCase() as StudioModeId;
  return { mode: modeId, strippedText: (match[2] ?? '').trim() };
}

export function getPenyuluhHeaderTitle(jenisDokumen?: string): string {
  switch (jenisDokumen) {
    case 'bimbingan_konsultasi':
      return 'BIMBINGAN & KONSULTASI';
    case 'proposal':
      return 'PROPOSAL KEGIATAN';
    case 'laporan':
      return 'LAPORAN KEGIATAN';
    case 'berita_acara':
      return 'BERITA ACARA KEGIATAN';
    default:
      return 'NASKAH BIMBINGAN DAN PENYULUHAN';
  }
}
