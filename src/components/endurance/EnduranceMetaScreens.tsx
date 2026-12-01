import { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  CloudRain,
  CloudSnow,
  Cog,
  Flame,
  Gamepad2,
  History,
  Medal,
  Sun,
  Trash2,
  Trophy,
  Volume2,
} from 'lucide-react';
import {
  EnduranceControlMode,
  EnduranceDifficulty,
  EnduranceModalityId,
  EnduranceQuality,
  EnduranceRaceRecord,
  EnduranceSettings,
  EnduranceSpaceAction,
} from '../../types/enduranceTypes';
import {
  DEFAULT_ENDURANCE_MODALITIES,
  ENDURANCE_WEATHER_META,
} from '../../utils/enduranceCatalog';
import {
  formatRaceClock,
  sortEnduranceRanking,
} from '../../utils/endurancePhysics';
import { EnduranceAvatarIcon } from './EnduranceIcons';

interface SettingsProps {
  settings: EnduranceSettings;
  onUpdateSettings: (patch: Partial<EnduranceSettings>) => void;
  onBack: () => void;
}

export function EnduranceSettingsScreen({
  settings,
  onUpdateSettings,
  onBack,
}: SettingsProps) {
  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-settings"
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
              CONFIGURAÇÕES
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Ajuste áudio, gráficos, câmbio, controles e sensibilidade de direção.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Audio */}
          <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Volume2 className="w-4 h-4" />
              Áudio & Motor
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-slate-300">Volume da Música</span>
                <span className="font-mono text-amber-400">{settings.musicVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.musicVolume}
                onChange={(e) =>
                  onUpdateSettings({ musicVolume: Number(e.target.value) })
                }
                className="w-full accent-red-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-slate-300">Volume dos Efeitos</span>
                <span className="font-mono text-amber-400">{settings.sfxVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.sfxVolume}
                onChange={(e) =>
                  onUpdateSettings({ sfxVolume: Number(e.target.value) })
                }
                className="w-full accent-red-500"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span className="text-xs font-bold text-slate-200">
                Som Dinâmico do Motor & Derrapagem
              </span>
              <input
                type="checkbox"
                checked={settings.engineSoundEnabled}
                onChange={(e) =>
                  onUpdateSettings({ engineSoundEnabled: e.target.checked })
                }
                className="accent-red-500 w-4 h-4"
              />
            </label>
          </section>

          {/* Visuals & Climate */}
          <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Cog className="w-4 h-4" />
              Gráficos & Clima
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">
                Qualidade Gráfica
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['baixa', 'Baixa'],
                    ['media', 'Média'],
                    ['alta', 'Alta'],
                  ] as [EnduranceQuality, string][]
                ).map(([q, label]) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: q })}
                    className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span className="text-xs font-bold text-slate-200">
                Efeitos Climáticos Dinâmicos (Chuva / Neve)
              </span>
              <input
                type="checkbox"
                checked={settings.weatherEffectsEnabled}
                onChange={(e) =>
                  onUpdateSettings({ weatherEffectsEnabled: e.target.checked })
                }
                className="accent-sky-400 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <span className="text-xs font-bold text-slate-200">
                Indicador de Combustível no Painel
              </span>
              <input
                type="checkbox"
                checked={settings.fuelGaugeEnabled}
                onChange={(e) =>
                  onUpdateSettings({ fuelGaugeEnabled: e.target.checked })
                }
                className="accent-amber-400 w-4 h-4"
              />
            </label>
          </section>

          {/* Controls */}
          <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Gamepad2 className="w-4 h-4" />
              Controles & Ação Especial
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">
                Modo de Controle
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['teclado', 'Teclado'],
                    ['toque', 'Toque'],
                    ['ambos', 'Ambos'],
                  ] as [EnduranceControlMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ controlMode: mode })}
                    className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                      settings.controlMode === mode
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Função da Tecla Espaço
              </label>
              <select
                value={settings.spaceAction}
                onChange={(e) =>
                  onUpdateSettings({
                    spaceAction: e.target.value as EnduranceSpaceAction,
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
              >
                <option value="freio_especial">Freio Especial / Controle de Derrapagem</option>
                <option value="turbo_retomada">Retomada / Nitro Curto</option>
                <option value="buzina_alerta">Buzina / Alerta Sonoro</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-slate-300">
                  Sensibilidade da Direção
                </span>
                <span className="font-mono text-amber-400">
                  {settings.steeringSensitivity.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={settings.steeringSensitivity}
                onChange={(e) =>
                  onUpdateSettings({
                    steeringSensitivity: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-400"
              />
            </div>
          </section>

          {/* Gameplay & Gearbox */}
          <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Flame className="w-4 h-4" />
              Câmbio & Dificuldade
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">
                Nível de Dificuldade (Tráfego e Checkpoints)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['facil', 'Fácil'],
                    ['normal', 'Normal'],
                    ['dificil', 'Difícil'],
                  ] as [EnduranceDifficulty, string][]
                ).map(([diff, label]) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onUpdateSettings({ difficulty: diff })}
                    className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                      settings.difficulty === diff
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">
                Transmissão (6 Marchas + Neutro)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ autoTransmission: true })}
                  className={`py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    settings.autoTransmission
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Automático
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ autoTransmission: false })}
                  className={`py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    !settings.autoTransmission
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Manual (Teclas Q / E)
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                No modo manual, use Q para reduzir e E para subir marchas (ou os botões no painel).
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

interface RankingProps {
  records: EnduranceRaceRecord[];
  onStartRace: () => void;
  onBack: () => void;
}

export function EnduranceRankingScreen({
  records,
  onStartRace,
  onBack,
}: RankingProps) {
  const [modalityFilter, setModalityFilter] = useState<EnduranceModalityId | 'todas'>(
    'todas'
  );

  const filtered =
    modalityFilter === 'todas'
      ? records
      : records.filter((r) => r.modalityId === modalityFilter);
  const ranked = sortEnduranceRanking(filtered);

  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-ranking"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
                RANKING ENDURANCE
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Classificação ordenada exclusivamente pelo maior tempo de corrida (1 segundo = 1 ponto).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartRace}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs sm:text-sm cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            Bater Recorde
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          <button
            type="button"
            onClick={() => setModalityFilter('todas')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
              modalityFilter === 'todas'
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}
          >
            Todas ({records.length})
          </button>
          {DEFAULT_ENDURANCE_MODALITIES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => setModalityFilter(mod.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                modalityFilter === mod.id
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              {mod.name}
            </button>
          ))}
        </div>

        {ranked.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-10 text-center">
            <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-3 opacity-80" />
            <h2 className="font-display font-black text-lg text-white">
              Nenhum recorde registrado ainda
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 mb-4">
              Complete uma corrida para estrear no topo do ranking por tempo de resistência.
            </p>
            <button
              type="button"
              onClick={onStartRace}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm cursor-pointer"
            >
              Iniciar Primeira Corrida
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-900/95 border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Piloto</th>
                    <th className="px-4 py-3">Modalidade & Veículo</th>
                    <th className="px-4 py-3">Pista & Clima</th>
                    <th className="px-4 py-3 text-right">Tempo Total</th>
                    <th className="px-4 py-3 text-right">Pontuação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {ranked.map((rec, idx) => (
                    <tr
                      key={rec.id}
                      className={idx === 0 ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'}
                    >
                      <td className="px-4 py-3 font-mono font-black">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Medal className="w-4 h-4" /> 1
                          </span>
                        ) : (
                          <span className="text-slate-400">{idx + 1}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <EnduranceAvatarIcon
                            avatarId={rec.avatarId}
                            customAvatarDataUrl={rec.customAvatarDataUrl}
                            size={30}
                          />
                          <span className="font-bold text-white">{rec.playerName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: rec.vehicleColor }}
                          />
                          <div>
                            <div className="font-bold text-slate-100">
                              {rec.vehicleName}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {rec.modalityName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-200">
                          {rec.scenarioName}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          {rec.weather === 'sol' && (
                            <Sun className="w-3 h-3 text-amber-400" />
                          )}
                          {rec.weather === 'chuva' && (
                            <CloudRain className="w-3 h-3 text-sky-400" />
                          )}
                          {rec.weather === 'neve' && (
                            <CloudSnow className="w-3 h-3 text-slate-200" />
                          )}
                          {ENDURANCE_WEATHER_META[rec.weather].shortLabel}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-100 tabular-nums">
                        {formatRaceClock(rec.elapsedSeconds)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-amber-400 tabular-nums">
                        {rec.score} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface HistoryProps {
  records: EnduranceRaceRecord[];
  onClearHistory: () => void;
  onBack: () => void;
}

export function EnduranceHistoryScreen({
  records,
  onClearHistory,
  onBack,
}: HistoryProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-history"
    >
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
                HISTÓRICO DE CORRIDAS
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Registro completo das suas provas mais recentes.
              </p>
            </div>
          </div>

          {records.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Confirmar Limpeza
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-red-950/70 border border-slate-700 text-xs font-bold text-slate-300 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpar Histórico
                </button>
              )}
            </div>
          )}
        </div>

        {records.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-10 text-center">
            <History className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <p className="text-sm text-slate-400">
              Nenhuma corrida registrada ainda. Inicie uma prova para acompanhar seu histórico.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl bg-slate-900/95 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EnduranceAvatarIcon
                    avatarId={rec.avatarId}
                    customAvatarDataUrl={rec.customAvatarDataUrl}
                    size={38}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-black text-base text-white">
                        {rec.playerName}
                      </span>
                      <span className="text-xs font-bold text-amber-400">
                        {rec.modalityName}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {rec.vehicleName} · {rec.scenarioName}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap gap-3">
                      <span>{new Date(rec.playedAt).toLocaleString('pt-BR')}</span>
                      <span>Checkpoints: {rec.checkpointsReached}</span>
                      <span>Ultrapassagens: {rec.overtakes}</span>
                      <span>Colisões: {rec.collisions}</span>
                      <span>Pico: {Math.round(rec.topSpeedKmh)} KM/H</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 text-xs font-mono text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatRaceClock(rec.elapsedSeconds)}
                    </div>
                    <div className="font-mono font-black text-base text-amber-400 tabular-nums">
                      {rec.score} pts
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
