import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  CloudSnow,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  EnduranceElementSpec,
  EnduranceInputState,
  EnduranceLiveHud,
  EnduranceModalitySpec,
  EndurancePlayerProfile,
  EnduranceRaceRecord,
  EnduranceScenarioSpec,
  EnduranceSettings,
  EnduranceVehicleSpec,
  EnduranceWeatherId,
} from '../../types/enduranceTypes';
import { ENDURANCE_WEATHER_META } from '../../utils/enduranceCatalog';
import {
  computeCentripetalPhysics,
  computeEnduranceScore,
  computeGearAndRpm,
  formatRaceClock,
  getCheckpointLengthM,
  getInitialCheckpointTime,
  getRivalColorPalette,
  resolveDynamicWeather,
  stepCheckpointState,
} from '../../utils/endurancePhysics';
import {
  PooledParticle,
  renderEnduranceFrame,
  RivalCar,
  RoadsideProp,
  sampleRoadCurve,
  sampleRoadHill,
  SkyProp,
} from '../../utils/enduranceRenderer';
import { enduranceAudio } from '../../services/enduranceAudio';
import { EnduranceDashboard } from './EnduranceDashboard';

interface EnduranceRaceArenaProps {
  profile: EndurancePlayerProfile;
  modality: EnduranceModalitySpec;
  vehicle: EnduranceVehicleSpec;
  scenario: EnduranceScenarioSpec;
  elementsCatalog: EnduranceElementSpec[];
  settings: EnduranceSettings;
  onUpdateSettings: (patch: Partial<EnduranceSettings>) => void;
  onFinishRace: (record: EnduranceRaceRecord) => void;
  onOpenRanking: () => void;
  onExitToMenu: () => void;
}

const PARTICLE_POOL_SIZE = 180;

function createParticlePool(): PooledParticle[] {
  return Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 2,
    life: 0,
    maxLife: 1,
    color: '#FFFFFF',
    kind: 'smoke',
  }));
}

export function EnduranceRaceArena({
  profile,
  modality,
  vehicle,
  scenario,
  elementsCatalog,
  settings,
  onUpdateSettings,
  onFinishRace,
  onOpenRanking,
  onExitToMenu,
}: EnduranceRaceArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [phase, setPhase] = useState<'playing' | 'paused' | 'gameover'>('playing');
  const phaseRef = useRef<'playing' | 'paused' | 'gameover'>('playing');
  const [finalRecord, setFinalRecord] = useState<EnduranceRaceRecord | null>(null);
  const [runSeed, setRunSeed] = useState(1);

  const inputRef = useRef<EnduranceInputState>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    space: false,
  });

  const manualGearRef = useRef<number>(1);

  const initialCpDist = getCheckpointLengthM(1, settings.difficulty);
  const initialCpTime = getInitialCheckpointTime(settings.difficulty);

  const [hud, setHud] = useState<EnduranceLiveHud>({
    speedKmh: 0,
    maxSpeedKmh: vehicle.maxSpeedKmh,
    rpm: Math.round(modality.redlineRpm * 0.14),
    redlineRpm: modality.redlineRpm,
    gear: settings.autoTransmission ? 'N' : '1',
    throttlePct: 0,
    fuelPct: 100,
    elapsedSeconds: 0,
    score: 0,
    checkpointStage: 1,
    checkpointTimeRemaining: initialCpTime,
    checkpointDistRemainingM: initialCpDist,
    checkpointTotalDistM: initialCpDist,
    weather: settings.weatherEffectsEnabled ? profile.selectedWeather : 'sol',
    skidIntensity: 0,
    centripetalRatio: 0,
    overtakes: 0,
    collisions: 0,
    topSpeedKmh: 0,
    offRoad: false,
    bannerText: 'CHEGUE AO CHECKPOINT ANTES DO TEMPO ZERAR!',
    bannerTone: 'checkpoint',
  });

  // Sync document.body.dataset.state for testability
  useEffect(() => {
    document.body.dataset.state = phase;
    phaseRef.current = phase;
    if (phase !== 'playing') {
      enduranceAudio.stopEngine();
      enduranceAudio.stopMusic();
    } else {
      enduranceAudio.startMusic(settingsRef.current);
    }
  }, [phase]);

  const handleShiftGear = useCallback((delta: -1 | 1) => {
    manualGearRef.current = Math.max(0, Math.min(6, manualGearRef.current + delta));
    enduranceAudio.playEvent('gear', settingsRef.current.sfxVolume);
  }, []);

  const handleTogglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'gameover') return prev;
      const next = prev === 'playing' ? 'paused' : 'playing';
      if (next === 'paused') {
        inputRef.current = {
          left: false,
          right: false,
          accelerate: false,
          brake: false,
          space: false,
        };
      }
      return next;
    });
  }, []);

  const handleRestartRace = useCallback(() => {
    inputRef.current = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
      space: false,
    };
    manualGearRef.current = 1;
    setFinalRecord(null);
    setPhase('playing');
    setRunSeed((n) => n + 1);
  }, []);

  // Unified keyboard listener + focus-loss key release hygiene
  useEffect(() => {
    const clearKeys = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.accelerate = false;
      inputRef.current.brake = false;
      inputRef.current.space = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (phaseRef.current !== 'playing') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        inputRef.current.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        inputRef.current.accelerate = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        inputRef.current.brake = true;
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!inputRef.current.space && settingsRef.current.spaceAction === 'buzina_alerta') {
          enduranceAudio.playEvent('horn', settingsRef.current.sfxVolume);
        }
        inputRef.current.space = true;
      } else if (!settingsRef.current.autoTransmission && (e.key === 'e' || e.key === 'E')) {
        handleShiftGear(1);
      } else if (!settingsRef.current.autoTransmission && (e.key === 'q' || e.key === 'Q')) {
        handleShiftGear(-1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        inputRef.current.accelerate = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        inputRef.current.brake = false;
      } else if (e.code === 'Space' || e.key === ' ') {
        inputRef.current.space = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    const onVis = () => {
      if (document.hidden) clearKeys();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [handleShiftGear, handleTogglePause]);

  // Core 60 FPS Race Simulation & Canvas2D Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(320, container.clientWidth);
    let height = Math.max(240, container.clientHeight);

    const resizeCanvas = () => {
      width = Math.max(320, container.clientWidth);
      height = Math.max(240, container.clientHeight);
      const dprCap =
        settingsRef.current.graphicsQuality === 'baixa'
          ? 1
          : settingsRef.current.graphicsQuality === 'media'
            ? 1.5
            : 2;
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(container);

    // Build rival color palette excluding player's paint color
    const rivalColors = getRivalColorPalette(profile.selectedVehicleColor);
    const elementById = new Map(elementsCatalog.map((e) => [e.id, e]));
    const imageCache = new Map<string, HTMLImageElement>();

    // Populate initial roadside props & sky props from scenario configuration
    const roadsideProps: RoadsideProp[] = [];
    const skyProps: SkyProp[] = [];

    const activePlacements = scenario.elements.filter((p) => elementById.has(p.elementId));
    const groundPlacements = activePlacements.filter(
      (p) => elementById.get(p.elementId)?.position !== 'sky'
    );
    const skyPlacements = activePlacements.filter(
      (p) => elementById.get(p.elementId)?.position === 'sky'
    );

    // Seed roadside props along first 420 meters
    for (let z = 25; z < 420; z += 18) {
      if (groundPlacements.length === 0) break;
      const pick = groundPlacements[Math.floor(Math.random() * groundPlacements.length)];
      const el = elementById.get(pick.elementId)!;
      if (Math.random() > Math.min(1, el.frequency * pick.density + 0.2)) continue;

      if (el.position === 'road' || pick.side === 'road') {
        roadsideProps.push({
          z,
          side: 0,
          offsetFactor: 1.0 + Math.random(),
          element: el,
          scale: pick.scale,
          seed: Math.random() * 100,
        });
      } else {
        const sides: (-1 | 1)[] =
          pick.side === 'left'
            ? [-1]
            : pick.side === 'right'
              ? [1]
              : Math.random() < 0.55
                ? [-1, 1]
                : [Math.random() < 0.5 ? -1 : 1];
        for (const s of sides) {
          roadsideProps.push({
            z: z + Math.random() * 6,
            side: s,
            offsetFactor: 1.24 + Math.random() * 0.72,
            element: el,
            scale: pick.scale,
            seed: Math.random() * 100,
          });
        }
      }
    }

    // Seed sky props (clouds, birds, helicopters)
    for (const sp of skyPlacements) {
      const el = elementById.get(sp.elementId)!;
      if (el.builtInKind === 'snowflake' || el.builtInKind === 'leaf') continue;
      const count = Math.max(1, Math.min(5, Math.round(sp.density * 2.5)));
      for (let i = 0; i < count; i++) {
        skyProps.push({
          x: Math.random(),
          y: 0.16 + Math.random() * 0.58,
          speed: (0.012 + Math.random() * 0.025) * Math.max(0.4, el.movementSpeed || 0.6),
          scale: sp.scale * (0.8 + Math.random() * 0.4),
          element: el,
          seed: Math.random() * 100,
        });
      }
    }

    // Seed initial rival traffic
    const rivals: RivalCar[] = [];
    const rivalBaseCount =
      settingsRef.current.difficulty === 'facil'
        ? 5
        : settingsRef.current.difficulty === 'dificil'
          ? 9
          : 7;

    let nextRivalId = 1;
    const spawnRivalAhead = (baseDistM: number, offsetAhead: number): RivalCar => {
      const laneOptions = [-0.62, 0, 0.62];
      const lane = laneOptions[Math.floor(Math.random() * laneOptions.length)];
      const speedFactor = 0.44 + Math.random() * 0.28;
      return {
        id: nextRivalId++,
        z: baseDistM + offsetAhead,
        laneX: lane,
        targetLaneX: lane,
        speedKmh: Math.round(vehicle.maxSpeedKmh * speedFactor),
        colorHex: rivalColors[(nextRivalId - 1) % rivalColors.length],
        overtaken: false,
        laneChangeTimer: 2 + Math.random() * 4,
      };
    };

    for (let i = 0; i < rivalBaseCount; i++) {
      rivals.push(spawnRivalAhead(0, 65 + i * 38));
    }

    // Zero-GC pooled particle buffer
    const particles = createParticlePool();
    let particleCursor = 0;
    const emitParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      color: string,
      kind: PooledParticle['kind']
    ) => {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.color = color;
      p.kind = kind;
    };

    // Mutable high-frequency simulation state
    let simTime = 0;
    let elapsedSeconds = 0;
    let distanceM = 0;
    let speedKmh = 0;
    let playerX = 0;
    let fuelPct = 100;
    let checkpointStage = 1;
    let checkpointDistRemainingM = getCheckpointLengthM(1, settingsRef.current.difficulty);
    let checkpointTotalDistM = checkpointDistRemainingM;
    let checkpointTimeRemaining = getInitialCheckpointTime(settingsRef.current.difficulty);
    let currentWeather: EnduranceWeatherId = settingsRef.current.weatherEffectsEnabled
      ? profile.selectedWeather
      : 'sol';
    let overtakes = 0;
    let collisions = 0;
    let topSpeedKmh = 0;
    let hitstopTimer = 0;
    let trauma = 0;
    let collisionFlash = 0;
    let collisionCooldown = 0;
    let lastGearLabel = 'N';
    let bannerText: string | null = 'CHEGUE AO CHECKPOINT ANTES DO TEMPO ZERAR!';
    let bannerTone: EnduranceLiveHud['bannerTone'] = 'checkpoint';
    let bannerTimer = 3.2;
    let hudSyncAccum = 0;
    let raceEnded = false;

    let rafId = 0;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);

      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (phaseRef.current !== 'playing' || raceEnded) {
        return;
      }

      simTime += dt;
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) {
          bannerText = null;
          bannerTone = null;
        }
      }
      if (collisionFlash > 0) collisionFlash = Math.max(0, collisionFlash - dt * 2.4);
      if (trauma > 0) trauma = Math.max(0, trauma - dt * 2.1);
      if (collisionCooldown > 0) collisionCooldown = Math.max(0, collisionCooldown - dt);

      // Hitstop freezes physics briefly on heavy impact while shake/flash continue
      let simDt = dt;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        simDt = 0;
      }

      const inp = inputRef.current;
      const s = settingsRef.current;
      const isWater = Boolean(scenario.isWaterTrack || modality.isAquatic);

      // Dynamic weather evolution during race
      const nextWeather = resolveDynamicWeather(
        profile.selectedWeather,
        elapsedSeconds,
        s.weatherEffectsEnabled
      );
      if (nextWeather !== currentWeather) {
        currentWeather = nextWeather;
        bannerText = `MUDANÇA CLIMÁTICA: ${ENDURANCE_WEATHER_META[nextWeather].label.toUpperCase()}`;
        bannerTone = 'weather';
        bannerTimer = 3.4;
      }

      // Compute current road curve & hill
      const currentCurve = sampleRoadCurve(distanceM, scenario, modality, checkpointStage);
      const currentHill = sampleRoadHill(distanceM, scenario);

      // Longitudinal acceleration, braking, space special action, and off-road drag
      const accelRating = (vehicle.acceleration + modality.baseAcceleration) * 0.5;
      const brakeRating = (vehicle.braking + modality.baseBraking) * 0.5;
      const handlingRating = (vehicle.handling + modality.baseHandling) * 0.5;

      const fuelEmpty = s.fuelGaugeEnabled && fuelPct <= 0.1;
      const throttle = inp.accelerate && !fuelEmpty ? 1 : 0;
      const spaceTurbo =
        inp.space && s.spaceAction === 'turbo_retomada' && !fuelEmpty ? 1.28 : 1.0;
      const spaceSpecialBrake =
        inp.space && s.spaceAction === 'freio_especial' ? 1.65 : 1.0;

      const offRoad = Math.abs(playerX) > 1.04;
      const effectiveMaxSpeed =
        vehicle.maxSpeedKmh *
        (offRoad ? (isWater ? 0.65 : 0.54) : 1.0) *
        (spaceTurbo > 1 ? 1.06 : 1.0);

      // Gear & RPM telemetry
      const gearInfo = computeGearAndRpm({
        speedKmh,
        maxSpeedKmh: vehicle.maxSpeedKmh,
        modality,
        autoTransmission: s.autoTransmission,
        manualGear: manualGearRef.current,
        throttle,
      });

      if (gearInfo.gearLabel !== lastGearLabel) {
        if (lastGearLabel !== 'N' && gearInfo.gearLabel !== 'N') {
          enduranceAudio.playEvent('gear', s.sfxVolume * 0.55);
        }
        lastGearLabel = gearInfo.gearLabel;
      }

      if (simDt > 0) {
        elapsedSeconds += simDt;

        const accelKmhPerSec = (48 + accelRating * 1.15) * spaceTurbo;
        const brakeKmhPerSec = (115 + brakeRating * 1.35) * spaceSpecialBrake;
        const dragKmhPerSec = offRoad ? 72 : 24;

        if (throttle > 0 && (s.autoTransmission || gearInfo.gearNumber > 0)) {
          const cap = s.autoTransmission
            ? effectiveMaxSpeed
            : Math.min(effectiveMaxSpeed, gearInfo.speedCapKmh);
          if (speedKmh < cap) {
            speedKmh = Math.min(cap, speedKmh + accelKmhPerSec * simDt);
          } else {
            speedKmh = Math.max(cap, speedKmh - dragKmhPerSec * simDt);
          }
        } else {
          speedKmh = Math.max(0, speedKmh - dragKmhPerSec * simDt);
        }

        if (inp.brake || (inp.space && s.spaceAction === 'freio_especial')) {
          speedKmh = Math.max(0, speedKmh - brakeKmhPerSec * simDt);
        }

        if (speedKmh > topSpeedKmh) topSpeedKmh = speedKmh;

        // Fuel consumption (gentle, refills at checkpoints & gas stations)
        if (s.fuelGaugeEnabled) {
          const burn = (0.55 + (speedKmh / Math.max(100, vehicle.maxSpeedKmh)) * 1.25) * simDt;
          fuelPct = Math.max(0, fuelPct - burn);
        }

        // Steering & Centripetal/Centrifugal Drift Physics (F = m * v² / r)
        const steerInput = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        const centripetal = computeCentripetalPhysics({
          massKg: vehicle.massKg,
          speedKmh,
          curveStrength: currentCurve,
          weather: currentWeather,
          handlingRating,
          isAquatic: isWater,
          steerInput,
        });

        const steerSpeed =
          (1.25 + (handlingRating / 100) * 1.15) *
          s.steeringSensitivity *
          (centripetal.isSkidding ? 0.78 : 1.0) *
          Math.min(1, 0.25 + speedKmh / 95);

        playerX += (steerInput * steerSpeed + centripetal.lateralPushPerSec) * simDt;
        playerX = Math.max(-1.62, Math.min(1.62, playerX));

        // Advance world distance (meters)
        const distanceDeltaM = (speedKmh / 3.6) * simDt;
        distanceM += distanceDeltaM;

        // Update Checkpoints
        const cp = stepCheckpointState({
          dt: simDt,
          distanceDeltaM,
          checkpointDistRemainingM,
          checkpointTimeRemaining,
          checkpointStage,
          difficulty: s.difficulty,
        });

        checkpointDistRemainingM = cp.checkpointDistRemainingM;
        checkpointTimeRemaining = cp.checkpointTimeRemaining;
        checkpointStage = cp.checkpointStage;
        checkpointTotalDistM = cp.checkpointTotalDistM;

        if (cp.reachedCheckpoint) {
          fuelPct = Math.min(100, fuelPct + 42);
          bannerText = `CHECKPOINT ${checkpointStage - 1} ALCANÇADO! +${cp.timeBonusAdded}s`;
          bannerTone = 'checkpoint';
          bannerTimer = 2.8;
          enduranceAudio.playEvent('checkpoint', s.sfxVolume);

          // Progressive difficulty: add an extra rival up to cap
          if (rivals.length < 12) {
            rivals.push(spawnRivalAhead(distanceM, 210 + Math.random() * 90));
          }
        }

        if (cp.isTimeExpired) {
          raceEnded = true;
          enduranceAudio.stopEngine();
          enduranceAudio.stopMusic();
          enduranceAudio.playEvent('gameover', s.sfxVolume);

          const finalScore = computeEnduranceScore(elapsedSeconds);
          const rec: EnduranceRaceRecord = {
            id: `end_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            playedAt: new Date().toISOString(),
            playerName: profile.name.trim() || 'Piloto',
            avatarId: profile.avatarId,
            customAvatarDataUrl: profile.customAvatarDataUrl,
            modalityId: modality.id,
            modalityName: modality.name,
            vehicleId: vehicle.id,
            vehicleName: vehicle.name,
            vehicleColor: profile.selectedVehicleColor,
            scenarioId: scenario.id,
            scenarioName: scenario.name,
            weather: currentWeather,
            elapsedSeconds: Number(elapsedSeconds.toFixed(1)),
            score: finalScore,
            checkpointsReached: checkpointStage - 1,
            overtakes,
            collisions,
            topSpeedKmh: Math.round(topSpeedKmh),
          };
          setFinalRecord(rec);
          setPhase('gameover');
          onFinishRace(rec);
          return;
        }

        // Update rivals: movement, lane weaving, overtaking detection & collisions
        const stageSpeedBonus = 1 + Math.min(0.35, (checkpointStage - 1) * 0.05);
        for (const r of rivals) {
          r.z += ((r.speedKmh * stageSpeedBonus) / 3.6) * simDt;
          r.laneChangeTimer -= simDt;
          if (r.laneChangeTimer <= 0) {
            r.laneChangeTimer = 2.5 + Math.random() * 4;
            const lanes = [-0.64, 0, 0.64];
            r.targetLaneX = lanes[Math.floor(Math.random() * lanes.length)];
          }
          r.laneX += (r.targetLaneX - r.laneX) * Math.min(1, simDt * 1.4);

          const dz = r.z - distanceM;

          // Overtake detection (visual + stat feedback ONLY, zero bonus points!)
          if (!r.overtaken && dz < 6 && dz > -15) {
            r.overtaken = true;
            overtakes += 1;
            enduranceAudio.playEvent('overtake', s.sfxVolume * 0.7);
            if (!bannerText) {
              bannerText = `ULTRAPASSAGEM #${overtakes}!`;
              bannerTone = 'overtake';
              bannerTimer = 1.1;
            }
          }

          // Collision detection with player
          if (
            collisionCooldown <= 0 &&
            dz > 4 &&
            dz < 16 &&
            Math.abs(r.laneX - playerX) < 0.34
          ) {
            collisions += 1;
            collisionCooldown = 0.65;
            hitstopTimer = 0.055;
            trauma = 1.0;
            collisionFlash = 1.0;
            speedKmh = Math.max(22, speedKmh * 0.48);
            playerX += playerX >= r.laneX ? 0.24 : -0.24;
            r.z += 16;
            enduranceAudio.playEvent('collision', s.sfxVolume);

            // Burst of impact sparks
            for (let k = 0; k < 18; k++) {
              emitParticle(
                width * 0.5 + (Math.random() - 0.5) * 60,
                height - 70 + (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 340,
                -80 - Math.random() * 220,
                2.5 + Math.random() * 3,
                0.35 + Math.random() * 0.25,
                k % 2 === 0 ? '#FDE047' : '#F97316',
                'spark'
              );
            }
          }

          // Recycle rivals that fall behind or get too far ahead
          if (dz < -24) {
            const ahead = 220 + Math.random() * 140;
            r.z = distanceM + ahead;
            r.overtaken = false;
            const lanes = [-0.64, 0, 0.64];
            r.laneX = lanes[Math.floor(Math.random() * lanes.length)];
            r.targetLaneX = r.laneX;
            r.colorHex = rivalColors[Math.floor(Math.random() * rivalColors.length)];
          } else if (dz > 360) {
            r.z = distanceM + 190 + Math.random() * 90;
          }
        }

        // Recycle roadside props seamlessly ahead of the horizon
        for (const prop of roadsideProps) {
          if (prop.z < distanceM - 15) {
            prop.z = distanceM + 265 + Math.random() * 165;
            prop.seed = Math.random() * 100;
            // Refuel small bonus when passing a gas station
            if (prop.element.builtInKind === 'gas_station' && s.fuelGaugeEnabled) {
              fuelPct = Math.min(100, fuelPct + 12);
            }
          }
        }

        // Drift sky elements across horizon
        for (const sp of skyProps) {
          sp.x = (sp.x + sp.speed * simDt) % 1.15;
          if (sp.x > 1.1) sp.x = -0.1;
        }

        // Spawn weather & surface particles into pooled ring buffer
        const weatherDensity =
          s.graphicsQuality === 'baixa' ? 1 : s.graphicsQuality === 'media' ? 2 : 3;
        if (s.weatherEffectsEnabled && currentWeather === 'chuva') {
          for (let k = 0; k < weatherDensity * 2; k++) {
            emitParticle(
              Math.random() * width,
              -10,
              -90 - currentCurve * 80,
              640 + Math.random() * 220,
              2,
              1.1,
              'rgba(186, 230, 253, 0.72)',
              'rain'
            );
          }
        } else if (s.weatherEffectsEnabled && currentWeather === 'neve') {
          for (let k = 0; k < weatherDensity; k++) {
            emitParticle(
              Math.random() * width,
              -8,
              (Math.random() - 0.5) * 90 - currentCurve * 55,
              110 + Math.random() * 95,
              2 + Math.random() * 2.6,
              3.2,
              'rgba(248, 250, 252, 0.9)',
              'snow'
            );
          }
        } else if (
          scenario.elements.some((el) => el.elementId === 'el-leaf') &&
          Math.random() < 0.25
        ) {
          emitParticle(
            Math.random() * width,
            Math.random() * height * 0.45,
            80 + Math.random() * 60,
            65 + Math.random() * 55,
            3.5,
            2.4,
            '#D97706',
            'leaf'
          );
        }

        // Jetski water spray or tire skid smoke
        if (isWater && speedKmh > 35) {
          emitParticle(
            width * 0.5 + (Math.random() - 0.5) * 55,
            height - 32,
            (Math.random() - 0.5) * 140,
            -50 - Math.random() * 90,
            3 + Math.random() * 3,
            0.38,
            'rgba(224, 242, 254, 0.78)',
            'spray'
          );
        } else if (centripetal.isSkidding) {
          emitParticle(
            width * 0.5 + (Math.random() < 0.5 ? -36 : 36),
            height - 28,
            (Math.random() - 0.5) * 60,
            -25 - Math.random() * 40,
            5 + Math.random() * 4,
            0.45,
            'rgba(226, 232, 240, 0.65)',
            'smoke'
          );
        }

        // Update active pooled particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (!p.active) continue;
          p.x += p.vx * simDt;
          p.y += p.vy * simDt;
          p.life -= simDt;
          if (p.life <= 0 || p.y > height + 20 || p.x < -40 || p.x > width + 40) {
            p.active = false;
          }
        }

        // Update engine + skid audio
        enduranceAudio.updateEngine(
          gearInfo.rpm,
          gearInfo.redlineRpm,
          centripetal.skidIntensity,
          isWater,
          s
        );

        // Render frame
        const shakeMag = trauma * trauma * 10;
        renderEnduranceFrame(ctx, {
          width,
          height,
          timeSec: simTime,
          distanceM,
          playerX,
          speedKmh,
          maxSpeedKmh: vehicle.maxSpeedKmh,
          steerInput,
          isBraking: inp.brake || (inp.space && s.spaceAction === 'freio_especial'),
          isSkidding: centripetal.isSkidding,
          skidIntensity: centripetal.skidIntensity,
          currentCurve,
          currentHill,
          weather: currentWeather,
          weatherEnabled: s.weatherEffectsEnabled,
          quality: s.graphicsQuality,
          shakeX: (Math.random() - 0.5) * shakeMag,
          shakeY: (Math.random() - 0.5) * shakeMag,
          collisionFlash,
          checkpointDistRemainingM,
          scenario,
          modality,
          vehicle,
          playerColor: profile.selectedVehicleColor,
          rivals,
          roadsideProps,
          skyProps,
          particles,
          imageCache,
        });

        // Throttled HUD sync (~14Hz) so React stays lightweight
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.07) {
          hudSyncAccum = 0;
          setHud({
            speedKmh,
            maxSpeedKmh: vehicle.maxSpeedKmh,
            rpm: gearInfo.rpm,
            redlineRpm: gearInfo.redlineRpm,
            gear: gearInfo.gearLabel,
            throttlePct: throttle * 100,
            fuelPct,
            elapsedSeconds,
            score: computeEnduranceScore(elapsedSeconds),
            checkpointStage,
            checkpointTimeRemaining,
            checkpointDistRemainingM,
            checkpointTotalDistM,
            weather: currentWeather,
            skidIntensity: centripetal.skidIntensity,
            centripetalRatio: centripetal.centripetalRatio,
            overtakes,
            collisions,
            topSpeedKmh,
            offRoad,
            bannerText,
            bannerTone,
          });
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      enduranceAudio.stopEngine();
      enduranceAudio.stopMusic();
    };
  }, [
    elementsCatalog,
    modality,
    onFinishRace,
    profile.avatarId,
    profile.customAvatarDataUrl,
    profile.name,
    profile.selectedVehicleColor,
    profile.selectedWeather,
    runSeed,
    scenario,
    vehicle,
  ]);

  const weatherMeta = ENDURANCE_WEATHER_META[hud.weather];
  const isCriticalTime = hud.checkpointTimeRemaining <= 7;
  const showTouchControls = settings.controlMode !== 'teclado';
  const cpProgress =
    hud.checkpointTotalDistM > 0
      ? Math.max(
          0,
          Math.min(
            1,
            1 - hud.checkpointDistRemainingM / hud.checkpointTotalDistM
          )
        )
      : 0;

  const setTouchKey = (key: keyof EnduranceInputState, active: boolean) => {
    inputRef.current[key] = active;
  };

  return (
    <div
      data-testid="endurance-race-arena"
      className="w-full h-full flex flex-col bg-[#050A14] overflow-hidden relative select-none"
    >
      {/* Main Viewport Canvas Container */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="endurance-canvas"
          className="w-full h-full block"
        />

        {/* Top Perimeter HUD (pointer-events-none wrapper, zero backdrop-blur) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-1.5 sm:p-3 flex items-start justify-between gap-1.5 sm:gap-2">
          {/* Left Cluster: Score (= Total Time) + Weather + Stage */}
          <div className="bg-[#090F1B]/90 border border-slate-700/80 rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 text-white shadow-md min-w-0 shrink">
            <div className="flex items-baseline gap-2.5">
              <div>
                <div className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                  Pontos (Tempo)
                </div>
                <div
                  data-testid="endurance-score"
                  className="font-mono text-base sm:text-2xl font-black tabular-nums text-amber-400 leading-none whitespace-nowrap"
                >
                  {hud.score} <span className="text-[10px] sm:text-[11px] font-bold text-slate-300">pts</span>
                </div>
              </div>
              <div className="border-l border-slate-700 pl-2.5 hidden sm:block">
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Tempo Total
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-white leading-none mt-0.5">
                  {formatRaceClock(hud.elapsedSeconds)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] text-slate-300 mt-1 tabular-nums whitespace-nowrap">
              <span className="inline-flex items-center gap-1 font-semibold">
                {hud.weather === 'sol' ? (
                  <Sun className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                ) : hud.weather === 'chuva' ? (
                  <CloudRain className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
                ) : (
                  <CloudSnow className="w-3 h-3 text-slate-100 shrink-0" aria-hidden="true" />
                )}
                {weatherMeta.shortLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>Etapa {hud.checkpointStage}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{hud.overtakes} ultrap.</span>
            </div>
          </div>

          {/* Center Cluster: Checkpoint Countdown + Remaining Distance */}
          <div
            className={`rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 border text-center shadow-md shrink-0 ${
              isCriticalTime
                ? 'bg-rose-950/92 border-rose-500 text-white'
                : 'bg-[#090F1B]/90 border-slate-700/80 text-white'
            }`}
          >
            <div className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
              Checkpoint
            </div>
            <div
              data-testid="endurance-checkpoint-timer"
              className={`font-mono text-lg sm:text-3xl font-black tabular-nums leading-none ${
                isCriticalTime ? 'text-rose-300' : 'text-emerald-400'
              }`}
            >
              {hud.checkpointTimeRemaining.toFixed(1)}s
            </div>
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-1">
              <div className="w-12 sm:w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.02, cpProgress)})` }}
                />
              </div>
              <span
                data-testid="endurance-checkpoint-dist"
                className="font-mono text-[10px] sm:text-xs font-bold tabular-nums text-amber-300 whitespace-nowrap"
              >
                {Math.round(hud.checkpointDistRemainingM)}m
              </span>
            </div>
          </div>

          {/* Right Utility Controls (Audio + Pause) */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateSettings({
                  engineSoundEnabled: !settings.engineSoundEnabled,
                });
              }}
              aria-label={
                settings.engineSoundEnabled
                  ? 'Silenciar som do motor'
                  : 'Ativar som do motor'
              }
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#090F1B]/90 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
            >
              {settings.engineSoundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="endurance-pause-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                handleTogglePause();
              }}
              aria-label="Pausar corrida (ESC)"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#090F1B]/90 hover:bg-slate-800 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Non-blocking Event Banner (Checkpoint / Weather / Overtake) */}
        {hud.bannerText && phase === 'playing' && (
          <div className="pointer-events-none absolute inset-x-0 top-[76px] sm:top-24 flex justify-center px-3">
            <div
              className={`px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-xl font-display text-[11px] sm:text-sm font-black tracking-wide shadow-lg border text-center ${
                hud.bannerTone === 'checkpoint'
                  ? 'bg-emerald-600/95 border-emerald-400 text-white'
                  : hud.bannerTone === 'weather'
                    ? 'bg-sky-700/95 border-sky-400 text-white'
                    : 'bg-amber-500/95 border-amber-300 text-slate-950'
              }`}
            >
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* Mobile / Touch On-Screen Controls */}
        {showTouchControls && phase === 'playing' && (
          <div
            data-testid="endurance-touch-controls"
            className={`pointer-events-none absolute inset-x-0 bottom-2 px-2 sm:px-5 flex items-end justify-between ${
              settings.controlMode === 'ambos' ? 'md:hidden' : ''
            }`}
          >
            {/* Left/Right Steering */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label="Virar à esquerda"
                onPointerDown={() => setTouchKey('left', true)}
                onPointerUp={() => setTouchKey('left', false)}
                onPointerLeave={() => setTouchKey('left', false)}
                onPointerCancel={() => setTouchKey('left', false)}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-950/75 active:bg-blue-600 border border-slate-500/70 text-white flex items-center justify-center touch-none cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Virar à direita"
                onPointerDown={() => setTouchKey('right', true)}
                onPointerUp={() => setTouchKey('right', false)}
                onPointerLeave={() => setTouchKey('right', false)}
                onPointerCancel={() => setTouchKey('right', false)}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-950/75 active:bg-blue-600 border border-slate-500/70 text-white flex items-center justify-center touch-none cursor-pointer"
              >
                <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </button>
            </div>

            {/* Brake / Special / Accelerate Pedals */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                aria-label="Frear"
                onPointerDown={() => setTouchKey('brake', true)}
                onPointerUp={() => setTouchKey('brake', false)}
                onPointerLeave={() => setTouchKey('brake', false)}
                onPointerCancel={() => setTouchKey('brake', false)}
                className="px-2.5 sm:px-3 h-12 sm:h-14 rounded-2xl bg-rose-950/80 active:bg-rose-600 border border-rose-500/70 text-white font-display text-[11px] sm:text-xs font-black touch-none cursor-pointer"
              >
                FREAR
              </button>
              <button
                type="button"
                aria-label="Ação especial (Espaço)"
                onPointerDown={() => setTouchKey('space', true)}
                onPointerUp={() => setTouchKey('space', false)}
                onPointerLeave={() => setTouchKey('space', false)}
                onPointerCancel={() => setTouchKey('space', false)}
                className="px-2 sm:px-2.5 h-12 sm:h-14 rounded-2xl bg-amber-950/80 active:bg-amber-500 border border-amber-400/70 text-amber-200 font-display text-[10px] sm:text-[11px] font-black touch-none cursor-pointer"
              >
                ESP.
              </button>
              <button
                type="button"
                aria-label="Acelerar"
                onPointerDown={() => setTouchKey('accelerate', true)}
                onPointerUp={() => setTouchKey('accelerate', false)}
                onPointerLeave={() => setTouchKey('accelerate', false)}
                onPointerCancel={() => setTouchKey('accelerate', false)}
                className="px-3 sm:px-4 h-12 sm:h-14 rounded-2xl bg-emerald-700/85 active:bg-emerald-500 border border-emerald-400/80 text-white font-display text-[11px] sm:text-xs font-black touch-none cursor-pointer"
              >
                ACEL.
              </button>
            </div>
          </div>
        )}

        {/* PAUSE MODAL */}
        {phase === 'paused' && (
          <div
            data-testid="endurance-pause-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Corrida pausada"
            className="absolute inset-0 z-30 bg-slate-950/78 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm bg-[#0F172A] border border-slate-700 rounded-3xl p-6 text-white space-y-5 shadow-2xl">
              <div className="text-center space-y-1">
                <h2 className="font-display text-2xl font-black">Corrida Pausada</h2>
                <p className="text-xs text-slate-400">
                  {scenario.name} · {vehicle.name} · Etapa {hud.checkpointStage}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">
                    Tempo / Pontos
                  </div>
                  <div className="font-mono text-xl font-black text-amber-400 tabular-nums mt-0.5">
                    {hud.score} pts
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">
                    Ultrapassagens
                  </div>
                  <div className="font-mono text-xl font-black text-sky-400 tabular-nums mt-0.5">
                    {hud.overtakes}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  data-testid="endurance-resume-btn"
                  onClick={handleTogglePause}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  CONTINUAR CORRIDA
                </button>
                <button
                  type="button"
                  onClick={handleRestartRace}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-display text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  REINICIAR PISTA
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-display text-sm font-bold cursor-pointer"
                >
                  VOLTAR AO MENU
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER MODAL */}
        {phase === 'gameover' && finalRecord && (
          <div
            data-testid="endurance-gameover-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Fim de corrida"
            className="absolute inset-0 z-30 bg-slate-950/84 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md bg-[#0F172A] border border-slate-700 rounded-3xl p-6 text-white space-y-5 shadow-2xl">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-400 mx-auto mb-1">
                  <Flag className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-black">Tempo Esgotado!</h2>
                <p className="text-xs text-slate-300">
                  {finalRecord.playerName} · {finalRecord.vehicleName} ·{' '}
                  {finalRecord.scenarioName}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-900 border border-amber-500/40 p-3">
                  <div className="text-[10px] text-amber-300 uppercase font-bold">
                    Pontuação
                  </div>
                  <div className="font-mono text-2xl font-black text-amber-400 tabular-nums mt-0.5">
                    {finalRecord.score}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">
                    Tempo Total
                  </div>
                  <div className="font-mono text-xl font-black text-white tabular-nums mt-1">
                    {formatRaceClock(finalRecord.elapsedSeconds)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">
                    Checkpoints
                  </div>
                  <div className="font-mono text-xl font-black text-emerald-400 tabular-nums mt-1">
                    {finalRecord.checkpointsReached}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400 text-center tabular-nums">
                Ultrapassagens: {finalRecord.overtakes} · Colisões:{' '}
                {finalRecord.collisions} · Máx: {finalRecord.topSpeedKmh} km/h
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={handleRestartRace}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  CORRER NOVAMENTE
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenRanking}
                    className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-display text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" aria-hidden="true" />
                    RANKING
                  </button>
                  <button
                    type="button"
                    onClick={onExitToMenu}
                    className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-display text-xs font-bold cursor-pointer"
                  >
                    MENU PRINCIPAL
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Vehicle Instrument Cluster */}
      <EnduranceDashboard
        hud={hud}
        settings={settings}
        onShiftGear={handleShiftGear}
      />
    </div>
  );
}
