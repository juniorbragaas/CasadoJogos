import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  Flag,
  Layers,
  Map as MapIcon,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  EnduranceBackdropStyle,
  EnduranceElementAnimationType,
  EnduranceElementCategory,
  EnduranceElementPosition,
  EnduranceElementSpec,
  EnduranceElementWeatherBehavior,
  EnduranceLightingMode,
  EndurancePlayerProfile,
  EnduranceScenarioElementPlacement,
  EnduranceScenarioSpec,
  EnduranceWeatherId,
} from '../../types/enduranceTypes';
import {
  ENDURANCE_ELEMENT_CATEGORY_LABELS,
  ENDURANCE_WEATHER_META,
} from '../../utils/enduranceCatalog';
import { processUploadedImageFile } from '../../services/enduranceStorage';

const BACKDROP_LABELS: Record<EnduranceBackdropStyle, string> = {
  montanhas: 'Montanhas',
  cidade: 'Rodovia Urbana / Skyline',
  floresta: 'Floresta Densa',
  deserto: 'Deserto & Cânions',
  praia: 'Praia & Mar Aberto',
  neve: 'Região Nevada / Alpes',
  circuito: 'Circuito Profissional',
  rural: 'Estrada Rural',
};

const LIGHTING_LABELS: Record<EnduranceLightingMode, string> = {
  dia: 'Dia Ensolarado',
  entardecer: 'Pôr do Sol',
  noite: 'Noite / Holofotes',
  nublado: 'Nublado / Neblina',
};

const ANIMATION_TYPE_LABELS: Record<EnduranceElementAnimationType, string> = {
  sway: 'Balanço ao Vento',
  traffic_light: 'Semáforo (Verde/Amarelo/Vermelho)',
  hop: 'Salto / Travessia',
  fly_across: 'Voo Horizontal',
  drift_sky: 'Deslocamento no Céu',
  wave_flag: 'Ondulação de Bandeira',
  shimmer: 'Reflexo / Brilho',
  fall: 'Queda Contínua',
  spritesheet: 'Spritesheet por Quadros',
  static: 'Estático',
};

const POSITION_LABELS: Record<EnduranceElementPosition, string> = {
  left: 'Esquerda da Pista',
  right: 'Direita da Pista',
  both: 'Ambos os Lados',
  sky: 'Céu / Horizonte',
  road: 'Sobre a Pista',
};

const WEATHER_BEHAVIOR_LABELS: Record<EnduranceElementWeatherBehavior, string> = {
  sempre: 'Sempre Visível',
  vento_forte_chuva: 'Acelera na Chuva/Vento',
  apenas_chuva: 'Apenas na Chuva',
  apenas_neve: 'Apenas na Neve',
  calmo_sol: 'Mais Ativo no Sol',
};

function ScenarioMiniPreview({ scenario }: { scenario: EnduranceScenarioSpec }) {
  return (
    <div
      className="relative w-full h-28 rounded-xl overflow-hidden border border-slate-700/80"
      style={{
        background: `linear-gradient(180deg, ${scenario.skyTopColor} 0%, ${scenario.skyBottomColor} 52%, ${scenario.groundColor} 52%, ${scenario.groundAltColor} 100%)`,
      }}
    >
      {scenario.customSkyDataUrl && (
        <img
          src={scenario.customSkyDataUrl}
          alt=""
          className="absolute inset-x-0 top-0 h-[52%] w-full object-cover opacity-85"
        />
      )}
      {scenario.customBgDataUrl && (
        <img
          src={scenario.customBgDataUrl}
          alt=""
          className="absolute inset-x-0 top-[26%] h-[28%] w-full object-cover opacity-80"
        />
      )}
      {/* Perspective road / water strip */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[66%] h-[48%]"
        style={{
          backgroundColor: scenario.shoulderColor,
          clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)',
        }}
      />
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[56%] h-[48%]"
        style={{
          backgroundColor: scenario.roadColor,
          clipPath: 'polygon(41% 0, 59% 0, 100% 100%, 0 100%)',
        }}
      />
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[4%] h-[48%]"
        style={{
          backgroundColor: scenario.laneColor,
          clipPath: 'polygon(35% 0, 65% 0, 100% 100%, 0 100%)',
          opacity: 0.85,
        }}
      />
      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-bold text-slate-100">
        {scenario.isWaterTrack ? 'Pista Aquática' : BACKDROP_LABELS[scenario.backdropStyle]}
      </div>
      <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-bold text-amber-300">
        {ENDURANCE_WEATHER_META[scenario.defaultWeather].shortLabel}
      </div>
    </div>
  );
}

interface TracksScreenProps {
  profile: EndurancePlayerProfile;
  scenarios: EnduranceScenarioSpec[];
  onSelectScenario: (scenario: EnduranceScenarioSpec, startImmediately: boolean) => void;
  onOpenEditor: (scenarioId?: string) => void;
  onBack: () => void;
}

export function EnduranceTracksScreen({
  profile,
  scenarios,
  onSelectScenario,
  onOpenEditor,
  onBack,
}: TracksScreenProps) {
  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-tracks"
    >
      <div className="max-w-6xl mx-auto">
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
                ESCOLHER PISTA
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                8 cenários oficiais + suas pistas criadas no Editor de Cenários.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenEditor()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Nova Pista
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map((sc) => {
            const selected = profile.selectedScenarioId === sc.id;
            return (
              <div
                key={sc.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                  selected
                    ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-400/40'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div>
                  <ScenarioMiniPreview scenario={sc} />
                  <div className="flex items-center justify-between gap-2 mt-3">
                    <h2 className="font-display font-black text-lg text-white truncate">
                      {sc.name}
                    </h2>
                    {sc.isCustom && (
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {sc.description}
                  </p>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-[11px] font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2 border border-slate-800">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Curvas</span>
                      {Math.round(sc.curveIntensity * 100)}%
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Relevo</span>
                      {Math.round(sc.hillIntensity * 100)}%
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Elementos</span>
                      {sc.elements.length}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => onSelectScenario(sc, true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    Correr Aqui
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectScenario(sc, false)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      selected
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {selected ? 'Ativa' : 'Selecionar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEditor(sc.id)}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
                    title="Editar ou clonar pista"
                  >
                    Editar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ScenarioEditorProps {
  scenarios: EnduranceScenarioSpec[];
  elementsCatalog: EnduranceElementSpec[];
  initialScenarioId?: string;
  onSaveScenario: (sc: EnduranceScenarioSpec) => void;
  onDeleteScenario: (id: string) => void;
  onRaceScenario: (sc: EnduranceScenarioSpec) => void;
  onBack: () => void;
}

export function EnduranceScenarioEditorScreen({
  scenarios,
  elementsCatalog,
  initialScenarioId,
  onSaveScenario,
  onDeleteScenario,
  onRaceScenario,
  onBack,
}: ScenarioEditorProps) {
  const createBlankScenario = (): EnduranceScenarioSpec => ({
    id: `custom-track-${Date.now()}`,
    name: 'Minha Estrada Endurance',
    description: 'Cenário personalizado criado no editor modular.',
    backdropStyle: 'montanhas',
    defaultWeather: 'sol',
    lighting: 'entardecer',
    skyTopColor: '#0F172A',
    skyBottomColor: '#EA580C',
    horizonColor: '#FDBA74',
    roadColor: '#334155',
    roadAltColor: '#1E293B',
    laneColor: '#FACC15',
    shoulderColor: '#DC2626',
    shoulderAltColor: '#F8FAFC',
    groundColor: '#166534',
    groundAltColor: '#14532D',
    vegetationColor: '#15803D',
    curveIntensity: 1.0,
    hillIntensity: 0.65,
    isWaterTrack: false,
    elements: [
      { elementId: 'el-tree', density: 1.1, scale: 1.0, side: 'both' },
      { elementId: 'el-sign', density: 0.7, scale: 1.0, side: 'right' },
      { elementId: 'el-cloud', density: 0.9, scale: 1.1, side: 'sky' },
    ],
    isCustom: true,
  });

  const initial = initialScenarioId
    ? scenarios.find((s) => s.id === initialScenarioId)
    : undefined;

  const [draft, setDraft] = useState<EnduranceScenarioSpec>(() =>
    initial
      ? initial.isCustom
        ? { ...initial, elements: initial.elements.map((e) => ({ ...e })) }
        : {
            ...initial,
            id: `custom-track-${Date.now()}`,
            name: `${initial.name} (Editada)`,
            elements: initial.elements.map((e) => ({ ...e })),
            isCustom: true,
          }
      : createBlankScenario()
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const customScenarios = scenarios.filter((s) => s.isCustom);

  const handleImageUpload = async (
    field: 'customBgDataUrl' | 'customSkyDataUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadErr(null);
    try {
      const dataUrl = await processUploadedImageFile(file, 960, 420, false);
      setDraft((prev) => ({ ...prev, [field]: dataUrl }));
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    }
  };

  const toggleElementPlacement = (el: EnduranceElementSpec) => {
    setDraft((prev) => {
      const exists = prev.elements.some((p) => p.elementId === el.id);
      if (exists) {
        return {
          ...prev,
          elements: prev.elements.filter((p) => p.elementId !== el.id),
        };
      }
      const next: EnduranceScenarioElementPlacement = {
        elementId: el.id,
        density: 1.0,
        scale: el.scale,
        side: el.position,
      };
      return { ...prev, elements: [...prev.elements, next] };
    });
  };

  const updatePlacement = (
    elementId: string,
    patch: Partial<EnduranceScenarioElementPlacement>
  ) => {
    setDraft((prev) => ({
      ...prev,
      elements: prev.elements.map((p) =>
        p.elementId === elementId ? { ...p, ...patch } : p
      ),
    }));
  };

  const handleSave = () => {
    const clean: EnduranceScenarioSpec = {
      ...draft,
      name: draft.name.trim() || 'Pista Personalizada',
      isCustom: true,
    };
    onSaveScenario(clean);
    setFeedback(`Cenário "${clean.name}" salvo com sucesso!`);
    setTimeout(() => setFeedback(null), 2600);
  };

  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-scenario-editor"
    >
      <div className="max-w-6xl mx-auto">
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
                EDITOR DE CENÁRIOS
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Crie pistas com fundo personalizado, céu, cores, curvas, relevo e elementos animados.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDraft(createBlankScenario())}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Cenário
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Editor form */}
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nome do Cenário
                  </label>
                  <input
                    type="text"
                    maxLength={36}
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Silhueta de Horizonte
                  </label>
                  <select
                    value={draft.backdropStyle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        backdropStyle: e.target.value as EnduranceBackdropStyle,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
                  >
                    {(Object.keys(BACKDROP_LABELS) as EnduranceBackdropStyle[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {BACKDROP_LABELS[k]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Descrição da Pista
                </label>
                <input
                  type="text"
                  maxLength={90}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Iluminação
                  </label>
                  <select
                    value={draft.lighting}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        lighting: e.target.value as EnduranceLightingMode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
                  >
                    {(Object.keys(LIGHTING_LABELS) as EnduranceLightingMode[]).map(
                      (l) => (
                        <option key={l} value={l}>
                          {LIGHTING_LABELS[l]}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Clima Padrão
                  </label>
                  <select
                    value={draft.defaultWeather}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        defaultWeather: e.target.value as EnduranceWeatherId,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
                  >
                    {(['sol', 'chuva', 'neve'] as EnduranceWeatherId[]).map((w) => (
                      <option key={w} value={w}>
                        {ENDURANCE_WEATHER_META[w].label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer self-end h-[38px]">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isWaterTrack)}
                    onChange={(e) =>
                      setDraft({ ...draft, isWaterTrack: e.target.checked })
                    }
                    className="accent-sky-400"
                  />
                  <span className="text-xs font-bold text-sky-300">
                    Pista Aquática (Jetski)
                  </span>
                </label>
              </div>

              {/* Uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-600 text-xs font-bold text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    Upload Imagem de Céu
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload('customSkyDataUrl', e.target.files?.[0])
                      }
                    />
                  </label>
                  {draft.customSkyDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, customSkyDataUrl: undefined })
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-800 text-xs font-bold text-red-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-600 text-xs font-bold text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    Upload Fundo / Horizonte
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload('customBgDataUrl', e.target.files?.[0])
                      }
                    />
                  </label>
                  {draft.customBgDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, customBgDataUrl: undefined })
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-800 text-xs font-bold text-red-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>
              {uploadErr && <p className="text-xs text-red-400">{uploadErr}</p>}

              {/* Color palette pickers */}
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2">
                  Cores do Céu, Pista, Zebras e Vegetação
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['skyTopColor', 'Céu Topo'],
                      ['skyBottomColor', 'Céu Horizonte'],
                      ['roadColor', 'Pista'],
                      ['laneColor', 'Faixa Central'],
                      ['shoulderColor', 'Zebra / Borda'],
                      ['groundColor', 'Terreno'],
                      ['groundAltColor', 'Terreno Alt.'],
                      ['vegetationColor', 'Vegetação'],
                    ] as const
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-bold text-slate-300 cursor-pointer"
                    >
                      <input
                        type="color"
                        value={draft[field]}
                        onChange={(e) =>
                          setDraft({ ...draft, [field]: e.target.value })
                        }
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <span className="truncate">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Curve & Hill sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-slate-300">Intensidade das Curvas</span>
                    <span className="font-mono font-bold text-amber-400">
                      {Math.round(draft.curveIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={1.6}
                    step={0.05}
                    value={draft.curveIntensity}
                    onChange={(e) =>
                      setDraft({ ...draft, curveIntensity: Number(e.target.value) })
                    }
                    className="w-full accent-red-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-slate-300">Subidas e Descidas</span>
                    <span className="font-mono font-bold text-amber-400">
                      {Math.round(draft.hillIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.2}
                    step={0.05}
                    value={draft.hillIntensity}
                    onChange={(e) =>
                      setDraft({ ...draft, hillIntensity: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </section>

            {/* Elements placement selector */}
            <section className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  Elementos Animados no Cenário ({draft.elements.length} ativos)
                </h2>
                <span className="text-[11px] text-slate-400">
                  Clique para ativar e ajuste densidade/escala
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                {elementsCatalog.map((el) => {
                  const active = draft.elements.some((p) => p.elementId === el.id);
                  return (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => toggleElementPlacement(el)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-red-600/20 border-red-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: el.accentColor }}
                      />
                      <span className="truncate flex-1">{el.name}</span>
                      {active && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {draft.elements.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {draft.elements.map((pl) => {
                    const spec = elementsCatalog.find((e) => e.id === pl.elementId);
                    if (!spec) return null;
                    return (
                      <div
                        key={pl.elementId}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div className="sm:col-span-3 font-bold text-white truncate">
                          {spec.name}
                        </div>
                        <div className="sm:col-span-3">
                          <select
                            value={pl.side}
                            onChange={(e) =>
                              updatePlacement(pl.elementId, {
                                side: e.target.value as EnduranceElementPosition,
                              })
                            }
                            className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                          >
                            {(Object.keys(POSITION_LABELS) as EnduranceElementPosition[]).map(
                              (pos) => (
                                <option key={pos} value={pos}>
                                  {POSITION_LABELS[pos]}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400">Dens.</span>
                          <input
                            type="range"
                            min={0.2}
                            max={2.2}
                            step={0.1}
                            value={pl.density}
                            onChange={(e) =>
                              updatePlacement(pl.elementId, {
                                density: Number(e.target.value),
                              })
                            }
                            className="w-full accent-red-500"
                          />
                        </div>
                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400">Tam.</span>
                          <input
                            type="range"
                            min={0.5}
                            max={1.8}
                            step={0.1}
                            value={pl.scale}
                            onChange={(e) =>
                              updatePlacement(pl.elementId, {
                                scale: Number(e.target.value),
                              })
                            }
                            className="w-full accent-amber-400"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {feedback && (
              <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/40 px-4 py-2.5 text-xs font-bold text-emerald-300">
                {feedback}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Salvar Cenário
              </button>
              <button
                type="button"
                onClick={() => {
                  const clean: EnduranceScenarioSpec = {
                    ...draft,
                    name: draft.name.trim() || 'Pista Personalizada',
                    isCustom: true,
                  };
                  onSaveScenario(clean);
                  onRaceScenario(clean);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                Salvar e Testar na Pista
              </button>
            </div>
          </div>

          {/* Right column: Live preview + saved custom scenarios */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
                <MapIcon className="w-4 h-4" />
                Prévia do Cenário
              </div>
              <ScenarioMiniPreview scenario={draft} />
              <div className="mt-3">
                <div className="font-display font-black text-lg text-white">
                  {draft.name || 'Sem nome'}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{draft.description}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3">
                <Compass className="w-4 h-4 text-red-400" />
                Cenários Personalizados ({customScenarios.length})
              </div>
              {customScenarios.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhum cenário personalizado salvo ainda.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {customScenarios.map((cs) => (
                    <div
                      key={cs.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...cs,
                            elements: cs.elements.map((e) => ({ ...e })),
                          })
                        }
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-white truncate">
                          {cs.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {BACKDROP_LABELS[cs.backdropStyle]} · {cs.elements.length} elementos
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(cs.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/50 cursor-pointer"
                        title="Excluir cenário"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ElementLibraryProps {
  elements: EnduranceElementSpec[];
  onSaveElement: (el: EnduranceElementSpec) => void;
  onDeleteElement: (id: string) => void;
  onBack: () => void;
}

export function EnduranceElementLibraryScreen({
  elements,
  onSaveElement,
  onDeleteElement,
  onBack,
}: ElementLibraryProps) {
  const [activeCategory, setActiveCategory] = useState<
    EnduranceElementCategory | 'todos'
  >('todos');

  const createBlankElement = (): EnduranceElementSpec => ({
    id: `custom-el-${Date.now()}`,
    name: 'Novo Elemento Animado',
    category: 'estruturas',
    builtInKind: 'custom',
    animationType: 'sway',
    animationSpeed: 1.0,
    position: 'both',
    scale: 1.0,
    frequency: 0.6,
    movementSpeed: 0,
    weatherBehavior: 'sempre',
    accentColor: '#F59E0B',
    isSpritesheet: false,
    spriteFrames: 4,
    isCustom: true,
  });

  const [draft, setDraft] = useState<EnduranceElementSpec>(createBlankElement);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const visibleElements =
    activeCategory === 'todos'
      ? elements
      : elements.filter((e) => e.category === activeCategory);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadErr(null);
    try {
      const dataUrl = await processUploadedImageFile(file, 640, 260, true);
      setDraft((prev) => ({
        ...prev,
        builtInKind: 'custom',
        customImageDataUrl: dataUrl,
      }));
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    }
  };

  const handleSave = () => {
    const clean: EnduranceElementSpec = {
      ...draft,
      name: draft.name.trim() || 'Elemento Personalizado',
      isCustom: true,
    };
    onSaveElement(clean);
    setFeedback(`Elemento "${clean.name}" salvo na biblioteca!`);
    setTimeout(() => setFeedback(null), 2600);
  };

  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-element-library"
    >
      <div className="max-w-6xl mx-auto">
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
                BIBLIOTECA DE ELEMENTOS
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                16 elementos animados nativos + editor para sprites e spritesheets reutilizáveis nos cenários.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDraft(createBlankElement())}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Elemento
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Catalog browser */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCategory('todos')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  activeCategory === 'todos'
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                Todos ({elements.length})
              </button>
              {(
                Object.keys(
                  ENDURANCE_ELEMENT_CATEGORY_LABELS
                ) as EnduranceElementCategory[]
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  {ENDURANCE_ELEMENT_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleElements.map((el) => (
                <div
                  key={el.id}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex items-start gap-3"
                >
                  <div
                    className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center border border-slate-700 overflow-hidden"
                    style={{ backgroundColor: `${el.accentColor}22` }}
                  >
                    {el.customImageDataUrl ? (
                      <img
                        src={el.customImageDataUrl}
                        alt={el.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Sparkles
                        className="w-5 h-5"
                        style={{ color: el.accentColor }}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-sm font-extrabold text-white truncate">
                        {el.name}
                      </h3>
                      {el.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteElement(el.id)}
                          className="p-1 rounded text-slate-400 hover:text-red-400 cursor-pointer"
                          title="Excluir elemento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] text-amber-300/90 font-semibold">
                      {ENDURANCE_ELEMENT_CATEGORY_LABELS[el.category]} ·{' '}
                      {POSITION_LABELS[el.position]}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {ANIMATION_TYPE_LABELS[el.animationType]} ·{' '}
                      {WEATHER_BEHAVIOR_LABELS[el.weatherBehavior]}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft(
                          el.isCustom
                            ? { ...el }
                            : {
                                ...el,
                                id: `custom-el-${Date.now()}`,
                                name: `${el.name} (Cópia)`,
                                isCustom: true,
                              }
                        )
                      }
                      className="mt-2 text-[11px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                    >
                      {el.isCustom ? 'Editar elemento' : 'Duplicar e personalizar'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Element Editor */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-4 h-fit">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Layers className="w-4 h-4" />
              Editor de Elemento Animado
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Nome do Elemento
              </label>
              <input
                type="text"
                maxLength={32}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Categoria
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      category: e.target.value as EnduranceElementCategory,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
                >
                  {(
                    Object.keys(
                      ENDURANCE_ELEMENT_CATEGORY_LABELS
                    ) as EnduranceElementCategory[]
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {ENDURANCE_ELEMENT_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Posição
                </label>
                <select
                  value={draft.position}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      position: e.target.value as EnduranceElementPosition,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
                >
                  {(Object.keys(POSITION_LABELS) as EnduranceElementPosition[]).map(
                    (p) => (
                      <option key={p} value={p}>
                        {POSITION_LABELS[p]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Tipo de Animação
              </label>
              <select
                value={draft.animationType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    animationType: e.target.value as EnduranceElementAnimationType,
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
              >
                {(
                  Object.keys(ANIMATION_TYPE_LABELS) as EnduranceElementAnimationType[]
                ).map((a) => (
                  <option key={a} value={a}>
                    {ANIMATION_TYPE_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Comportamento Climático
              </label>
              <select
                value={draft.weatherBehavior}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    weatherBehavior: e.target.value as EnduranceElementWeatherBehavior,
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold"
              >
                {(
                  Object.keys(
                    WEATHER_BEHAVIOR_LABELS
                  ) as EnduranceElementWeatherBehavior[]
                ).map((wb) => (
                  <option key={wb} value={wb}>
                    {WEATHER_BEHAVIOR_LABELS[wb]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Upload de Imagem ou Spritesheet (PNG/JPG/WEBP)
              </label>
              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-600 text-xs font-bold text-slate-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  Enviar Imagem / Spritesheet
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0])}
                  />
                </label>
                {draft.customImageDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, customImageDataUrl: undefined })
                    }
                    className="px-2.5 py-2 rounded-xl bg-slate-800 text-xs font-bold text-red-300 cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </div>
              {uploadErr && <p className="text-xs text-red-400 mt-1">{uploadErr}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.isSpritesheet)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      isSpritesheet: e.target.checked,
                      animationType: e.target.checked
                        ? 'spritesheet'
                        : draft.animationType,
                    })
                  }
                  className="accent-amber-400"
                />
                É Spritesheet
              </label>
              {draft.isSpritesheet && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-0.5">
                    Quadros (Frames)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={16}
                    value={draft.spriteFrames ?? 4}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        spriteFrames: Math.max(
                          2,
                          Math.min(16, Number(e.target.value) || 2)
                        ),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400 font-bold">Vel. Animação</span>
                  <span className="font-mono text-amber-400">
                    {draft.animationSpeed.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={3}
                  step={0.1}
                  value={draft.animationSpeed}
                  onChange={(e) =>
                    setDraft({ ...draft, animationSpeed: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400 font-bold">Escala</span>
                  <span className="font-mono text-amber-400">
                    {draft.scale.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={draft.scale}
                  onChange={(e) =>
                    setDraft({ ...draft, scale: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400 font-bold">Frequência</span>
                  <span className="font-mono text-amber-400">
                    {Math.round(draft.frequency * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={draft.frequency}
                  onChange={(e) =>
                    setDraft({ ...draft, frequency: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-400 font-bold">Deslocamento</span>
                  <span className="font-mono text-amber-400">
                    {draft.movementSpeed.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={draft.movementSpeed}
                  onChange={(e) =>
                    setDraft({ ...draft, movementSpeed: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-bold text-slate-300">
              <input
                type="color"
                value={draft.accentColor}
                onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                className="w-7 h-7 rounded bg-transparent border-0 cursor-pointer"
              />
              Cor de destaque do elemento
            </label>

            {feedback && (
              <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/40 px-3 py-2 text-xs font-bold text-emerald-300">
                {feedback}
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Salvar Elemento na Biblioteca
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
