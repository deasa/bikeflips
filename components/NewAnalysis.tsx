import React, { useState } from 'react';
import { Camera, X, Loader2, DollarSign, FileText, ClipboardList } from 'lucide-react';
import { analyzeBikeListing } from '../services/geminiService';
import { saveBike } from '../services/storageService';
import { Bike, BikeStatus, AiAnalysisResult } from '../types';

interface NewAnalysisProps {
  onComplete: (bikeId: string) => void;
}

export const NewAnalysis: React.FC<NewAnalysisProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [userNotes, setUserNotes] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 800; // Resize to max 800px to avoid token/payload limits

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress to JPEG with 0.7 quality
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          } else {
             // Fallback if context fails
             resolve(e.target?.result as string);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      // Limit to 4 images for demo/storage reasons
      const remainingSlots = 4 - images.length;
      const filesToProcess = files.slice(0, remainingSlots);

      try {
        const processedImages = await Promise.all(filesToProcess.map(resizeImage));
        setImages(prev => [...prev, ...processedImages]);
      } catch (err) {
        console.error("Error processing images:", err);
      }
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const numericPrice = parseFloat(price);
      const analysis: AiAnalysisResult = await analyzeBikeListing(description, numericPrice, images, userNotes);

      const newBike: Bike = {
        id: crypto.randomUUID(),
        name,
        description,
        askingPrice: numericPrice,
        userNotes,
        images,
        status: BikeStatus.ANALYZING,
        analysis,
        createdAt: Date.now(),
        chatHistory: []
      };

      saveBike(newBike);
      onComplete(newBike.id);
    } catch (err) {
      setError("Failed to analyze. Please check your API key or try again.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h2 className="text-2xl font-bold mb-6 text-slate-800">New Bike Analysis</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bike Name / Title</label>
            <input
              type="text"
              required
              placeholder="e.g. 2015 Specialized Allez"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Asking Price ($)</label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                type="number"
                required
                placeholder="250"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description / Parts List</label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-slate-400" size={18} />
              <textarea
                placeholder="Paste the ad description here..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Your Notes / Focus Areas (Optional)</label>
            <div className="relative">
              <ClipboardList className="absolute left-3 top-3 text-slate-400" size={18} />
              <textarea
                placeholder="e.g. I have a spare wheelset, check the frame for cracks, is the suspension seized?"
                rows={2}
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-accent focus:outline-none bg-blue-50"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">AI will specifically address these points in the analysis.</p>
          </div>
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Photos (Max 4)</label>
          <div className="grid grid-cols-2 gap-4">
            {images.map((img, idx) => (
              <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200">
                <img src={img} alt="preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-red-500 transition"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            {images.length < 4 && (
              <label className="aspect-square border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-accent hover:bg-slate-50 transition">
                <Camera className="text-slate-400 mb-2" size={24} />
                <span className="text-xs text-slate-500">Add Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
           <p className="text-xs text-slate-400 mt-2">Images are optimized automatically for AI analysis.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2">
            <X size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isAnalyzing}
          className="w-full bg-accent hover:bg-blue-600 text-white font-bold py-4 rounded-lg shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="animate-spin" /> Analyzing Deal...
            </>
          ) : (
            "Run AI Analysis"
          )}
        </button>
      </form>
    </div>
  );
};