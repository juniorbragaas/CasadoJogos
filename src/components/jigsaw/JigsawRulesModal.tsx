import { BookOpen, X } from 'lucide-react';

interface JigsawRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function JigsawRulesModal({ isOpen, onClose }: JigsawRulesModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jigsaw-rules-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h3
            id="jigsaw-rules-title"
            className="font-display text-xl font-bold text-slate-950 flex items-center gap-2"
          >
            <BookOpen className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            <span>Regras do Jogo</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regras"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5">
          <li>
            <strong className="text-slate-950">Escolha sua imagem e tamanho:</strong>{' '}
            selecione qualquer imagem ativa da galeria (ou cadastre a sua) e defina entre
            4 × 4 (16 peças) e 50 × 50 (2.500 peças).
          </li>
          <li>
            <strong className="text-slate-950">Referência em preto e branco:</strong> o
            quadro principal mostra a imagem em preto e branco com os recortes reais de
            peças de quebra-cabeça para guiar o encaixe.
          </li>
          <li>
            <strong className="text-slate-950">Encaixe por seleção:</strong> clique em
            uma peça colorida na faixa inferior embaralhada e depois clique na posição
            correspondente no quadro. No celular, você também pode ativar o{' '}
            <em>Modo Confirmar</em>.
          </li>
          <li>
            <strong className="text-slate-950">Validação exata:</strong> somente a peça
            correspondente àquela posição se encaixa em definitivo. Peças já encaixadas
            ficam travadas.
          </li>
          <li>
            <strong className="text-slate-950">Zoom e navegação:</strong> para
            quebra-cabeças grandes (como 30 × 30 ou 50 × 50), amplie o quadro com o zoom
            e arraste para explorar cada detalhe.
          </li>
          <li>
            <strong className="text-slate-950">Cronômetro e ranking:</strong> o tempo
            conta apenas enquanto você joga (pausas param o relógio). Ao concluir todas as
            peças, seu resultado entra no ranking!
          </li>
        </ol>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-bold cursor-pointer"
          >
            Entendi, vamos montar!
          </button>
        </div>
      </div>
    </div>
  );
}
