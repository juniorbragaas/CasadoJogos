import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Medal, RotateCcw, Trophy } from 'lucide-react';
import {
  formatPieceCount,
  formatPuzzleDuration,
  JIGSAW_PRESETS,
  JIGSAW_THEMES,
  JigsawImage,
  JigsawRankingEntry,
} from '../../utils/jigsawEngine';
import { fetchJigsawRanking } from '../../utils/jigsawApi';

interface JigsawRankingPanelProps {
  images: JigsawImage[];
  onBack: () => void;
}

export function JigsawRankingPanel({ images, onBack }: JigsawRankingPanelProps) {
  const [entries, setEntries] = useState<JigsawRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [imageId, setImageId] = useState<string>('');
  const [theme, setTheme] = useState<string>('');
  const [totalPieces, setTotalPieces] = useState<string>('');
  const [difficulty, setDifficulty] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('');

  const loadRanking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchJigsawRanking({
        imageId: imageId ? Number(imageId) : undefined,
        theme: theme || undefined,
        totalPieces: totalPieces ? Number(totalPieces) : undefined,
        difficulty: difficulty || undefined,
        playerName: playerName.trim() || undefined,
      });
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar ranking.');
    } finally {
      setLoading(false);
    }
  }, [imageId, theme, totalPieces, difficulty, playerName]);

  useEffect(() => {
    loadRanking();
  }, [loadRanking]);

  const clearFilters = () => {
    setImageId('');
    setTheme('');
    setTotalPieces('');
    setDifficulty('');
    setPlayerName('');
  };

  const hasFilters = Boolean(imageId || theme || totalPieces || difficulty || playerName.trim());
  const podium = entries.slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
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
            Ranking de Jogadores
          </h2>
          <p className="text-sm text-slate-600">
            Ordenado pelo menor tempo de conclusão. Somente partidas concluídas entram no
            ranking.
          </p>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ranking Geral</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="space-y-1">
          <label
            htmlFor="ranking-filter-image"
            className="block text-xs font-semibold text-slate-600"
          >
            Por imagem
          </label>
          <select
            id="ranking-filter-image"
            value={imageId}
            onChange={(e) => setImageId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900"
          >
            <option value="">Todas as imagens</option>
            {images.map((img) => (
              <option key={img.id} value={String(img.id)}>
                {img.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ranking-filter-theme"
            className="block text-xs font-semibold text-slate-600"
          >
            Por tema
          </label>
          <select
            id="ranking-filter-theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900"
          >
            <option value="">Todos os temas</option>
            {JIGSAW_THEMES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ranking-filter-pieces"
            className="block text-xs font-semibold text-slate-600"
          >
            Por quantidade de peças
          </label>
          <select
            id="ranking-filter-pieces"
            value={totalPieces}
            onChange={(e) => setTotalPieces(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900"
          >
            <option value="">Todas as quantidades</option>
            {JIGSAW_PRESETS.map((p) => (
              <option key={p.id} value={String(p.totalPieces)}>
                {p.label} ({formatPieceCount(p.totalPieces)} peças)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ranking-filter-difficulty"
            className="block text-xs font-semibold text-slate-600"
          >
            Por dificuldade
          </label>
          <select
            id="ranking-filter-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900"
          >
            <option value="">Todas as dificuldades</option>
            <option value="Fácil">Fácil</option>
            <option value="Médio">Médio</option>
            <option value="Difícil">Difícil</option>
            <option value="Personalizado">Personalizado</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ranking-filter-player"
            className="block text-xs font-semibold text-slate-600"
          >
            Por jogador
          </label>
          <input
            id="ranking-filter-player"
            type="search"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Nome do jogador..."
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900"
          />
        </div>
      </div>

      {/* Top 3 Podium */}
      {podium.length > 0 && (
        <div
          data-testid="jigsaw-ranking-podium"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {podium.map((entry, idx) => {
            const medalStyles =
              idx === 0
                ? 'border-amber-300 bg-amber-50/70 text-amber-900'
                : idx === 1
                  ? 'border-slate-300 bg-slate-50 text-slate-900'
                  : 'border-orange-300 bg-orange-50/70 text-orange-950';
            const placeLabel =
              idx === 0 ? '1º Lugar' : idx === 1 ? '2º Lugar' : '3º Lugar';
            return (
              <div
                key={entry.partidaId}
                className={`border rounded-2xl p-4 space-y-2 ${medalStyles}`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold">
                    {idx === 0 ? (
                      <Trophy className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    ) : (
                      <Medal
                        className={`w-4 h-4 ${
                          idx === 1 ? 'text-slate-500' : 'text-orange-600'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{placeLabel}</span>
                  </span>
                  <span className="font-mono text-lg font-extrabold tabular-nums">
                    {formatPuzzleDuration(entry.tempoSegundos)}
                  </span>
                </div>
                <p className="font-display text-lg font-bold truncate">
                  {entry.jogadorNome}
                </p>
                <p className="text-xs opacity-80 truncate">
                  {entry.imagemNome} · {entry.linhas}×{entry.colunas} (
                  {formatPieceCount(entry.totalPecas)} peças) · {entry.dificuldade}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Carregando ranking...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              Nenhuma partida concluída encontrada com os filtros atuais.
            </p>
            <p className="text-xs text-slate-500">
              Complete um quebra-cabeça para registrar seu tempo no ranking!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Jogador</th>
                  <th className="py-3 px-4">Imagem</th>
                  <th className="py-3 px-4">Tema</th>
                  <th className="py-3 px-4">Grade / Peças</th>
                  <th className="py-3 px-4">Dificuldade</th>
                  <th className="py-3 px-4 text-right">Tempo</th>
                  <th className="py-3 px-4 text-right">Data / Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr
                    key={entry.partidaId}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 tabular-nums">
                      {entry.posicao}º
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-950">
                      {entry.jogadorNome}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{entry.imagemNome}</td>
                    <td className="py-3 px-4 text-slate-600">{entry.tema}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {entry.linhas}×{entry.colunas} ({formatPieceCount(entry.totalPecas)})
                    </td>
                    <td className="py-3 px-4 text-slate-700">{entry.dificuldade}</td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-700 text-right tabular-nums">
                      {formatPuzzleDuration(entry.tempoSegundos)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 text-right tabular-nums whitespace-nowrap">
                      {new Date(entry.dataConclusao).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
