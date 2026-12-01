import { useState } from 'react';
import {
  ArrowLeft,
  Car,
  Check,
  CloudRain,
  CloudSnow,
  Compass,
  Flag,
  Gauge,
  Palette,
  Play,
  Plus,
  Save,
  Sliders,
  Sun,
  Trash2,
  Upload,
  Waves,
  Wrench,
} from 'lucide-react';
import {
  EnduranceModalityId,
  EndurancePlayerProfile,
  EnduranceScenarioSpec,
  EnduranceVehicleSpec,
  EnduranceVehicleVisualKind,
  EnduranceWeatherId,
} from '../../types/enduranceTypes';
import {
  DEFAULT_ENDURANCE_MODALITIES,
  ENDURANCE_AVATARS,
  ENDURANCE_PAINT_COLORS,
  ENDURANCE_WEATHER_META,
  getModalityById,
} from '../../utils/enduranceCatalog';
import { getRivalColorPalette } from '../../utils/endurancePhysics';
import { processUploadedImageFile } from '../../services/enduranceStorage';
import { EnduranceAvatarIcon, EnduranceVehiclePreview } from './EnduranceIcons';

const VISUAL_KIND_LABELS: Record<EnduranceVehicleVisualKind, string> = {
  gt_coupe: 'Esportivo GT',
  enduro_retro: 'Enduro Clássico',
  superbike: 'Superbike',
  cafe_racer: 'Moto Naked',
  kart_pro: 'Kart Pro',
  kart_shifter: 'Kart Shifter',
  jetski_turbo: 'Jetski Turbo',
  jetski_gp: 'Jetski GP',
  custom_sprite: 'Sprite Personalizado',
};

function StatBar({
  label,
  value,
  max = 100,
  displayText,
  color = 'bg-red-500',
}: {
  label: string;
  value: number;
  max?: number;
  displayText?: string;
  color?: string;
}) {
  const pct = Math.max(4, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-slate-400 font-medium">{label}</span>
        <span className="font-mono font-bold text-slate-100 tabular-nums">
          {displayText ?? value}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-200`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

interface SetupProps {
  profile: EndurancePlayerProfile;
  vehicles: EnduranceVehicleSpec[];
  scenarios: EnduranceScenarioSpec[];
  onUpdateProfile: (patch: Partial<EndurancePlayerProfile>) => void;
  onStartRace: () => void;
  onOpenGarage: () => void;
  onBack: () => void;
}

export function EnduranceSetupScreen({
  profile,
  vehicles,
  scenarios,
  onUpdateProfile,
  onStartRace,
  onOpenGarage,
  onBack,
}: SetupProps) {
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const modalityVehicles = vehicles.filter(
    (v) => v.modalityId === profile.selectedModalityId
  );
  const selectedVehicle =
    modalityVehicles.find((v) => v.id === profile.selectedVehicleId) ??
    modalityVehicles[0] ??
    vehicles[0];
  const selectedScenario =
    scenarios.find((s) => s.id === profile.selectedScenarioId) ?? scenarios[0];
  const rivalColors = getRivalColorPalette(profile.selectedVehicleColor).slice(0, 4);

  const handleModalityChange = (modId: EnduranceModalityId) => {
    const firstVeh = vehicles.find((v) => v.modalityId === modId) ?? vehicles[0];
    const matchingTrack =
      modId === 'jetski'
        ? scenarios.find((s) => s.isWaterTrack) ?? scenarios[0]
        : scenarios.find((s) => s.recommendedModality === modId) ??
          scenarios.find((s) => !s.isWaterTrack) ??
          scenarios[0];
    onUpdateProfile({
      selectedModalityId: modId,
      selectedVehicleId: firstVeh.id,
      selectedVehicleColor: firstVeh.defaultColor,
      selectedScenarioId: matchingTrack.id,
      selectedWeather: matchingTrack.defaultWeather,
    });
  };

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadErr(null);
    try {
      const dataUrl = await processUploadedImageFile(file, 160, 160, true);
      onUpdateProfile({ customAvatarDataUrl: dataUrl });
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Erro ao enviar avatar.');
    }
  };

  return (
    <div className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-white">
                PREPARAR CORRIDA
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Suas preferências ficam salvas automaticamente para a próxima largada.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGarage}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-bold text-amber-300 transition-colors cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            Abrir Garagem
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left column: Player ID + Modality + Weather */}
          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-4">
                1. Identificação do Piloto
              </h2>
              <div className="flex items-center gap-3 mb-4">
                <EnduranceAvatarIcon
                  avatarId={profile.avatarId}
                  customAvatarDataUrl={profile.customAvatarDataUrl}
                  size={52}
                  className="ring-2 ring-red-500/70 rounded-full"
                />
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="endurance-player-name"
                    className="block text-xs font-bold text-slate-300 mb-1"
                  >
                    Nome do Jogador
                  </label>
                  <input
                    id="endurance-player-name"
                    type="text"
                    maxLength={24}
                    value={profile.name}
                    onChange={(e) => onUpdateProfile({ name: e.target.value })}
                    placeholder="Ex: Ayrton"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 mb-3">
                {ENDURANCE_AVATARS.map((av) => {
                  const active =
                    !profile.customAvatarDataUrl && profile.avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          avatarId: av.id,
                          customAvatarDataUrl: undefined,
                        })
                      }
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-red-600/20 border-red-500 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <EnduranceAvatarIcon avatarId={av.id} size={28} />
                      <span className="truncate max-w-full">{av.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-700 text-xs font-bold text-slate-300 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  Enviar Avatar (PNG/JPG/WEBP)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                  />
                </label>
                {profile.customAvatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ customAvatarDataUrl: undefined })}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-950 text-xs font-bold text-slate-300 hover:text-red-300 cursor-pointer"
                  >
                    Remover
                  </button>
                )}
              </div>
              {uploadErr && (
                <p className="text-xs text-red-400 mt-2 font-semibold">{uploadErr}</p>
              )}
            </section>

            <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
                2. Modalidade de Corrida
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {DEFAULT_ENDURANCE_MODALITIES.map((mod) => {
                  const active = profile.selectedModalityId === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => handleModalityChange(mod.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-red-600/20 border-red-500 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-black text-sm">
                          {mod.name}
                        </span>
                        {mod.isAquatic ? (
                          <Waves className="w-4 h-4 text-sky-400 shrink-0" />
                        ) : (
                          <Gauge className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-snug">
                        {mod.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
                3. Clima Inicial (Evolui Durante a Corrida)
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {(['sol', 'chuva', 'neve'] as EnduranceWeatherId[]).map((wId) => {
                  const meta = ENDURANCE_WEATHER_META[wId];
                  const active = profile.selectedWeather === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => onUpdateProfile({ selectedWeather: wId })}
                      className={`p-3 rounded-xl border text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex justify-center mb-1">
                        {wId === 'sol' && <Sun className="w-5 h-5 text-amber-400" />}
                        {wId === 'chuva' && (
                          <CloudRain className="w-5 h-5 text-sky-400" />
                        )}
                        {wId === 'neve' && (
                          <CloudSnow className="w-5 h-5 text-slate-200" />
                        )}
                      </div>
                      <div className="text-xs font-extrabold">{meta.shortLabel}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Aderência {Math.round(meta.frictionMultiplier * 100)}%
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right column: Vehicle + Color + Track + Launch CTA */}
          <div className="lg:col-span-7 space-y-5">
            <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  4. Veículo & Pintura
                </h2>
                <span className="text-[11px] font-bold text-slate-400">
                  {getModalityById(profile.selectedModalityId).name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 flex flex-col items-center">
                  <EnduranceVehiclePreview
                    vehicle={selectedVehicle}
                    colorHex={profile.selectedVehicleColor}
                    width={210}
                    height={122}
                  />
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>Adversários (mesmo modelo):</span>
                    {rivalColors.map((hex) => (
                      <span
                        key={hex}
                        className="w-3 h-3 rounded-full border border-white/30"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {modalityVehicles.map((veh) => {
                      const active = selectedVehicle.id === veh.id;
                      return (
                        <button
                          key={veh.id}
                          type="button"
                          onClick={() =>
                            onUpdateProfile({
                              selectedVehicleId: veh.id,
                              selectedVehicleColor: veh.defaultColor,
                            })
                          }
                          className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-red-600/20 border-red-500 text-white'
                              : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-extrabold truncate">
                            {veh.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {veh.maxSpeedKmh} KM/H · {veh.massKg}kg
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                      Cor do seu veículo
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ENDURANCE_PAINT_COLORS.map((c) => {
                        const active =
                          profile.selectedVehicleColor.toUpperCase() ===
                          c.hex.toUpperCase();
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() =>
                              onUpdateProfile({ selectedVehicleColor: c.hex })
                            }
                            title={c.name}
                            aria-label={`Cor ${c.name}`}
                            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                              active
                                ? 'border-white scale-110'
                                : 'border-slate-700 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {active && (
                              <Check
                                className={`w-3.5 h-3.5 ${
                                  c.hex === '#F8FAFC' || c.hex === '#EAB308'
                                    ? 'text-slate-950'
                                    : 'text-white'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <StatBar
                      label="Vel. Máx"
                      value={selectedVehicle.maxSpeedKmh}
                      max={360}
                      displayText={`${selectedVehicle.maxSpeedKmh}`}
                      color="bg-red-500"
                    />
                    <StatBar
                      label="Aceler."
                      value={selectedVehicle.acceleration}
                      color="bg-amber-400"
                    />
                    <StatBar
                      label="Controle"
                      value={selectedVehicle.handling}
                      color="bg-sky-400"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
                5. Escolher Pista / Cenário
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {scenarios.map((sc) => {
                  const active = selectedScenario.id === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          selectedScenarioId: sc.id,
                          selectedWeather: sc.defaultWeather,
                        })
                      }
                      className={`text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                        active
                          ? 'border-amber-400 ring-1 ring-amber-400 bg-slate-800'
                          : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                      }`}
                    >
                      <div
                        className="h-9 w-full relative"
                        style={{
                          background: `linear-gradient(180deg, ${sc.skyTopColor} 0%, ${sc.skyBottomColor} 58%, ${sc.groundColor} 58%, ${sc.roadColor} 100%)`,
                        }}
                      >
                        <div
                          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-3.5"
                          style={{
                            backgroundColor: sc.roadColor,
                            clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)',
                          }}
                        />
                      </div>
                      <div className="p-2">
                        <div className="text-xs font-extrabold text-white truncate">
                          {sc.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {sc.isWaterTrack ? 'Aquática' : 'Asfalto/Terra'} ·{' '}
                          {ENDURANCE_WEATHER_META[sc.defaultWeather].shortLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Pontuação por Sobrevivência (1 segundo = 1 ponto)
                </div>
                <div className="font-display text-lg sm:text-xl font-black text-white">
                  {profile.name.trim() || 'Piloto'} · {selectedVehicle.name} ·{' '}
                  {selectedScenario.name}
                </div>
              </div>
              <button
                type="button"
                data-start-race="true"
                onClick={onStartRace}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-display font-black text-base tracking-wide shadow-lg cursor-pointer transition-colors"
              >
                <Play className="w-5 h-5 fill-amber-400 text-amber-400" />
                INICIAR CORRIDA
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GarageProps {
  profile: EndurancePlayerProfile;
  vehicles: EnduranceVehicleSpec[];
  onUpdateProfile: (patch: Partial<EndurancePlayerProfile>) => void;
  onOpenCustomizer: (vehicleId?: string) => void;
  onStartRace: () => void;
  onBack: () => void;
}

export function EnduranceGarageScreen({
  profile,
  vehicles,
  onUpdateProfile,
  onOpenCustomizer,
  onStartRace,
  onBack,
}: GarageProps) {
  const [filterModality, setFilterModality] = useState<EnduranceModalityId>(
    profile.selectedModalityId
  );

  const filtered = vehicles.filter((v) => v.modalityId === filterModality);
  const activeVehicle =
    vehicles.find((v) => v.id === profile.selectedVehicleId) ?? vehicles[0];
  const rivalColors = getRivalColorPalette(profile.selectedVehicleColor).slice(0, 5);

  return (
    <div
      className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6"
      data-screen="endurance-garage"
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
                GARAGEM ENDURANCE
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Escolha o veículo e a cor. Os adversários usam automaticamente o mesmo modelo em cores diferentes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCustomizer()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-bold text-amber-300 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cadastrar / Personalizar
            </button>
            <button
              type="button"
              onClick={onStartRace}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-black cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              Correr Agora
            </button>
          </div>
        </div>

        {/* Modality filter tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          {DEFAULT_ENDURANCE_MODALITIES.map((mod) => {
            const active = filterModality === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setFilterModality(mod.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {mod.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Active showcase */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-900/95 border border-slate-800 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  Veículo Selecionado
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {getModalityById(activeVehicle.modalityId).name}
                </span>
              </div>

              <div className="flex justify-center mb-4">
                <EnduranceVehiclePreview
                  vehicle={activeVehicle}
                  colorHex={profile.selectedVehicleColor}
                  width={290}
                  height={165}
                />
              </div>

              <h2 className="font-display text-2xl font-black text-white">
                {activeVehicle.name}
              </h2>
              {activeVehicle.modalityTrait && (
                <p className="text-xs text-slate-400 mt-1">
                  {activeVehicle.modalityTrait}
                </p>
              )}

              <div className="mt-4 space-y-2.5">
                <StatBar
                  label="Velocidade Máxima"
                  value={activeVehicle.maxSpeedKmh}
                  max={360}
                  displayText={`${activeVehicle.maxSpeedKmh} KM/H`}
                  color="bg-red-500"
                />
                <StatBar
                  label="Aceleração"
                  value={activeVehicle.acceleration}
                  color="bg-amber-400"
                />
                <StatBar
                  label="Dirigibilidade"
                  value={activeVehicle.handling}
                  color="bg-sky-400"
                />
                <StatBar
                  label="Frenagem"
                  value={activeVehicle.braking}
                  color="bg-emerald-400"
                />
                <StatBar
                  label="Massa (F = m·v²/r)"
                  value={Math.min(100, (activeVehicle.massKg / 1800) * 100)}
                  displayText={`${activeVehicle.massKg} kg`}
                  color="bg-violet-400"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300 mb-2">
                <Palette className="w-4 h-4 text-amber-400" />
                Pintura do Jogador
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {ENDURANCE_PAINT_COLORS.map((c) => {
                  const isChosen =
                    profile.selectedVehicleColor.toUpperCase() ===
                    c.hex.toUpperCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => onUpdateProfile({ selectedVehicleColor: c.hex })}
                      title={c.name}
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                        isChosen ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {isChosen && (
                        <Check
                          className={`w-4 h-4 ${
                            c.hex === '#F8FAFC' || c.hex === '#EAB308'
                              ? 'text-slate-950'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Cores dos adversários:</span>
                {rivalColors.map((hex) => (
                  <span
                    key={hex}
                    className="w-3.5 h-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Vehicle list */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
            {filtered.map((veh) => {
              const selected = profile.selectedVehicleId === veh.id;
              return (
                <div
                  key={veh.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    selected
                      ? 'bg-slate-900 border-red-500 ring-1 ring-red-500/40'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex justify-center mb-3">
                    <EnduranceVehiclePreview
                      vehicle={veh}
                      colorHex={selected ? profile.selectedVehicleColor : veh.defaultColor}
                      width={220}
                      height={118}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-display font-black text-base text-white truncate">
                      {veh.name}
                    </h3>
                    {veh.isCustom && (
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-400 mb-3">
                    {veh.maxSpeedKmh} KM/H · Acel {veh.acceleration} · Dir {veh.handling}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          selectedModalityId: veh.modalityId,
                          selectedVehicleId: veh.id,
                          selectedVehicleColor: veh.defaultColor,
                        })
                      }
                      className={`flex-1 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 hover:bg-red-500 text-white'
                      }`}
                    >
                      {selected ? 'Selecionado' : 'Selecionar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCustomizer(veh.id)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Ajustar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CustomizerProps {
  vehicles: EnduranceVehicleSpec[];
  initialVehicleId?: string;
  onSaveVehicle: (veh: EnduranceVehicleSpec) => void;
  onDeleteVehicle: (id: string) => void;
  onSelectAndRace: (veh: EnduranceVehicleSpec) => void;
  onBack: () => void;
}

export function EnduranceVehicleCustomizerScreen({
  vehicles,
  initialVehicleId,
  onSaveVehicle,
  onDeleteVehicle,
  onSelectAndRace,
  onBack,
}: CustomizerProps) {
  const createBlank = (): EnduranceVehicleSpec => ({
    id: `custom-veh-${Date.now()}`,
    name: 'Meu Protótipo GT',
    modalityId: 'automovel',
    visualKind: 'gt_coupe',
    defaultColor: '#DC2626',
    maxSpeedKmh: 295,
    acceleration: 82,
    handling: 80,
    braking: 80,
    massKg: 1280,
    modalityTrait: 'Ajuste esportivo personalizado',
    isCustom: true,
  });

  const initial = initialVehicleId
    ? vehicles.find((v) => v.id === initialVehicleId)
    : undefined;

  const [draft, setDraft] = useState<EnduranceVehicleSpec>(() =>
    initial
      ? initial.isCustom
        ? { ...initial }
        : {
            ...initial,
            id: `custom-veh-${Date.now()}`,
            name: `${initial.name} Tunado`,
            isCustom: true,
          }
      : createBlank()
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const customVehicles = vehicles.filter((v) => v.isCustom);

  const handleSpriteUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadErr(null);
    try {
      const dataUrl = await processUploadedImageFile(file, 320, 240, true);
      setDraft((prev) => ({
        ...prev,
        visualKind: 'custom_sprite',
        customSpriteDataUrl: dataUrl,
      }));
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Erro ao carregar sprite.');
    }
  };

  const handleSave = () => {
    const cleanName = draft.name.trim() || 'Veículo Personalizado';
    const saved: EnduranceVehicleSpec = {
      ...draft,
      name: cleanName,
      isCustom: true,
    };
    onSaveVehicle(saved);
    setFeedback(`Veículo "${cleanName}" salvo na garagem!`);
    setTimeout(() => setFeedback(null), 2600);
  };

  return (
    <div className="min-h-full bg-[#070D19] text-slate-100 px-4 sm:px-6 py-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
                PERSONALIZAR VEÍCULOS
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Cadastre novos veículos, envie sprites PNG/JPG/WEBP e ajuste potência, massa e dirigibilidade.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDraft(createBlank())}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Veículo
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Form */}
          <div className="lg:col-span-8 rounded-2xl bg-slate-900/95 border border-slate-800 p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Nome do Veículo
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Modalidade
                </label>
                <select
                  value={draft.modalityId}
                  onChange={(e) => {
                    const mod = getModalityById(e.target.value);
                    const defaultVisual: EnduranceVehicleVisualKind =
                      mod.id === 'motocicleta'
                        ? 'superbike'
                        : mod.id === 'kart'
                          ? 'kart_pro'
                          : mod.id === 'jetski'
                            ? 'jetski_turbo'
                            : 'gt_coupe';
                    setDraft({
                      ...draft,
                      modalityId: mod.id,
                      visualKind: draft.customSpriteDataUrl
                        ? 'custom_sprite'
                        : defaultVisual,
                      massKg: mod.baseMassKg,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
                >
                  {DEFAULT_ENDURANCE_MODALITIES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Modelo Visual (Replicado nos Adversários)
                </label>
                <select
                  value={draft.visualKind}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      visualKind: e.target.value as EnduranceVehicleVisualKind,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm"
                >
                  {(Object.keys(VISUAL_KIND_LABELS) as EnduranceVehicleVisualKind[]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {VISUAL_KIND_LABELS[k]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Upload de Sprite / Imagem (PNG/JPG/WEBP)
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-600 text-xs font-bold text-slate-200 cursor-pointer">
                    <Upload className="w-4 h-4 text-amber-400" />
                    Enviar Sprite
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleSpriteUpload(e.target.files?.[0])}
                    />
                  </label>
                  {draft.customSpriteDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          customSpriteDataUrl: undefined,
                          visualKind: 'gt_coupe',
                        })
                      }
                      className="px-3 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-red-300 cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>
                {uploadErr && (
                  <p className="text-xs text-red-400 mt-1">{uploadErr}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Característica da Modalidade
              </label>
              <input
                type="text"
                maxLength={70}
                value={draft.modalityTrait ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, modalityTrait: e.target.value })
                }
                placeholder="Ex: Turbo de alta rotação e estabilidade em curvas rápidas"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm"
              />
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-300">Velocidade Máxima</span>
                  <span className="font-mono font-bold text-amber-400">
                    {draft.maxSpeedKmh} KM/H
                  </span>
                </div>
                <input
                  type="range"
                  min={130}
                  max={360}
                  step={5}
                  value={draft.maxSpeedKmh}
                  onChange={(e) =>
                    setDraft({ ...draft, maxSpeedKmh: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-300">Aceleração</span>
                  <span className="font-mono font-bold text-amber-400">
                    {draft.acceleration}
                  </span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={draft.acceleration}
                  onChange={(e) =>
                    setDraft({ ...draft, acceleration: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-300">Dirigibilidade</span>
                  <span className="font-mono font-bold text-amber-400">
                    {draft.handling}
                  </span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={draft.handling}
                  onChange={(e) =>
                    setDraft({ ...draft, handling: Number(e.target.value) })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-300">Frenagem</span>
                  <span className="font-mono font-bold text-amber-400">
                    {draft.braking}
                  </span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={draft.braking}
                  onChange={(e) =>
                    setDraft({ ...draft, braking: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-slate-300">
                    Massa do Veículo (influencia força centrípeta F = m·v²/r)
                  </span>
                  <span className="font-mono font-bold text-amber-400">
                    {draft.massKg} kg
                  </span>
                </div>
                <input
                  type="range"
                  min={140}
                  max={1800}
                  step={10}
                  value={draft.massKg}
                  onChange={(e) =>
                    setDraft({ ...draft, massKg: Number(e.target.value) })
                  }
                  className="w-full accent-violet-400"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-300 mb-2">Cor Padrão</div>
              <div className="flex flex-wrap gap-2">
                {ENDURANCE_PAINT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setDraft({ ...draft, defaultColor: c.hex })}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      draft.defaultColor.toUpperCase() === c.hex.toUpperCase()
                        ? 'border-white scale-110'
                        : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            {feedback && (
              <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/40 px-4 py-2.5 text-xs font-bold text-emerald-300">
                {feedback}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Salvar na Garagem
              </button>
              <button
                type="button"
                onClick={() => {
                  const saved: EnduranceVehicleSpec = {
                    ...draft,
                    name: draft.name.trim() || 'Veículo Personalizado',
                    isCustom: true,
                  };
                  onSaveVehicle(saved);
                  onSelectAndRace(saved);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Salvar e Correr
              </button>
            </div>
          </div>

          {/* Right live preview + saved custom list */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
                <Sliders className="w-4 h-4" />
                Prévia em Tempo Real
              </div>
              <div className="flex justify-center mb-3">
                <EnduranceVehiclePreview
                  vehicle={draft}
                  colorHex={draft.defaultColor}
                  width={260}
                  height={150}
                />
              </div>
              <div className="text-center">
                <div className="font-display font-black text-lg text-white">
                  {draft.name || 'Sem nome'}
                </div>
                <div className="text-xs text-slate-400">
                  {getModalityById(draft.modalityId).name} · {draft.maxSpeedKmh} KM/H
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-300 mb-3">
                <Car className="w-4 h-4 text-red-400" />
                Meus Veículos Cadastrados ({customVehicles.length})
              </div>
              {customVehicles.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhum veículo personalizado salvo ainda. Use o formulário ao lado para criar o seu.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {customVehicles.map((cv) => (
                    <div
                      key={cv.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => setDraft({ ...cv })}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: cv.defaultColor }}
                          />
                          <span className="text-xs font-bold text-white truncate">
                            {cv.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {getModalityById(cv.modalityId).name} · {cv.maxSpeedKmh} KM/H
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteVehicle(cv.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/50 cursor-pointer"
                        title="Excluir veículo"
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
