import React, { useState, useRef } from 'react';
import { Video, Upload, Play, Loader2, Download } from 'lucide-react';
import { generateVeoVideoFromImage } from '../services/geminiService';

const VeoAnimator: React.FC = () => {
  const [prompt, setPrompt] = useState(''); // Optional prompt
  const [uploadImage, setUploadImage] = useState<string | null>(null);
  const [uploadMimeType, setUploadMimeType] = useState<string>('image/png');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadMimeType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnimate = async () => {
    if (!uploadImage) return;
    setLoading(true);
    setVideoUrl(null);
    try {
      const base64Data = uploadImage.split(',')[1];
      const url = await generateVeoVideoFromImage(base64Data, uploadMimeType);
      setVideoUrl(url);
    } catch (e) {
      console.error(e);
      alert("Falha ao gerar vídeo com Veo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <header className="mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Video className="text-purple-500" />
          Animar Foto (Veo)
        </h2>
        <p className="text-zinc-400">Transforme suas fotos em vídeos atmosféricos para o TikTok.</p>
      </header>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-6">
          <div 
            className="border-2 border-dashed border-zinc-700 rounded-lg h-64 flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors bg-black/50"
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadImage ? (
              <img src={uploadImage} alt="Upload" className="h-full w-full object-contain rounded-lg" />
            ) : (
              <>
                <Upload className="mb-4 text-purple-500" size={32} />
                <span className="text-zinc-300 font-medium">Clique para enviar foto</span>
                <span className="text-zinc-500 text-sm mt-1">PNG ou JPG</span>
              </>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>

          <button
            onClick={handleAnimate}
            disabled={loading || !uploadImage}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all transform active:scale-95"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Play fill="currentColor" />}
            Gerar Vídeo 1080p
          </button>
        </div>

        <div className="bg-black border border-zinc-800 rounded-xl flex items-center justify-center min-h-[400px] relative overflow-hidden shadow-2xl">
          {loading && (
             <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-10 text-center px-4">
               <Loader2 className="animate-spin text-purple-500 h-12 w-12 mb-4" />
               <p className="text-white font-medium text-lg">O Veo está animando sua imagem...</p>
               <p className="text-zinc-500 text-sm mt-2">Isso pode levar cerca de 1 a 2 minutos.</p>
             </div>
          )}
          
          {videoUrl ? (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
               <video 
                 src={videoUrl} 
                 controls 
                 loop 
                 autoPlay 
                 className="max-h-full max-w-full"
               />
               <a 
                 href={videoUrl} 
                 download="veo-animation.mp4"
                 target="_blank"
                 rel="noopener noreferrer"
                 className="absolute bottom-6 bg-white text-black font-bold py-2 px-6 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center gap-2"
               >
                 <Download size={18} />
                 Baixar
               </a>
            </div>
          ) : (
            <div className="text-zinc-600 text-center p-8">
              <Video size={48} className="mx-auto mb-4 opacity-50" />
              <p>O vídeo gerado aparecerá aqui</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VeoAnimator;