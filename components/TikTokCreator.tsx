import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Video, RefreshCw, Download, Music, Share2, Quote, Type, Image as ImageIcon, Upload, Play, Film } from 'lucide-react';
import { generatePhrases, generateVideoPromptFromPhrase, generateVeoVideo, fetchVideoBlob } from '../services/geminiService';
import { TextStyle, AudioTrack } from '../types';

const SENTIMENTS = [
  { id: 'motivation', label: 'Superação', icon: '💪' },
  { id: 'sadness', label: 'Melancolia', icon: '🌧️' },
  { id: 'hope', label: 'Esperança', icon: '🌅' },
  { id: 'discipline', label: 'Disciplina', icon: '🦁' },
  { id: 'love', label: 'Amor', icon: '❤️' },
  { id: 'solitude', label: 'Solitude', icon: '🌑' },
];

const FONTS = [
  { id: 'inter', label: 'Modern', css: 'font-sans' },
  { id: 'playfair', label: 'Elegant', css: 'font-serif' },
  { id: 'oswald', label: 'Bold', css: 'font-oswald' },
  { id: 'dancing', label: 'Hand', css: 'font-hand' },
  { id: 'montserrat', label: 'Geometric', css: 'font-modern' },
];

const COLORS = [
  { id: 'white', label: 'Branco', value: '#FFFFFF' },
  { id: 'yellow', label: 'Amarelo', value: '#FDE047' },
  { id: 'red', label: 'Vermelho', value: '#EF4444' },
];

const THEMES = [
  { id: 'nature', label: 'Natureza', emoji: '🌿' },
  { id: 'rain', label: 'Chuva', emoji: '🌧️' },
  { id: 'sunset', label: 'Pôr do Sol', emoji: '🌇' },
  { id: 'urban', label: 'Urbano', emoji: '🏙️' },
  { id: 'indoor', label: 'Quarto/Janela', emoji: '🪟' },
  { id: 'abstract', label: 'Abstrato', emoji: '🌀' },
];

const TikTokCreator: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1: Sentiment, 2: Phrase, 3: Visuals, 4: Editor
  const [sentiment, setSentiment] = useState('');
  const [phrases, setPhrases] = useState<string[]>([]);
  const [selectedPhrase, setSelectedPhrase] = useState('');
  
  // Visual State
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  
  // Styling State
  const [textStyle, setTextStyle] = useState<TextStyle>({
    fontFamily: 'font-serif',
    color: '#FFFFFF',
    fontSize: 2,
    textAlign: 'center'
  });
  
  // Audio State
  const [audioTrack, setAudioTrack] = useState<AudioTrack | null>(null);

  // App State
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [rendering, setRendering] = useState(false);

  // Refs
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);

  // --- Handlers ---

  const handleSentimentSelect = async (s: string) => {
    setSentiment(s);
    setLoading(true);
    setStatus('Gerando frases com Gemini 2.5...');
    try {
      const result = await generatePhrases(s);
      setPhrases(result);
      setStep(2);
    } catch (e) {
      alert("Erro ao gerar frases. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handlePhraseSelect = (phrase: string) => {
    setSelectedPhrase(phrase);
    setStep(3);
  };

  const handleGenerateBackground = async (theme?: string) => {
    setLoading(true);
    setStatus('Interpretando visual e gerando vídeo com Veo...');
    try {
      const visualPrompt = await generateVideoPromptFromPhrase(selectedPhrase, theme);
      const url = await generateVeoVideo(visualPrompt);
      
      // Fetch blob to enable CORS-safe editing
      setStatus('Baixando vídeo para edição...');
      const blob = await fetchVideoBlob(url);
      const blobUrl = URL.createObjectURL(blob);
      
      setVideoUrl(url); // Original url (expires)
      setVideoBlobUrl(blobUrl); // Local blob url (safe)
      setStep(4);
    } catch (e) {
      console.error(e);
      alert("Erro ao gerar vídeo. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoBlobUrl(url);
      setVideoUrl(url);
      setStep(4);
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioTrack({
        id: 'upload-' + Date.now(),
        name: file.name,
        url: url,
        isCustom: true
      });
    }
  };

  const handleExport = async () => {
    if (!videoBlobUrl || !canvasRef.current || !previewVideoRef.current) return;
    
    setRendering(true);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const video = previewVideoRef.current;
    
    if (!ctx) return;

    // Reset video to start
    video.currentTime = 0;
    await video.play();

    // Setup MediaRecorder
    const stream = canvas.captureStream(30); // 30 FPS
    
    // Add audio track if exists
    if (audioTrack) {
        // Create audio element for mixing (simplified)
        const audio = new Audio(audioTrack.url);
        await audio.play();
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(audio);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        
        // Add audio tracks to canvas stream
        dest.stream.getAudioTracks().forEach(track => stream.addTrack(track));
    }
    
    // Attempt to use MP4 mime type if supported, otherwise WebM
    const mimeType = MediaRecorder.isTypeSupported('video/mp4') 
        ? 'video/mp4' 
        : 'video/webm;codecs=vp9';

    const mediaRecorder = new MediaRecorder(stream, {
        mimeType: mimeType
    });
    
    const chunks: BlobPart[] = [];
    
    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
    };
    
    mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        // Force .mp4 extension even if container is webm, as it works in many players, 
        // but prefer the correct one if possible.
        a.download = `darktok-${Date.now()}.mp4`; 
        a.click();
        setRendering(false);
    };

    mediaRecorder.start();

    // Draw loop
    const draw = () => {
        if (!rendering && video.paused && video.currentTime === 0) { 
           // If manually stopped
           return;
        }
        
        // Draw video
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Overlay settings
        ctx.fillStyle = "rgba(0,0,0,0.3)"; // Dim background slightly
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Text
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Map font CSS class to Canvas font family (simplified mapping)
        let fontFamily = 'sans-serif';
        if (textStyle.fontFamily.includes('serif')) fontFamily = '"Playfair Display", serif';
        if (textStyle.fontFamily.includes('oswald')) fontFamily = '"Oswald", sans-serif';
        if (textStyle.fontFamily.includes('hand')) fontFamily = '"Dancing Script", cursive';
        if (textStyle.fontFamily.includes('modern')) fontFamily = '"Montserrat", sans-serif';
        if (textStyle.fontFamily.includes('classic')) fontFamily = '"Merriweather", serif';

        // Calculate size based on 1080p width (1080 * 1920)
        const baseSize = 40 + (textStyle.fontSize * 15);
        ctx.font = `bold ${baseSize}px ${fontFamily}`;
        ctx.fillStyle = textStyle.color;
        
        // Wrap text
        const maxWidth = canvas.width * 0.8;
        const words = selectedPhrase.split(' ');
        let line = '';
        const lines = [];
        
        for(let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          if (testWidth > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
          } else {
            line = testLine;
          }
        }
        lines.push(line);
        
        const lineHeight = baseSize * 1.3;
        const startY = (canvas.height / 2) - ((lines.length * lineHeight) / 2);
        
        // Shadow/Glow
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        lines.forEach((l, i) => {
            ctx.fillText(l, canvas.width / 2, startY + (i * lineHeight));
        });
        
        // TikTok footer simulation
        ctx.font = '24px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillText('@txtvyb', canvas.width / 2, canvas.height - 200);

        if (mediaRecorder.state === 'recording') {
            requestAnimationFrame(draw);
        }
    };
    
    // Start drawing when video plays
    draw();
    
    // Stop after 30 seconds
    setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
    }, 30000); // 30 seconds exact
  };

  const reset = () => {
    setStep(1);
    setPhrases([]);
    setVideoUrl(null);
    setVideoBlobUrl(null);
    setSelectedPhrase('');
    setAudioTrack(null);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 pb-24">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl md:text-4xl font-serif font-bold bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
             Criador DarkTok
           </h1>
           <p className="text-zinc-400 text-sm md:text-base">Studio de criação viral</p>
        </div>
        {step > 1 && (
            <button onClick={reset} className="text-zinc-500 hover:text-white flex items-center gap-2">
                <RefreshCw size={16} /> Reiniciar
            </button>
        )}
      </header>

      {/* Loading Overlay */}
      {(loading || rendering) && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mb-4"></div>
          <p className="text-xl font-medium animate-pulse text-purple-300">
            {rendering ? 'Renderizando vídeo final (isso pode demorar 30s)...' : status}
          </p>
          <p className="text-sm text-zinc-500 mt-2">
            {rendering ? 'Estamos criando um vídeo de 30 segundos em alta definição.' : 'A inteligência artificial está trabalhando.'}
          </p>
        </div>
      )}

      {/* Wizard Steps */}
      <div className="grid grid-cols-1 gap-8">
        
        {/* Step 1: Sentiment */}
        {step === 1 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Music className="text-purple-500" />
              1. Escolha o Sentimento
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {SENTIMENTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSentimentSelect(s.label)}
                  className="group relative overflow-hidden bg-zinc-900 border border-zinc-700 hover:border-purple-500 rounded-xl p-6 transition-all hover:scale-[1.02]"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="text-4xl mb-2 block">{s.icon}</span>
                  <span className="text-lg font-medium text-white">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Phrases */}
        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Quote className="text-purple-500" />
              2. Escolha a Frase
            </h2>
            <div className="grid gap-3">
              {phrases.map((phrase, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePhraseSelect(phrase)}
                  className="text-left p-5 bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 hover:border-purple-500/50 transition-colors text-lg font-serif"
                >
                  "{phrase}"
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Background Source */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in">
             <h2 className="text-2xl font-bold flex items-center gap-2">
              <Film className="text-purple-500" />
              3. Escolha o Fundo
            </h2>
            
            <div className="grid md:grid-cols-2 gap-8">
                {/* Option A: Gallery/AI */}
                <div className="space-y-4">
                    <h3 className="text-lg font-medium text-zinc-300">Gerar da Galeria (IA Veo)</h3>
                    <div className="grid grid-cols-2 gap-3">
                        <button 
                             onClick={() => handleGenerateBackground()}
                             className="p-4 bg-gradient-to-br from-purple-900/40 to-purple-800/20 border border-purple-500/30 rounded-xl hover:border-purple-400 text-left"
                        >
                            <span className="text-2xl block mb-2">✨</span>
                            <span className="font-bold block">Automático</span>
                            <span className="text-xs text-zinc-400">Baseado na frase</span>
                        </button>
                        {THEMES.map(theme => (
                             <button 
                                key={theme.id}
                                onClick={() => handleGenerateBackground(theme.label)}
                                className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl hover:border-zinc-600 hover:bg-zinc-800 text-left"
                            >
                                <span className="text-2xl block mb-2">{theme.emoji}</span>
                                <span className="font-medium block">{theme.label}</span>
                           </button>
                        ))}
                    </div>
                </div>

                {/* Option B: Upload */}
                <div className="space-y-4">
                    <h3 className="text-lg font-medium text-zinc-300">Enviar Próprio Vídeo</h3>
                    <div 
                        className="h-48 border-2 border-dashed border-zinc-700 hover:border-zinc-500 rounded-xl flex flex-col items-center justify-center cursor-pointer bg-zinc-900/50"
                        onClick={() => videoInputRef.current?.click()}
                    >
                         <Upload size={32} className="text-zinc-500 mb-2" />
                         <span className="text-zinc-400 font-medium">Clique para enviar MP4</span>
                         <input 
                            ref={videoInputRef}
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={handleVideoUpload}
                         />
                    </div>
                </div>
            </div>
          </div>
        )}

        {/* Step 4: Editor Studio */}
        {step === 4 && videoBlobUrl && (
          <div className="grid lg:grid-cols-3 gap-8 animate-fade-in h-[calc(100vh-140px)]">
            
            {/* Left Col: Controls */}
            <div className="lg:col-span-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                
                {/* Font Control */}
                <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800">
                    <h3 className="text-sm font-bold uppercase text-zinc-500 mb-3 flex items-center gap-2">
                        <Type size={16} /> Tipografia
                    </h3>
                    <div className="grid grid-cols-1 gap-2 mb-4">
                        {FONTS.map(font => (
                            <button
                                key={font.id}
                                onClick={() => setTextStyle({...textStyle, fontFamily: font.css})}
                                className={`p-2 rounded text-left ${font.css} ${textStyle.fontFamily === font.css ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
                            >
                                {font.label} - Amostra de Texto
                            </button>
                        ))}
                    </div>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs text-zinc-500 mb-2 block">Tamanho</label>
                            <input 
                                type="range" 
                                min="1" 
                                max="5" 
                                step="0.5"
                                value={textStyle.fontSize}
                                onChange={(e) => setTextStyle({...textStyle, fontSize: parseFloat(e.target.value)})}
                                className="w-full accent-purple-500 h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                        
                        <div>
                            <label className="text-xs text-zinc-500 mb-2 block">Cor</label>
                            <div className="flex gap-2">
                                {COLORS.map(color => (
                                    <button
                                        key={color.id}
                                        onClick={() => setTextStyle({...textStyle, color: color.value})}
                                        className={`w-8 h-8 rounded-full border-2 ${textStyle.color === color.value ? 'border-purple-500 scale-110' : 'border-transparent'}`}
                                        style={{ backgroundColor: color.value }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Audio Control */}
                <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800">
                    <h3 className="text-sm font-bold uppercase text-zinc-500 mb-3 flex items-center gap-2">
                        <Music size={16} /> Trilha Sonora
                    </h3>
                    
                    {!audioTrack ? (
                        <div 
                            className="border border-zinc-700 rounded-lg p-4 text-center cursor-pointer hover:bg-zinc-800 transition-colors"
                            onClick={() => audioInputRef.current?.click()}
                        >
                            <Upload size={20} className="mx-auto mb-2 text-zinc-400" />
                            <span className="text-sm text-zinc-300">Carregar Música (MP3)</span>
                            <input 
                                ref={audioInputRef}
                                type="file"
                                accept="audio/*"
                                className="hidden"
                                onChange={handleAudioUpload}
                            />
                        </div>
                    ) : (
                        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 overflow-hidden">
                                <Music size={16} className="text-purple-400 flex-shrink-0" />
                                <span className="text-sm text-purple-200 truncate">{audioTrack.name}</span>
                            </div>
                            <button 
                                onClick={() => setAudioTrack(null)} 
                                className="text-zinc-500 hover:text-white p-1"
                            >
                                &times;
                            </button>
                        </div>
                    )}
                </div>

                {/* Export Button */}
                <button
                    onClick={handleExport}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-green-900/20 transition-all"
                >
                    <Download size={20} />
                    Renderizar e Baixar (30s)
                </button>
            </div>

            {/* Right Col: Preview */}
            <div className="lg:col-span-2 flex items-start justify-center bg-black/50 rounded-2xl p-4 border border-zinc-800/50">
                <div className="relative aspect-[9/16] h-full max-h-[700px] w-auto bg-black rounded-lg overflow-hidden shadow-2xl ring-4 ring-zinc-800">
                    {/* The Video Element (Hidden from view mostly, used for canvas source but we layer overlay on top for preview) */}
                    <video
                        ref={previewVideoRef}
                        src={videoBlobUrl}
                        className="w-full h-full object-cover"
                        autoPlay
                        loop
                        muted // Muted because we might play audio separately
                        playsInline
                    />

                    {/* Audio Player (Hidden) */}
                    {audioTrack && (
                        <audio 
                            src={audioTrack.url}
                            autoPlay
                            loop
                        />
                    )}

                    {/* Text Overlay for Preview (HTML) */}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center p-8 text-center pointer-events-none">
                        <p 
                            className={`${textStyle.fontFamily} drop-shadow-lg leading-relaxed`}
                            style={{ 
                                color: textStyle.color,
                                fontSize: `${1.2 + (textStyle.fontSize * 0.4)}rem`, // Responsive approximation
                                textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
                            }}
                        >
                            {selectedPhrase}
                        </p>
                    </div>

                     {/* TikTok UI Elements simulation */}
                     <div className="absolute right-2 bottom-20 flex flex-col gap-4 items-center z-20 pointer-events-none">
                        <div className="w-10 h-10 bg-zinc-800/80 rounded-full flex items-center justify-center animate-pulse">
                             <div className="w-5 h-5 bg-gradient-to-tr from-purple-500 to-red-500 rounded-full"></div>
                        </div>
                        <div className="flex flex-col items-center">
                            <Share2 size={24} className="text-white drop-shadow" />
                            <span className="text-white text-xs drop-shadow mt-1">Share</span>
                        </div>
                    </div>

                    <div className="absolute bottom-4 left-4 z-20 pointer-events-none">
                         <p className="text-white text-sm font-bold shadow-black drop-shadow-md">@txtvyb</p>
                         <p className="text-white text-xs opacity-80">#viral #darktok #reflexão</p>
                    </div>

                </div>
            </div>
            
            {/* Hidden Canvas for Rendering */}
            <canvas 
                ref={canvasRef}
                width={1080}
                height={1920}
                className="hidden"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TikTokCreator;