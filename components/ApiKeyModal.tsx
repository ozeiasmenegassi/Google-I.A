import React, { useEffect, useState } from 'react';
import { Key, ExternalLink } from 'lucide-react';

interface ApiKeyModalProps {
  onKeySelected: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onKeySelected }) => {
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkKey = async () => {
    try {
      const aiStudio = (window as any).aistudio;
      if (aiStudio && aiStudio.hasSelectedApiKey) {
        const selected = await aiStudio.hasSelectedApiKey();
        setHasKey(selected);
        if (selected) {
          onKeySelected();
        }
      } else {
        // Fallback for dev environments without the special window object
        // In a real scenario, this block handles the case where the wrapper isn't present
        console.warn("AI Studio window object not found. Assuming dev mode or manual handling.");
      }
    } catch (e) {
      console.error("Error checking API key", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkKey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectKey = async () => {
    const aiStudio = (window as any).aistudio;
    if (aiStudio && aiStudio.openSelectKey) {
      await aiStudio.openSelectKey();
      // Assume success after closing dialog (race condition mitigation)
      setHasKey(true);
      onKeySelected();
    } else {
      alert("Ambiente de desenvolvimento: configure sua API_KEY no .env");
    }
  };

  if (loading || hasKey) return null;

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-8 max-w-md w-full text-center space-y-6">
        <div className="mx-auto w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center text-purple-400">
          <Key size={32} />
        </div>
        
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">Configuração Necessária</h2>
          <p className="text-zinc-400">
            Para usar os recursos avançados de geração de vídeo (Veo) e imagem, você precisa selecionar uma chave de API válida com faturamento ativado.
          </p>
        </div>

        <div className="bg-zinc-800/50 p-4 rounded-lg text-left text-sm text-zinc-300 space-y-2">
          <p className="flex items-start gap-2">
            <span className="text-purple-400">•</span>
            Modelos Veo e Pro exigem projeto pago (GCP).
          </p>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-purple-400 hover:text-purple-300 underline"
          >
            Ver documentação de faturamento <ExternalLink size={12} />
          </a>
        </div>

        <button
          onClick={handleSelectKey}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition-all active:scale-95"
        >
          Selecionar Chave de API
        </button>
      </div>
    </div>
  );
};

export default ApiKeyModal;