import React, { useState, useEffect, useRef } from 'react';
import { Bike, ChatMessage, Comparable } from '../types';
import { saveBike } from '../services/storageService';
import { sendChatMessage, performDeepResearch } from '../services/geminiService';
import { ArrowLeft, Send, Trash2, AlertTriangle, TrendingUp, Wallet, MessageSquare, Globe, ExternalLink, PenTool, StickyNote, Search, Loader2 } from 'lucide-react';

interface BikeDetailProps {
  bike: Bike;
  onBack: () => void;
  onUpdate: (bike: Bike) => void;
  onDelete: () => void;
}

export const BikeDetail: React.FC<BikeDetailProps> = ({ bike, onBack, onUpdate, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'analysis' | 'calculator' | 'chat'>('analysis');
  const [inputMessage, setInputMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Calculator State
  const [offerPrice, setOfferPrice] = useState<number>(bike.askingPrice);
  const [repairCost, setRepairCost] = useState<number>(bike.analysis?.repairCostEstimateHigh || 0);
  const [salePrice, setSalePrice] = useState<number>(bike.analysis?.estimatedValueLow || 0);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [bike.chatHistory, activeTab]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text: inputMessage,
      timestamp: Date.now()
    };

    let updatedBike = {
      ...bike,
      chatHistory: [...bike.chatHistory, userMsg]
    };
    onUpdate(updatedBike);
    setInputMessage('');
    setIsChatting(true);

    // Call API
    const { text, analysisUpdate } = await sendChatMessage(updatedBike, updatedBike.chatHistory, inputMessage);

    const modelMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'model',
      text: text || (analysisUpdate ? "I've updated the analysis based on this new info." : "I couldn't generate a text response."),
      timestamp: Date.now()
    };

    updatedBike = {
      ...updatedBike,
      chatHistory: [...updatedBike.chatHistory, modelMsg]
    };

    // If AI provided an update to the analysis, apply it
    if (analysisUpdate) {
        updatedBike.analysis = {
            ...updatedBike.analysis!,
            ...analysisUpdate
        };
        
        // Auto-update calculator inputs to reflect the new reality
        setRepairCost(analysisUpdate.repairCostEstimateHigh);
        setSalePrice(analysisUpdate.estimatedValueLow);
    }

    saveBike(updatedBike);
    onUpdate(updatedBike);
    setIsChatting(false);
  };

  const handleDeepResearch = async () => {
    setIsResearching(true);
    try {
        const comparables = await performDeepResearch(bike.name);
        
        const updatedBike = {
            ...bike,
            analysis: {
                ...bike.analysis!,
                comparables: comparables
            }
        };
        
        saveBike(updatedBike);
        onUpdate(updatedBike);
    } catch (e) {
        console.error("Deep research failed", e);
    } finally {
        setIsResearching(false);
    }
  };

  const formatMessageText = (text: string) => {
    // Regex for markdown links: [text](url)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }
      
      parts.push(
        <a 
          key={match.index} 
          href={match[2]} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline break-all"
        >
          {match[1]}
        </a>
      );
      
      lastIndex = linkRegex.lastIndex;
    }
    
    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  const projectedProfit = salePrice - offerPrice - repairCost;
  const roi = offerPrice > 0 ? (projectedProfit / (offerPrice + repairCost)) * 100 : 0;

  const renderAnalysis = () => (
    <div className="space-y-6 animate-fadeIn">
      {/* Verdict & Strategy Card */}
      <div className={`p-4 rounded-xl border-l-4 shadow-sm ${
        bike.analysis?.verdict === 'GREAT_DEAL' ? 'bg-green-50 border-green-500' :
        bike.analysis?.verdict === 'GOOD_DEAL' ? 'bg-blue-50 border-blue-500' :
        bike.analysis?.verdict === 'RISKY' ? 'bg-orange-50 border-orange-500' :
        bike.analysis?.verdict === 'AVOID' ? 'bg-red-50 border-red-500' :
        'bg-slate-50 border-slate-400'
      }`}>
        <div className="flex justify-between items-start mb-2">
            <h3 className="font-bold text-lg text-slate-800 uppercase tracking-wide">
                {bike.analysis?.verdict.replace('_', ' ')}
            </h3>
            {bike.analysis?.flipStrategy && (
                <span className="bg-white px-2 py-1 rounded text-xs font-bold border border-slate-200 shadow-sm text-slate-600">
                    Strategy: {bike.analysis.flipStrategy.replace('_', ' ')}
                </span>
            )}
        </div>
        <p className="text-slate-700">{bike.analysis?.summary}</p>
      </div>

      {/* User Notes (If present) */}
      {bike.userNotes && (
        <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200 shadow-sm">
             <div className="text-yellow-700 text-xs font-semibold uppercase mb-1 flex items-center gap-1">
                <StickyNote size={12} /> Your Notes
             </div>
             <p className="text-slate-700 text-sm italic">"{bike.userNotes}"</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase mb-1">Est. Value</div>
          <div className="text-xl font-bold text-slate-800">
            ${bike.analysis?.estimatedValueLow} - ${bike.analysis?.estimatedValueHigh}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase mb-1">Est. Repairs</div>
          <div className="text-xl font-bold text-slate-800">
            ${bike.analysis?.repairCostEstimateLow} - ${bike.analysis?.repairCostEstimateHigh}
          </div>
        </div>
      </div>

      {/* Deep Research Button */}
      {!bike.analysis?.comparables && (
        <button 
            onClick={handleDeepResearch}
            disabled={isResearching}
            className="w-full bg-slate-800 text-white p-3 rounded-xl shadow hover:bg-slate-700 transition flex items-center justify-center gap-2"
        >
            {isResearching ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
            {isResearching ? "Searching Market..." : "Run Deep Market Research"}
        </button>
      )}

      {/* Comparables Section */}
      {bike.analysis?.comparables && bike.analysis.comparables.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
             <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Globe size={16} className="text-blue-500" />
                Market Comparables
            </h4>
            <div className="space-y-3">
                {bike.analysis.comparables.map((comp, idx) => (
                    <div key={idx} className="flex flex-col border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start">
                             <a 
                                href={comp.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 font-medium hover:underline text-sm line-clamp-1"
                            >
                                {comp.title}
                            </a>
                            <span className="font-bold text-slate-800 text-sm">${comp.price}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 mt-1">
                             <span>{comp.source}</span>
                             <span>{comp.conditionMatch}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Red Flags */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-red-50 p-3 border-b border-red-100 flex items-center gap-2">
          <AlertTriangle className="text-red-500" size={18} />
          <span className="font-semibold text-red-700">Red Flags</span>
        </div>
        <ul className="p-4 space-y-2">
          {bike.analysis?.redFlags.length ? bike.analysis.redFlags.map((flag, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
              <span className="text-red-400 mt-0.5">•</span> {flag}
            </li>
          )) : <li className="text-slate-500 italic">No major red flags detected.</li>}
        </ul>
      </div>

       {/* Questions */}
       <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-blue-50 p-3 border-b border-blue-100 flex items-center gap-2">
          <MessageSquare className="text-blue-500" size={18} />
          <span className="font-semibold text-blue-700">Questions to Ask</span>
        </div>
        <ul className="p-4 space-y-2">
          {bike.analysis?.questionsForSeller.map((q, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
              <span className="text-blue-400 mt-0.5">?</span> {q}
            </li>
          ))}
        </ul>
      </div>
      
      {/* Mechanic Notes */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h4 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
            <PenTool size={16} className="text-slate-500"/> Mechanic's Analysis
        </h4>
        <p className="text-sm text-slate-600 leading-relaxed">{bike.analysis?.mechanicNotes}</p>
      </div>

      {/* Sources - New Section */}
      {bike.analysis?.webSources && bike.analysis.webSources.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Globe size={16} className="text-blue-500" />
                Sources & References
            </h4>
            <ul className="space-y-2">
                {bike.analysis.webSources.map((source, idx) => (
                    <li key={idx} className="text-sm">
                        <a 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 hover:underline flex items-start gap-2"
                        >
                            <ExternalLink size={14} className="mt-0.5 shrink-0" />
                            <span className="truncate">{source.title}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
      )}

      <div className="h-12"></div>
    </div>
  );

  const renderCalculator = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-md">
        <div className="text-center mb-6">
          <div className="text-sm text-slate-500 uppercase font-bold tracking-wider">Projected Profit</div>
          <div className={`text-4xl font-extrabold mt-2 ${projectedProfit >= 0 ? 'text-success' : 'text-danger'}`}>
            ${projectedProfit.toFixed(0)}
          </div>
          <div className={`text-sm font-medium mt-1 ${roi > 20 ? 'text-success' : 'text-slate-500'}`}>
            {roi.toFixed(1)}% ROI
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Target Sale Price</label>
            <input
              type="range"
              min="0"
              max={bike.analysis?.estimatedValueHigh ? bike.analysis.estimatedValueHigh * 1.5 : 1000}
              step="10"
              value={salePrice}
              onChange={(e) => setSalePrice(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-accent"
            />
            <div className="flex justify-between mt-1 text-sm">
              <span className="text-slate-500">Conservative</span>
              <span className="font-bold text-slate-800">${salePrice}</span>
              <span className="text-slate-500">Optimistic</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Estimated Repairs</label>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">$</span>
              <input
                type="number"
                value={repairCost}
                onChange={(e) => setRepairCost(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Max Offer Price</label>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">$</span>
              <input
                type="number"
                value={offerPrice}
                onChange={(e) => setOfferPrice(Number(e.target.value))}
                className="w-full p-2 border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-accent bg-blue-50 font-bold text-blue-900"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 p-4 bg-slate-50 rounded-lg text-sm text-slate-600">
          <p><strong>Strategy:</strong> Start negotiation at <span className="font-bold text-slate-800">${(offerPrice * 0.85).toFixed(0)}</span>. Don't go above <span className="font-bold text-danger">${offerPrice}</span> to maintain margin.</p>
        </div>
      </div>
    </div>
  );

  const renderChat = () => (
    <div className="flex flex-col h-[60vh] animate-fadeIn">
      <div className="flex-1 overflow-y-auto space-y-4 p-2 scrollbar-hide">
        {bike.chatHistory.length === 0 && (
          <div className="text-center text-slate-400 mt-10">
            <p>Ask me anything about this {bike.name}.</p>
            <p className="text-sm">"How do I fix the derailleur?"</p>
          </div>
        )}
        {bike.chatHistory.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3 text-sm whitespace-pre-wrap break-words ${
              msg.role === 'user' 
                ? 'bg-accent text-white rounded-br-none' 
                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
            }`}>
              {formatMessageText(msg.text)}
            </div>
          </div>
        ))}
        {isChatting && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-bl-none shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="mt-2 flex gap-2 p-1">
        <div className="flex-1 relative overflow-hidden p-1">
             <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type a message..."
                className="w-full p-3 border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-accent shadow-sm"
              />
        </div>
        <button
          onClick={handleSendMessage}
          disabled={!inputMessage.trim() || isChatting}
          className="bg-accent text-white p-3 rounded-full shadow-md hover:bg-blue-600 disabled:opacity-50 transition"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Detail Header */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="text-slate-500 hover:text-slate-800 flex items-center gap-1">
          <ArrowLeft size={20} /> Back
        </button>
        <div className="flex gap-2">
            <button onClick={onDelete} className="p-2 rounded-full bg-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50" title="Delete Analysis">
                <Trash2 size={20} />
            </button>
        </div>
      </div>

      {/* Hero Info */}
      <div className="flex gap-4 mb-6">
        <div className="w-24 h-24 bg-slate-200 rounded-lg overflow-hidden shrink-0">
            {bike.images.length > 0 ? (
                 <img src={bike.images[0]} alt={bike.name} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">No Img</div>
            )}
        </div>
        <div className="flex-1">
            <h1 className="text-xl font-bold text-slate-800 leading-tight">{bike.name}</h1>
            <div className="text-2xl font-bold text-accent mt-1">${bike.askingPrice}</div>
            <div className="text-xs text-slate-500 mt-1">{new Date(bike.createdAt).toLocaleDateString()}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('analysis')}
          className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors flex justify-center items-center gap-2 ${
            activeTab === 'analysis' ? 'border-accent text-accent' : 'border-transparent text-slate-500'
          }`}
        >
          <TrendingUp size={16} /> Analysis
        </button>
        <button
          onClick={() => setActiveTab('calculator')}
          className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors flex justify-center items-center gap-2 ${
            activeTab === 'calculator' ? 'border-accent text-accent' : 'border-transparent text-slate-500'
          }`}
        >
          <Wallet size={16} /> Profit
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 pb-3 text-sm font-medium border-b-2 transition-colors flex justify-center items-center gap-2 ${
            activeTab === 'chat' ? 'border-accent text-accent' : 'border-transparent text-slate-500'
          }`}
        >
          <MessageSquare size={16} /> AI Chat
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'analysis' && renderAnalysis()}
        {activeTab === 'calculator' && renderCalculator()}
        {activeTab === 'chat' && renderChat()}
      </div>
    </div>
  );
};