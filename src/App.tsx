import { useEffect, useState } from 'react';
import { ArchiveView } from './components/ArchiveView';
import { GuideView } from './components/GuideView';
import { LibraryView } from './components/LibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { StudioWorkspace } from './components/StudioWorkspace';
import { TopBar } from './components/TopBar';
import { MODE_MAP } from './data/modes';
import {
  AppView,
  LibraryDocument,
  PenyuluhProfile,
  SavedProduction,
  StudioMessage,
  StudioModeId,
} from './types';
import {
  extractDocumentTitle,
  loadArchive,
  loadLibrary,
  loadProfile,
  saveArchive,
  saveLibrary,
  saveProfile,
} from './utils/storage';

function defaultOptionsForMode(mode: StudioModeId): Record<string, string> {
  const result: Record<string, string> = {};
  for (const field of MODE_MAP[mode].fields) {
    result[field.key] = field.defaultValue;
  }
  return result;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('studio');
  const [activeMode, setActiveMode] = useState<StudioModeId>('tafsir');
  const [profile, setProfile] = useState<PenyuluhProfile>(() => loadProfile());
  const [archive, setArchive] = useState<SavedProduction[]>(() => loadArchive());
  const [library, setLibrary] = useState<LibraryDocument[]>(() => loadLibrary());
  const [optionsByMode, setOptionsByMode] = useState<Record<StudioModeId, Record<string, string>>>(() => ({
    motion: defaultOptionsForMode('motion'),
    ceramah: defaultOptionsForMode('ceramah'),
    kitab: defaultOptionsForMode('kitab'),
    flyer: defaultOptionsForMode('flyer'),
    infografis: defaultOptionsForMode('infografis'),
    penyuluh: defaultOptionsForMode('penyuluh'),
    reels: defaultOptionsForMode('reels'),
    siber: defaultOptionsForMode('siber'),
    tafsir: defaultOptionsForMode('tafsir'),
    hadits: defaultOptionsForMode('hadits'),
    publikasi: defaultOptionsForMode('publikasi'),
  }));
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<StudioMessage[]>([]);
  const [lastSavedKey, setLastSavedKey] = useState<string>('');

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveArchive(archive);
  }, [archive]);

  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  const handleAddLibraryDoc = (doc: LibraryDocument) => {
    setLibrary((prev) => {
      const idx = prev.findIndex((d) => d.id === doc.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = doc;
        return copy;
      }
      return [doc, ...prev];
    });
  };

  const handleDeleteLibraryDoc = (id: string) => {
    setLibrary((prev) => prev.filter((d) => d.id !== id));
  };

  const currentAssistantContent =
    [...messages].reverse().find((m) => m.role === 'assistant')?.content ?? '';
  const currentKey = currentAssistantContent
    ? `${activeMode}:${currentAssistantContent.slice(0, 64)}:${currentAssistantContent.length}`
    : '';

  const handleSaveToArchive = (
    title: string,
    brief: string,
    content: string,
    mode: StudioModeId,
    options: Record<string, string>,
    thread: StudioMessage[]
  ) => {
    const newItem: SavedProduction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mode,
      title,
      brief,
      content,
      options: { ...options },
      createdAt: new Date().toISOString(),
      messages: thread.map((m) => ({ ...m })),
    };
    setArchive((prev) => [newItem, ...prev]);
    setLastSavedKey(`${mode}:${content.slice(0, 64)}:${content.length}`);
  };

  const handleDeleteArchive = (id: string) => {
    setArchive((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateArchiveItem = (id: string, nextContent: string) => {
    setArchive((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              content: nextContent,
              title: extractDocumentTitle(nextContent, item.title),
            }
          : item
      )
    );
  };

  const handleOpenInStudio = (item: SavedProduction) => {
    setActiveMode(item.mode);
    setOptionsByMode((prev) => ({
      ...prev,
      [item.mode]: { ...defaultOptionsForMode(item.mode), ...item.options },
    }));
    setPrompt(item.brief);
    setMessages(
      item.messages?.length
        ? item.messages
        : [
            { role: 'user', content: item.brief, timestamp: item.createdAt },
            { role: 'assistant', content: item.content, timestamp: item.createdAt },
          ]
    );
    setLastSavedKey(`${item.mode}:${item.content.slice(0, 64)}:${item.content.length}`);
    setActiveView('studio');
  };

  const handleNewProduction = () => {
    setMessages([]);
    setPrompt('');
    setLastSavedKey('');
    setActiveView('studio');
  };

  const handleModeChange = (nextMode: StudioModeId) => {
    setActiveMode(nextMode);
    if (messages.length > 0) {
      setMessages([]);
      setLastSavedKey('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#24211D]">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onNewProduction={handleNewProduction}
        profilePhotoUrl={profile.photoDataUrl}
        profileName={profile.nama}
      />

      <main className="flex-1">
        {activeView === 'studio' && (
          <StudioWorkspace
            activeMode={activeMode}
            onModeChange={handleModeChange}
            profile={profile}
            onProfileChange={setProfile}
            messages={messages}
            onMessagesChange={setMessages}
            options={optionsByMode[activeMode]}
            onOptionsChange={(next) =>
              setOptionsByMode((prev) => ({ ...prev, [activeMode]: next }))
            }
            prompt={prompt}
            onPromptChange={setPrompt}
            onSaveArchive={handleSaveToArchive}
            isArchivedCurrent={Boolean(currentKey && currentKey === lastSavedKey)}
            onResetSession={handleNewProduction}
            libraryDocs={library}
          />
        )}

        {activeView === 'arsip' && (
          <ArchiveView
            items={archive}
            profile={profile}
            onDelete={handleDeleteArchive}
            onUpdateItem={handleUpdateArchiveItem}
            onOpenInStudio={handleOpenInStudio}
            onStartNew={handleNewProduction}
          />
        )}

        {activeView === 'pustaka' && (
          <LibraryView
            documents={library}
            onAddDocument={handleAddLibraryDoc}
            onDeleteDocument={handleDeleteLibraryDoc}
          />
        )}

        {activeView === 'panduan' && (
          <GuideView
            onSelectMode={(mode) => {
              handleModeChange(mode);
              setActiveView('studio');
            }}
          />
        )}

        {activeView === 'profil' && (
          <ProfileView profile={profile} onSaveProfile={setProfile} />
        )}
      </main>

      <footer className="no-print border-t border-[#E4DFD5] bg-[#F8F6F1] mt-12">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#635C52]">
          <p>
            <span className="font-medium text-[#143A2F]">{profile.brandName}</span>
            <span aria-hidden="true"> · </span>
            <span>{profile.unitKerja}</span>
            <span aria-hidden="true"> · </span>
            <span>{profile.lokasi}</span>
          </p>
          <p className="italic">“{profile.tagline}”</p>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
