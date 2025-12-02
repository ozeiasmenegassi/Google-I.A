import React, { useState, useRef } from 'react';
import { Image as ImageIcon, Wand2, Upload, Maximize2, Loader2 } from 'lucide-react';
import { ImageSize } from '../types';
import { generateHighQualityImage, editImageWithPrompt } from '../services/geminiService';

const ImageStudio: React.FC = () => {
  const [mode, setMode] = useState<'generate' | 'edit'>('generate');
  const [prompt, setPrompt] = useState('');
  const [imageSize, setImageSize] = useState<ImageSize>(ImageSize.S_1K);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [uploadImage, setUploadImage] = useState<string | null>(null);
  const [uploadMimeType, setUploadMimeType] = useState<string>('image/png');
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setResultImage(null);
    try {
      const result = await generateHighQualityImage(prompt, imageSize);
      setResultImage(result);
    } catch (e) {
      console.error(e);
      alert("Falha na geração da imagem.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!prompt || !uploadImage) return;
    setLoading(true);
    setResultImage(null);
    try {
      const base64Data = uploadImage.split(',')[1];
      const result = await editImageWithPrompt(base64Data, uploadMimeType, prompt);
      setResultImage(result);
    } catch (e) {
      console.error(e);
      alert("Falha na edição da imagem.");
    } finally {
      setLoading(false);
    }
  };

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

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex gap-4 border-b border-zinc-800 pb-4">
        <button
          onClick={() => { setMode('generate'); setResultImage(null); }}
          className={`pb-2 px-4 font-medium transition-colors ${mode === 'generate' ? 'text-purple-400 border-b-2 border-purple-400' : 'text-zinc-500'}`}
        >
          Gerar (Pro)
        </button>
        <button
          onClick={() => { setMode('edit'); setResultImage(null); }}
          className={`pb-2 px-4 font-medium transition-colors ${mode === 'edit' ? 'text-purple-400 border-b-2 border-purple-400' : 'text-zinc-500'}`}
        >
          Editar (Nano Banana)
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          {mode === 'generate' ? (
            <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <ImageIcon className="text-blue-400" />
                Nova Imagem
              </h3>
              
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Prompt</label>
                <textarea
                  className="w-full bg-black border border-zinc-700 rounded-lg p-3 text-white focus:border-purple-500 focus:outline-none h-32"
                  placeholder="Descreva a imagem desejada..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm text-zinc-400 mb-2">Tamanho</label>
                <div className="flex gap-2">
                  {Object.values(ImageSize).map((size) => (
                    <button
                      key={size}
                      onClick={() => setImageSize(size)}
                      className={`flex-1 py-2 px-4 rounded-lg border ${imageSize === size ? 'bg-purple-500/20 border-purple-500 text-purple-300' : 'bg-black border-zinc-700 text-zinc-400'}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading || !prompt}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
                Gerar Imagem
              </button>
            </div>
          ) : (
            <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Wand2 className="text-green-400" />
                Edição Mágica
              </h3>

              <div 
                className="border-2 border-dashed border-zinc-700 rounded-lg h-48 flex flex-col items-center justify-center cursor-pointer hover:border-zinc-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadImage ? (
                  <img src={uploadImage} alt="Upload" className="h-full w-full object-contain rounded-lg" />
                ) : (
                  <>
                    <Upload className="mb-2 text-zinc-500" />
                    <span className="text-zinc-500">Clique para enviar imagem</span>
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

              <textarea
                className="w-full bg-black border border-zinc-700 rounded-lg p-3 text-white focus:border-purple-500 focus:outline-none"
                placeholder="Ex: Adicione óculos de sol, Remova o fundo..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />

              <button
                onClick={handleEdit}
                disabled={loading || !prompt || !uploadImage}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
                Editar Imagem
              </button>
            </div>
          )}
        </div>

        <div className="bg-black border border-zinc-800 rounded-xl flex items-center justify-center min-h-[400px] relative overflow-hidden">
          {loading && (
             <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10">
               <Loader2 className="animate-spin text-purple-500 h-12 w-12 mb-4" />
               <p className="text-zinc-400">Processando...</p>
             </div>
          )}
          
          {resultImage ? (
            <div className="relative w-full h-full group">
               <img src={resultImage} alt="Resultado" className="w-full h-full object-contain" />
               <a 
                 href={resultImage} 
                 download={`generated-${Date.now()}.png`}
                 className="absolute bottom-4 right-4 bg-white/10 backdrop-blur hover:bg-white/20 p-3 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
               >
                 <Maximize2 size={24} />
               </a>
            </div>
          ) : (
            <div className="text-zinc-600 text-center p-8">
              <ImageIcon size={48} className="mx-auto mb-4 opacity-50" />
              <p>O resultado aparecerá aqui</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageStudio;