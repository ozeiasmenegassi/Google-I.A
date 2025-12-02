import React, { useState } from 'react';
import { Layout, Image, Video, Menu, X } from 'lucide-react';
import TikTokCreator from './components/TikTokCreator';
import ImageStudio from './components/ImageStudio';
import VeoAnimator from './components/VeoAnimator';
import ApiKeyModal from './components/ApiKeyModal';
import { AppView } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.TIKTOK_CREATOR);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [keyReady, setKeyReady] = useState(false);

  const NavItem = ({ view, icon: Icon, label }: { view: AppView; icon: any; label: string }) => (
    <button
      onClick={() => {
        setCurrentView(view);
        setMobileMenuOpen(false);
      }}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full text-left ${
        currentView === view
          ? 'bg-purple-600/20 text-purple-300 font-semibold'
          : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
      }`}
    >
      <Icon size={20} />
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col md:flex-row">
      <ApiKeyModal onKeySelected={() => setKeyReady(true)} />

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur sticky top-0 z-40">
        <span className="font-bold text-xl tracking-tight text-white">DarkTok Studio</span>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2">
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside 
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-zinc-900 border-r border-zinc-800 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen flex flex-col ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-zinc-800 hidden md:block">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
            DarkTok
          </h1>
          <p className="text-xs text-zinc-500 uppercase tracking-widest mt-1">Creator Studio</p>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem view={AppView.TIKTOK_CREATOR} icon={Layout} label="Criador TikTok" />
          <NavItem view={AppView.VEO_ANIMATOR} icon={Video} label="Animar (Veo)" />
          <NavItem view={AppView.IMAGE_STUDIO} icon={Image} label="Estúdio Imagem" />
        </nav>

        <div className="p-6 border-t border-zinc-800">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${keyReady ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-xs text-zinc-500">
              {keyReady ? 'API Conectada' : 'Aguardando Chave'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative bg-[#09090b]">
        {keyReady ? (
          <>
            {currentView === AppView.TIKTOK_CREATOR && <TikTokCreator />}
            {currentView === AppView.IMAGE_STUDIO && <ImageStudio />}
            {currentView === AppView.VEO_ANIMATOR && <VeoAnimator />}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-8 text-center">
            <p className="mb-4">Aguardando seleção de chave de API segura...</p>
            <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
          </div>
        )}
      </main>
      
      {/* Overlay for mobile menu */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default App;