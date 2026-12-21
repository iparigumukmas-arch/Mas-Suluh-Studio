import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { DEFAULT_PROFILE, STUDIO_IMAGES } from '../data/modes';
import { PenyuluhProfile } from '../types';

interface ProfileViewProps {
  profile: PenyuluhProfile;
  onSaveProfile: (next: PenyuluhProfile) => void;
}

export function ProfileView({ profile, onSaveProfile }: ProfileViewProps) {
  const [form, setForm] = useState<PenyuluhProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      nama: form.nama.trim() || DEFAULT_PROFILE.nama,
      nip: form.nip.trim(),
      pangkat: form.pangkat.trim() || DEFAULT_PROFILE.pangkat,
      unitKerja: form.unitKerja.trim() || DEFAULT_PROFILE.unitKerja,
      brandName: form.brandName.trim() || DEFAULT_PROFILE.brandName,
      tagline: form.tagline.trim() || DEFAULT_PROFILE.tagline,
      lokasi: form.lokasi.trim() || DEFAULT_PROFILE.lokasi,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleReset = () => {
    setForm({ ...DEFAULT_PROFILE });
    onSaveProfile({ ...DEFAULT_PROFILE });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <section className="max-w-[1100px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="rounded-xl overflow-hidden border border-[#E4DFD5] bg-white">
        <div className="relative h-52 sm:h-64 bg-[#143A2F]">
          <img
            src={STUDIO_IMAGES.courtyardArch}
            alt="Halaman arsitektur Islami modern Indonesia dengan kisi kayu jati dan cahaya pagi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10261F]/85 via-[#10261F]/35 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-[#F8F6F1]">
            <p className="text-xs tracking-wide text-[#E2C899] mb-1">
              Identitas Penyuluh & Instansi
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">
              {form.brandName || 'Mas Suluh'} — {form.unitKerja || 'KUA Gumukmas'}
            </h1>
            <p className="text-sm text-[#E8E2D6] mt-1">
              “{form.tagline || DEFAULT_PROFILE.tagline}”
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="profile-nama" className="block text-xs font-medium text-[#635C52] mb-2">
                Nama Lengkap Penyuluh
              </label>
              <input
                id="profile-nama"
                type="text"
                value={form.nama}
                onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Contoh: H. Ahmad Suluh, S.Ag."
                className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>

            <div>
              <label htmlFor="profile-nip" className="block text-xs font-medium text-[#635C52] mb-2">
                NIP (opsional untuk blok tanda tangan)
              </label>
              <input
                id="profile-nip"
                type="text"
                value={form.nip}
                onChange={(e) => setForm((p) => ({ ...p, nip: e.target.value }))}
                placeholder="19xxxxxxxx xxxxxx x xxx"
                className="w-full px-4 py-2.5 text-sm font-mono tabular-nums bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>

            <div>
              <label htmlFor="profile-pangkat" className="block text-xs font-medium text-[#635C52] mb-2">
                Pangkat / Golongan / Jabatan
              </label>
              <input
                id="profile-pangkat"
                type="text"
                value={form.pangkat}
                onChange={(e) => setForm((p) => ({ ...p, pangkat: e.target.value }))}
                placeholder="Penata / IIIc · Penyuluh Agama Islam"
                className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>

            <div>
              <label htmlFor="profile-unit" className="block text-xs font-medium text-[#635C52] mb-2">
                Unit Kerja
              </label>
              <input
                id="profile-unit"
                type="text"
                value={form.unitKerja}
                onChange={(e) => setForm((p) => ({ ...p, unitKerja: e.target.value }))}
                placeholder="KUA Gumukmas"
                className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>

            <div>
              <label htmlFor="profile-brand" className="block text-xs font-medium text-[#635C52] mb-2">
                Nama Brand Publikasi
              </label>
              <input
                id="profile-brand"
                type="text"
                value={form.brandName}
                onChange={(e) => setForm((p) => ({ ...p, brandName: e.target.value }))}
                placeholder="Mas Suluh"
                className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>

            <div>
              <label htmlFor="profile-lokasi" className="block text-xs font-medium text-[#635C52] mb-2">
                Lokasi / Kecamatan
              </label>
              <input
                id="profile-lokasi"
                type="text"
                value={form.lokasi}
                onChange={(e) => setForm((p) => ({ ...p, lokasi: e.target.value }))}
                placeholder="Gumukmas, Jember"
                className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-tagline" className="block text-xs font-medium text-[#635C52] mb-2">
              Tagline Dakwah & Layanan
            </label>
            <input
              id="profile-tagline"
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              placeholder="Melayani dengan Ramah, Membimbing dengan Hikmah"
              className="w-full px-4 py-2.5 text-sm bg-[#F8F6F1] border border-[#E4DFD5] rounded-lg text-[#24211D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#143A2F]/20 focus:border-[#143A2F]"
            />
          </div>

          <div className="pt-4 border-t border-[#E4DFD5] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#635C52]">
              Identitas ini disimpan di peramban Anda dan otomatis mengisi kop serta tanda tangan pada mode <span className="font-mono text-[#143A2F]">/ceramah</span> dan <span className="font-mono text-[#143A2F]">/penyuluh</span>.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#635C52] border border-[#E4DFD5] rounded-lg hover:bg-[#F0ECE3] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Atur Ulang</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#F8F6F1] bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors cursor-pointer"
              >
                {savedNotice ? <Check className="w-4 h-4" /> : null}
                <span>{savedNotice ? 'Tersimpan' : 'Simpan Profil'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
