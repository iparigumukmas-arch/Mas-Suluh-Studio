import { useRef, useState } from 'react';
import { Camera, Check, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DEFAULT_PROFILE, STUDIO_IMAGES } from '../data/modes';
import { PenyuluhProfile } from '../types';
import { resizeProfilePhoto, resizeSignatureImage } from '../utils/storage';

interface ProfileViewProps {
  profile: PenyuluhProfile;
  onSaveProfile: (next: PenyuluhProfile) => void;
}

export function ProfileView({ profile, onSaveProfile }: ProfileViewProps) {
  const [form, setForm] = useState<PenyuluhProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await resizeProfilePhoto(file);
      const updated = { ...form, photoDataUrl: dataUrl };
      setForm(updated);
      onSaveProfile(updated);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memuat foto profil.');
    }
  };

  const handleRemovePhoto = () => {
    const updated = { ...form, photoDataUrl: '' };
    setForm(updated);
    onSaveProfile(updated);
  };

  const handleSignatureChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSignatureError(null);
    try {
      const dataUrl = await resizeSignatureImage(file);
      const updated = { ...form, signatureDataUrl: dataUrl };
      setForm(updated);
      onSaveProfile(updated);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } catch (err) {
      setSignatureError(err instanceof Error ? err.message : 'Gagal memuat gambar tanda tangan.');
    }
  };

  const handleRemoveSignature = () => {
    const updated = { ...form, signatureDataUrl: '' };
    setForm(updated);
    onSaveProfile(updated);
  };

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
      photoDataUrl: form.photoDataUrl || '',
      signatureDataUrl: form.signatureDataUrl || '',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleReset = () => {
    const reset = { ...DEFAULT_PROFILE, photoDataUrl: '', signatureDataUrl: '' };
    setForm(reset);
    onSaveProfile(reset);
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
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex items-end gap-5 text-[#F8F6F1]">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              aria-label="Ubah foto profil"
              className="group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-[#F8F6F1]/90 bg-[#143A2F] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2C899]"
            >
              {form.photoDataUrl ? (
                <img
                  src={form.photoDataUrl}
                  alt={`Foto profil ${form.nama || 'Penyuluh'}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="w-full h-full flex items-center justify-center font-display text-2xl sm:text-3xl font-semibold text-[#E2C899]">
                  {(form.nama || form.brandName || 'MS').trim().charAt(0).toUpperCase()}
                </span>
              )}
              <span className="absolute inset-0 bg-[#10261F]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5 text-[#F8F6F1]" />
              </span>
            </button>
            <div className="min-w-0">
              <p className="text-xs tracking-wide text-[#E2C899] mb-1">
                Identitas Penyuluh & Instansi
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold truncate">
                {form.brandName || 'Mas Suluh'} — {form.unitKerja || 'KUA Gumukmas'}
              </h1>
              <p className="text-sm text-[#E8E2D6] mt-1">
                “{form.tagline || DEFAULT_PROFILE.tagline}”
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {/* Profile Photo Upload Row */}
          <div className="pb-6 border-b border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden border border-[#E4DFD5] bg-[#F8F6F1] shrink-0 flex items-center justify-center">
                {form.photoDataUrl ? (
                  <img
                    src={form.photoDataUrl}
                    alt={`Pratinjau foto ${form.nama || 'Penyuluh'}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 text-[#8A8276]" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[#24211D]">Foto Profil Penyuluh</p>
                <p className="text-xs text-[#635C52]">
                  Otomatis dipotong persegi (JPG, PNG, atau WebP) dan tampil di bilah atas serta halaman profil.
                </p>
                {photoError && <p className="text-xs text-[#8B3A3A] pt-1">{photoError}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#F8F6F1] border border-[#E4DFD5] text-[#143A2F] rounded-lg hover:border-[#143A2F] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{form.photoDataUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
              </button>
              {form.photoDataUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  aria-label="Hapus foto profil"
                  className="inline-flex items-center justify-center w-9 h-9 border border-[#E4DFD5] bg-white text-[#8B3A3A] rounded-lg hover:bg-[#F8EDED] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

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

          {/* Signature Image Upload */}
          <div className="pt-4 border-t border-[#E4DFD5]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1 max-w-md">
                <p className="text-xs font-medium text-[#24211D]">
                  Gambar Tanda Tangan Penyuluh
                </p>
                <p className="text-xs text-[#635C52] leading-relaxed">
                  Unggah scan atau foto tanda tangan (PNG transparan disarankan). Gambar akan langsung disisipkan di blok tanda tangan pada naskah <span className="font-mono text-[#143A2F]">/ceramah</span> dan <span className="font-mono text-[#143A2F]">/penyuluh</span>, termasuk saat diunduh menjadi PDF atau dicetak.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleSignatureChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#F8F6F1] border border-[#E4DFD5] text-[#143A2F] rounded-lg hover:border-[#143A2F] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{form.signatureDataUrl ? 'Ganti Gambar' : 'Unggah Tanda Tangan'}</span>
                </button>
                {form.signatureDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveSignature}
                    aria-label="Hapus tanda tangan"
                    className="inline-flex items-center justify-center w-9 h-9 border border-[#E4DFD5] bg-white text-[#8B3A3A] rounded-lg hover:bg-[#F8EDED] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {signatureError && (
              <p className="text-xs text-[#8B3A3A] mt-2">{signatureError}</p>
            )}

            <div className="mt-4 bg-[#F8F6F1] border border-dashed border-[#D6CFC2] rounded-lg px-6 py-4 flex items-center justify-between gap-6">
              {form.signatureDataUrl ? (
                <div className="flex items-center gap-6">
                  <div className="bg-white border border-[#E4DFD5] rounded-md px-5 py-3 flex items-center justify-center min-w-[200px] h-24">
                    <img
                      src={form.signatureDataUrl}
                      alt={`Pratinjau tanda tangan ${form.nama || 'Penyuluh'}`}
                      className="max-h-16 max-w-[180px] object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="text-xs text-[#635C52] leading-relaxed">
                    <p className="font-medium text-[#143A2F]">Tanda tangan aktif</p>
                    <p>{form.nama || DEFAULT_PROFILE.nama}</p>
                    {form.nip && <p className="font-mono tabular-nums">NIP. {form.nip}</p>}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#8A8276]">
                  Belum ada gambar tanda tangan. Jika dikosongkan, naskah tetap menyediakan ruang kosong untuk tanda tangan basah.
                </p>
              )}
            </div>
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
