import { useMemo, useState } from 'react';
import { ArrowLeft, ImagePlus, Play, Search } from 'lucide-react';
import { JIGSAW_THEMES, JigsawImage } from '../../utils/jigsawEngine';

interface JigsawGalleryPanelProps {
  images: JigsawImage[];
  selectedImageId: number | null;
  onSelectImage: (image: JigsawImage) => void;
  onOpenAdmin: () => void;
  onBack: () => void;
}

export function JigsawGalleryPanel({
  images,
  selectedImageId,
  onSelectImage,
  onOpenAdmin,
  onBack,
}: JigsawGalleryPanelProps) {
  const [selectedTheme, setSelectedTheme] = useState<string>('Todos');
  const [search, setSearch] = useState('');

  const activeImages = useMemo(
    () => images.filter((img) => img.status === 'ativo'),
    [images]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeImages.filter((img) => {
      if (selectedTheme !== 'Todos' && img.tema !== selectedTheme) return false;
      if (
        q.length > 0 &&
        !img.nome.toLowerCase().includes(q) &&
        !img.tema.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeImages, selectedTheme, search]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Voltar ao início</span>
          </button>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
            Galeria de Imagens
          </h2>
          <p className="text-sm text-slate-600">
            Escolha qualquer imagem ativa para configurar as peças e começar a montagem.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>Cadastrar Nova Imagem</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou tema..."
            aria-label="Buscar imagem na galeria"
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['Todos', ...JIGSAW_THEMES] as const).map((theme) => {
            const active = selectedTheme === theme;
            return (
              <button
                key={theme}
                type="button"
                onClick={() => setSelectedTheme(theme)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {theme}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gallery Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">
            Nenhuma imagem ativa encontrada para este filtro.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedTheme('Todos');
              setSearch('');
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Mostrar todas as imagens
          </button>
        </div>
      ) : (
        <div
          data-testid="jigsaw-gallery-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {filtered.map((img) => {
            const isSelected = img.id === selectedImageId;
            return (
              <article
                key={img.id}
                className={`bg-white border rounded-2xl overflow-hidden flex flex-col transition-all ${
                  isSelected
                    ? 'border-indigo-600 ring-2 ring-indigo-600/20 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
                  <img
                    src={img.caminhoMiniatura || img.caminhoImagem}
                    alt={img.nome}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-950">
                      {img.nome}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <span>{img.tema}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(img.dataCadastro).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectImage(img)}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Montar esta Imagem</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
