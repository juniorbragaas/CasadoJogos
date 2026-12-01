export type EnduranceModalityId = 'automovel' | 'motocicleta' | 'kart' | 'jetski' | string;

export type EnduranceWeatherId = 'sol' | 'chuva' | 'neve';

export type EnduranceQuality = 'baixa' | 'media' | 'alta';

export type EnduranceDifficulty = 'facil' | 'normal' | 'dificil';

export type EnduranceControlMode = 'teclado' | 'toque' | 'ambos';

export type EnduranceSpaceAction = 'freio_especial' | 'turbo_retomada' | 'buzina_alerta';

export type EnduranceScreen =
  | 'menu'
  | 'setup'
  | 'playing'
  | 'garage'
  | 'tracks'
  | 'scenario-editor'
  | 'element-library'
  | 'vehicle-customizer'
  | 'settings'
  | 'ranking'
  | 'history';

export type EnduranceAvatarId =
  | 'capacete_f1'
  | 'piloto_moto'
  | 'bandeira'
  | 'trofeu'
  | 'aguia'
  | 'raio'
  | 'lobo'
  | 'estrela';

export type EnduranceBackdropStyle =
  | 'montanhas'
  | 'cidade'
  | 'floresta'
  | 'deserto'
  | 'praia'
  | 'neve'
  | 'circuito'
  | 'rural';

export type EnduranceLightingMode = 'dia' | 'entardecer' | 'noite' | 'nublado';

export type EnduranceElementCategory =
  | 'vegetacao'
  | 'sinalizacao'
  | 'estruturas'
  | 'vida_selvagem'
  | 'aereo'
  | 'efeitos';

export type EnduranceElementAnimationType =
  | 'sway'
  | 'traffic_light'
  | 'hop'
  | 'fly_across'
  | 'drift_sky'
  | 'wave_flag'
  | 'shimmer'
  | 'fall'
  | 'spritesheet'
  | 'static';

export type EnduranceElementPosition = 'left' | 'right' | 'both' | 'sky' | 'road';

export type EnduranceElementWeatherBehavior =
  | 'sempre'
  | 'vento_forte_chuva'
  | 'apenas_chuva'
  | 'apenas_neve'
  | 'calmo_sol';

export interface EnduranceModalitySpec {
  id: EnduranceModalityId;
  name: string;
  shortLabel: string;
  description: string;
  isAquatic: boolean;
  baseMassKg: number;
  baseTopSpeedKmh: number;
  baseAcceleration: number; // 1..100
  baseBraking: number; // 1..100
  baseHandling: number; // 1..100
  curveSharpnessMultiplier: number;
  maxLeanDeg: number;
  redlineRpm: number;
  gearCount: number;
}

export type EnduranceVehicleVisualKind =
  | 'gt_coupe'
  | 'enduro_retro'
  | 'superbike'
  | 'cafe_racer'
  | 'kart_pro'
  | 'kart_shifter'
  | 'jetski_turbo'
  | 'jetski_gp'
  | 'custom_sprite';

export interface EnduranceVehicleSpec {
  id: string;
  name: string;
  modalityId: EnduranceModalityId;
  visualKind: EnduranceVehicleVisualKind;
  defaultColor: string;
  maxSpeedKmh: number; // e.g. 140..360
  acceleration: number; // 1..100
  handling: number; // 1..100
  braking: number; // 1..100
  massKg: number;
  customSpriteDataUrl?: string;
  isCustom?: boolean;
  modalityTrait?: string;
}

export interface EnduranceScenarioElementPlacement {
  elementId: string;
  density: number; // 0.2..2.5
  scale: number; // 0.5..2.0
  side: EnduranceElementPosition;
}

export interface EnduranceScenarioSpec {
  id: string;
  name: string;
  description: string;
  backdropStyle: EnduranceBackdropStyle;
  recommendedModality?: EnduranceModalityId;
  defaultWeather: EnduranceWeatherId;
  lighting: EnduranceLightingMode;
  skyTopColor: string;
  skyBottomColor: string;
  horizonColor: string;
  roadColor: string;
  roadAltColor: string;
  laneColor: string;
  shoulderColor: string;
  shoulderAltColor: string;
  groundColor: string;
  groundAltColor: string;
  vegetationColor: string;
  curveIntensity: number; // 0.4..1.6
  hillIntensity: number; // 0..1.2
  isWaterTrack?: boolean;
  customBgDataUrl?: string;
  customSkyDataUrl?: string;
  elements: EnduranceScenarioElementPlacement[];
  isCustom?: boolean;
}

export interface EnduranceElementSpec {
  id: string;
  name: string;
  category: EnduranceElementCategory;
  builtInKind:
    | 'tree'
    | 'palm'
    | 'sign'
    | 'traffic_light'
    | 'animal'
    | 'bird'
    | 'cloud'
    | 'helicopter'
    | 'building'
    | 'spectators'
    | 'gas_station'
    | 'billboard'
    | 'flag'
    | 'puddle'
    | 'snowflake'
    | 'leaf'
    | 'custom';
  animationType: EnduranceElementAnimationType;
  animationSpeed: number; // 0.3..3.0
  position: EnduranceElementPosition;
  scale: number; // 0.5..2.0
  frequency: number; // 0.1..1.0
  movementSpeed: number; // 0..2.0
  weatherBehavior: EnduranceElementWeatherBehavior;
  accentColor: string;
  customImageDataUrl?: string;
  isSpritesheet?: boolean;
  spriteFrames?: number;
  isCustom?: boolean;
}

export interface EndurancePlayerProfile {
  name: string;
  avatarId: EnduranceAvatarId;
  customAvatarDataUrl?: string;
  selectedModalityId: EnduranceModalityId;
  selectedVehicleId: string;
  selectedVehicleColor: string;
  selectedScenarioId: string;
  selectedWeather: EnduranceWeatherId;
}

export interface EnduranceSettings {
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  engineSoundEnabled: boolean;
  weatherEffectsEnabled: boolean;
  graphicsQuality: EnduranceQuality;
  controlMode: EnduranceControlMode;
  spaceAction: EnduranceSpaceAction;
  autoTransmission: boolean;
  difficulty: EnduranceDifficulty;
  steeringSensitivity: number; // 0.5..1.8
  fuelGaugeEnabled: boolean;
}

export interface EnduranceRaceRecord {
  id: string;
  playedAt: string;
  playerName: string;
  avatarId: EnduranceAvatarId;
  customAvatarDataUrl?: string;
  modalityId: EnduranceModalityId;
  modalityName: string;
  vehicleId: string;
  vehicleName: string;
  vehicleColor: string;
  scenarioId: string;
  scenarioName: string;
  weather: EnduranceWeatherId;
  elapsedSeconds: number;
  score: number; // STRICTLY Math.floor(elapsedSeconds)
  checkpointsReached: number;
  overtakes: number;
  collisions: number;
  topSpeedKmh: number;
}

export type EnduranceGearLabel = 'N' | '1' | '2' | '3' | '4' | '5' | '6';

export interface EnduranceLiveHud {
  speedKmh: number;
  maxSpeedKmh: number;
  rpm: number;
  redlineRpm: number;
  gear: EnduranceGearLabel;
  throttlePct: number;
  fuelPct: number;
  elapsedSeconds: number;
  score: number;
  checkpointStage: number;
  checkpointTimeRemaining: number;
  checkpointDistRemainingM: number;
  checkpointTotalDistM: number;
  weather: EnduranceWeatherId;
  skidIntensity: number; // 0..1
  centripetalRatio: number; // F / F_max
  overtakes: number;
  collisions: number;
  topSpeedKmh: number;
  offRoad: boolean;
  bannerText: string | null;
  bannerTone: 'checkpoint' | 'weather' | 'overtake' | 'warning' | null;
}

export interface EnduranceInputState {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
  space: boolean;
}
