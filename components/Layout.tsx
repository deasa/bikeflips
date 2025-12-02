import React from 'react';
import { Home, PlusCircle, History } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'home' | 'new' | 'history';
  onNavigate: (tab: 'home' | 'new' | 'history') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, onNavigate }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-primary text-white p-4 shadow-md sticky top-0 z-50">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <span className="text-accent text-2xl">🚲</span> BikeFlip AI
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full p-4 pb-20">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-2 shadow-lg z-50">
        <div className="max-w-3xl mx-auto flex justify-around">
          <button
            onClick={() => onNavigate('home')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              activeTab === 'home' ? 'text-accent' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Home size={24} />
            <span className="text-xs mt-1 font-medium">Dashboard</span>
          </button>
          
          <button
            onClick={() => onNavigate('new')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              activeTab === 'new' ? 'text-accent' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <PlusCircle size={24} />
            <span className="text-xs mt-1 font-medium">New Analysis</span>
          </button>

          <button
            onClick={() => onNavigate('history')}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
              activeTab === 'history' ? 'text-accent' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <History size={24} />
            <span className="text-xs mt-1 font-medium">History</span>
          </button>
        </div>
      </nav>
    </div>
  );
};