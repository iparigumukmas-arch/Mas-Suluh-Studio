import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppView } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewProduction: () => void;
  profilePhotoUrl?: string;
  profileName?: string;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'arsip', label: 'Arsip' },
  { id: 'pustaka', label: 'Pustaka' },
  { id: 'panduan', label: 'Panduan' },
  { id: 'profil', label: 'Profil' },
];

export function TopBar({
  activeView,
  onNavigate,
  onNewProduction,
  profilePhotoUrl,
  profileName,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-30 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#E4DFD5]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('studio')}
          className="font-display text-2xl font-semibold tracking-tight text-[#143A2F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143A2F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F1] rounded-sm"
        >
          ISDA' Prodio
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-8 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143A2F] rounded-sm ${
                  isActive ? 'text-[#143A2F]' : 'text-[#635C52] hover:text-[#143A2F]'
                }`}
              >
                {item.id === 'profil' && profilePhotoUrl && (
                  <img
                    src={profilePhotoUrl}
                    alt={profileName || 'Foto profil'}
                    className="w-5 h-5 rounded-full object-cover border border-[#E4DFD5]"
                  />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#143A2F]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install button & primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden lg:block">
            <PWAInstallButton />
          </div>
          <button
            type="button"
            onClick={() => {
              onNewProduction();
              setMobileOpen(false);
            }}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#F8F6F1] bg-[#143A2F] rounded-lg hover:bg-[#1F5343] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#143A2F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F1]"
          >
            Produksi Baru
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E4DFD5] text-[#24211D] hover:bg-[#F0ECE3] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4DFD5] bg-[#F8F6F1] px-5 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#143A2F] text-[#F8F6F1]'
                    : 'text-[#24211D] hover:bg-[#F0ECE3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onNewProduction();
              setMobileOpen(false);
            }}
            className="w-full mt-2 px-4 py-2.5 text-sm font-medium text-[#143A2F] border border-[#143A2F] rounded-lg hover:bg-[#143A2F] hover:text-[#F8F6F1] transition-colors cursor-pointer"
          >
            Produksi Baru
          </button>
          <div className="pt-1">
            <PWAInstallButton fullWidth />
          </div>
        </div>
      )}
    </header>
  );
}
