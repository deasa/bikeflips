import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { NewAnalysis } from './components/NewAnalysis';
import { BikeDetail } from './components/BikeDetail';
import { Bike } from './types';
import { getBikes, deleteBike } from './services/storageService';
import { Search, ArrowRight } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'new' | 'history' | 'detail'>('home');
  const [selectedBikeId, setSelectedBikeId] = useState<string | null>(null);
  const [bikes, setBikes] = useState<Bike[]>([]);

  // Reload bikes when view changes or generally
  const refreshBikes = () => {
    setBikes(getBikes());
  };

  useEffect(() => {
    refreshBikes();
  }, [view]);

  const handleBikeSelect = (id: string) => {
    setSelectedBikeId(id);
    setView('detail');
  };

  const handleBikeDelete = () => {
    if (selectedBikeId) {
      deleteBike(selectedBikeId);
      setSelectedBikeId(null);
      setView('home');
      refreshBikes();
    }
  };

  const selectedBike = bikes.find(b => b.id === selectedBikeId);

  // --- SUB-VIEWS ---

  const renderHome = () => {
    const recent = bikes.slice(0, 3);

    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-lg">
          <h2 className="text-2xl font-bold mb-2">Welcome Back</h2>
          <p className="text-slate-300 mb-4">Ready to find the next flip?</p>
          <button 
            onClick={() => setView('new')}
            className="bg-accent hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-md"
          >
            Start New Analysis
          </button>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-800 mb-3">Recent Activity</h3>
          <div className="space-y-3">
            {recent.length === 0 && <p className="text-slate-500 italic">No recent bikes found.</p>}
            {recent.map(bike => (
              <div 
                key={bike.id} 
                onClick={() => handleBikeSelect(bike.id)}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4 hover:border-accent cursor-pointer transition"
              >
                <div className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                   {bike.images[0] ? (
                      <img src={bike.images[0]} alt={bike.name} className="w-full h-full object-cover" />
                   ) : <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">N/A</div>}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-slate-800 truncate">{bike.name}</h4>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold text-accent">${bike.askingPrice}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                      bike.analysis?.verdict === 'GREAT_DEAL' ? 'bg-green-100 text-green-700' : 
                      bike.analysis?.verdict === 'AVOID' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {bike.analysis?.verdict?.replace('_', ' ') || 'Pending'}
                    </span>
                  </div>
                </div>
                <ArrowRight className="text-slate-300" size={20} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderHistory = () => {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Analysis History</h2>
        <div className="relative">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search bikes..." 
            className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <div className="space-y-3">
            {bikes.map(bike => (
              <div 
                key={bike.id} 
                onClick={() => handleBikeSelect(bike.id)}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4 hover:border-accent cursor-pointer transition"
              >
                 <div className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                   {bike.images[0] ? (
                      <img src={bike.images[0]} alt={bike.name} className="w-full h-full object-cover" />
                   ) : <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">N/A</div>}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-slate-800 truncate">{bike.name}</h4>
                  <div className="flex justify-between items-center mt-1">
                    <span className="font-bold text-slate-600 text-sm">${bike.askingPrice}</span>
                    <span className="text-xs text-slate-400">{new Date(bike.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    );
  };

  // --- MAIN RENDER ---

  if (view === 'detail' && selectedBike) {
    return (
      <Layout activeTab="home" onNavigate={(t) => setView(t === 'history' ? 'history' : t === 'new' ? 'new' : 'home')}>
        <BikeDetail 
          bike={selectedBike} 
          onBack={() => setView('home')} 
          onUpdate={refreshBikes}
          onDelete={handleBikeDelete}
        />
      </Layout>
    );
  }

  return (
    <Layout activeTab={view === 'detail' ? 'home' : view} onNavigate={setView}>
      {view === 'home' && renderHome()}
      {view === 'new' && (
        <NewAnalysis onComplete={(id) => { handleBikeSelect(id); }} />
      )}
      {view === 'history' && renderHistory()}
    </Layout>
  );
};

export default App;