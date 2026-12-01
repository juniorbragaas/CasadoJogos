import Phaser from 'phaser';
import {
  buildWordBellyColorPlan,
  chooseFallingLetterChar,
  createMatchRuleState,
  DynamicMatchProfile,
  evaluateGroundHit,
  evaluateLetterCapture,
  generateDynamicMatchProfile,
  getMatchScoreBreakdown,
  getNextExpectedLetter,
  LETTER_RESCUE_AVATARS,
  LETTER_RESCUE_DURATION_SEC,
  LetterBellyColor,
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
  LetterRescueRuleState,
  MatchScoreBreakdown,
  pickRandomAnimalHeadId,
  WordBellyColorPlan,
} from '../../utils/letterRescueEngine';
import type { LetterRescueSfxType } from '../../utils/letterRescueAudio';
import skyBgAssetUrl from '../../assets/images/letter_rescue_sky_bg_1795813917420.jpg';

export const LETTER_RESCUE_SKY_BG_URL = skyBgAssetUrl;

export interface LetterRescueLiveHud {
  status: 'playing' | 'won' | 'lost';
  wordDisplay: string;
  displayChars: string[];
  capturedIndex: number;
  score: number;
  remainingSec: number;
  elapsedSec: number;
  correctCaptures: number;
  wrongCaptures: number;
  lostLetters: number;
  weatherLabel: DynamicMatchProfile['weatherLabel'];
  activeLettersCount: number;
}

export interface LetterRescueMatchSummary {
  outcome: 'won' | 'lost';
  wordDisplay: string;
  score: number;
  elapsedSec: number;
  lettersRescued: number;
  wordLength: number;
  errors: number;
  lostLetters: number;
  breakdown: MatchScoreBreakdown;
}

export interface LetterRescueSceneConfig {
  word: string;
  avatarId: LetterRescueAvatarId;
  equipmentId: LetterRescueEquipmentId;
  initialPaused?: boolean;
  onHudUpdate: (hud: LetterRescueLiveHud) => void;
  onSfx: (sfx: LetterRescueSfxType) => void;
  onMatchEnd: (summary: LetterRescueMatchSummary) => void;
}

interface FallingLetterActor {
  id: number;
  char: string;
  animalHeadId: LetterRescueAvatarId;
  bellyColor: LetterBellyColor;
  container: Phaser.GameObjects.Container;
  bodyGfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  baseX: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  driftVx: number;
  radius: number;
  state: 'falling' | 'captured_good' | 'captured_bad' | 'ground_hit';
  animTime: number;
  gfxAccum: number;
  expression: 'falling' | 'happy' | 'surprised';
  recoilTimer: number;
}

interface CloudActor {
  container: Phaser.GameObjects.Container;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  isStorm: boolean;
}

interface EquipmentShotState {
  active: boolean;
  phase: 'extending' | 'returning';
  originX: number;
  originY: number;
  tipX: number;
  tipY: number;
  dirX: number;
  dirY: number;
  maxDist: number;
  dist: number;
  speedExtend: number;
  speedReturn: number;
  caughtActor: FallingLetterActor | null;
  clawOpenAmount: number;
}

interface ParticleBurstItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  age: number;
  maxAge: number;
}

export class LetterRescuePhaserScene extends Phaser.Scene {
  private cfg!: LetterRescueSceneConfig;
  private ruleState!: LetterRescueRuleState;
  private profile!: DynamicMatchProfile;
  private wordColorPlan!: WordBellyColorPlan;

  private skyOverlayGfx!: Phaser.GameObjects.Graphics;
  private groundGfx!: Phaser.GameObjects.Graphics;
  private equipGfx!: Phaser.GameObjects.Graphics;
  private aimGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private playerContainer!: Phaser.GameObjects.Container;
  private playerGfx!: Phaser.GameObjects.Graphics;

  private letters: FallingLetterActor[] = [];
  private clouds: CloudActor[] = [];
  private particles: ParticleBurstItem[] = [];
  private nextLetterId = 1;
  private spawnTimerMs = 0;

  private playerX = 480;
  private playerY = 480;
  private aimX = 480;
  private aimY = 220;
  private playerBobPhase = 0;
  private playerSquash = 0;

  private shot: EquipmentShotState = {
    active: false,
    phase: 'extending',
    originX: 0,
    originY: 0,
    tipX: 0,
    tipY: 0,
    dirX: 0,
    dirY: -1,
    maxDist: 420,
    dist: 0,
    speedExtend: 940,
    speedReturn: 1120,
    caughtActor: null,
    clawOpenAmount: 1,
  };

  private isPaused = false;
  private initialLettersSeeded = false;
  private lastHudSignature = '';
  private lastCountdownBeepSec = 11;
  private matchEndEmitted = false;
  private keyLeft: Phaser.Input.Keyboard.Key | null = null;
  private keyRight: Phaser.Input.Keyboard.Key | null = null;
  private keyA: Phaser.Input.Keyboard.Key | null = null;
  private keyD: Phaser.Input.Keyboard.Key | null = null;
  private keySpace: Phaser.Input.Keyboard.Key | null = null;
  private elapsedVisualSec = 0;
  private playerGfxAccum = 0;

  constructor(config: LetterRescueSceneConfig) {
    super({ key: 'LetterRescueScene' });
    this.cfg = config;
    this.isPaused = Boolean(config.initialPaused);
  }

  create(): void {
    this.ruleState = createMatchRuleState(this.cfg.word, LETTER_RESCUE_DURATION_SEC);
    this.profile = generateDynamicMatchProfile();
    this.wordColorPlan = buildWordBellyColorPlan(this.ruleState.wordDisplay);
    this.matchEndEmitted = false;
    this.initialLettersSeeded = false;
    this.lastCountdownBeepSec = 11;
    this.lastHudSignature = '';

    const w = this.scale.width;
    const h = this.scale.height;
    this.playerX = w * 0.5;
    this.playerY = this.getGroundY() - 34;
    this.aimX = w * 0.5;
    this.aimY = h * 0.34;

    // 1. Dynamic weather tint veil (drawn once & on resize, over static sky backdrop)
    this.skyOverlayGfx = this.add.graphics().setDepth(2);
    this.redrawSkyOverlay();

    // 3. Meadow ground surface strip (depth 12)
    this.groundGfx = this.add.graphics().setDepth(12);
    this.redrawGround();

    // 4. Aim sightline & reticle (depth 18)
    this.aimGfx = this.add.graphics().setDepth(18);

    // 5. Equipment cable / spear / basket graphics (depth 24)
    this.equipGfx = this.add.graphics().setDepth(24);

    // 6. Player Animal Rescue Character (depth 26)
    this.playerContainer = this.add.container(this.playerX, this.playerY).setDepth(26);
    this.playerGfx = this.add.graphics();
    this.playerContainer.add(this.playerGfx);
    this.drawPlayerCharacter(0);

    // 7. Dynamic Occlusion Clouds (depth 32 — STRICTLY ABOVE falling letters at depth 20!)
    this.spawnInitialClouds();

    // 8. Particle burst layer (depth 40)
    this.fxGfx = this.add.graphics().setDepth(40);

    // 9. Seed 4 immediate falling letters only if match begins unpaused (otherwise wait for Start button)
    if (!this.isPaused) {
      this.seedInitialLetters();
    }

    // 10. Pointer & Keyboard Inputs
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPaused || this.ruleState.status !== 'playing') return;
      this.aimX = Phaser.Math.Clamp(pointer.x, 24, this.scale.width - 24);
      this.aimY = Phaser.Math.Clamp(pointer.y, 20, this.getGroundY() - 36);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isPaused || this.ruleState.status !== 'playing') return;
      if (pointer.rightButtonDown()) return;
      this.aimX = Phaser.Math.Clamp(pointer.x, 24, this.scale.width - 24);
      this.aimY = Phaser.Math.Clamp(pointer.y, 20, this.getGroundY() - 36);
      this.fireEquipment();
    });

    if (this.input.keyboard) {
      this.keyLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.keyRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    this.scale.on('resize', () => {
      this.redrawSkyOverlay();
      this.redrawGround();
      this.playerY = this.getGroundY() - 34;
      this.playerX = Phaser.Math.Clamp(this.playerX, 44, Math.max(44, this.scale.width - 44));
    });

    this.emitHud(true);
  }

  private seedInitialLetters(): void {
    if (this.initialLettersSeeded) return;
    this.initialLettersSeeded = true;
    for (let i = 0; i < 4; i++) {
      this.spawnFallingLetter(60 + i * 38);
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (!paused && !this.initialLettersSeeded && this.ruleState) {
      this.seedInitialLetters();
      this.emitHud(true);
    }
  }

  public triggerFireFromButton(): void {
    if (this.isPaused || this.ruleState.status !== 'playing') return;
    this.fireEquipment();
  }

  public getExpectedLetterPosition(): { x: number; y: number } | null {
    const expected = getNextExpectedLetter(this.ruleState);
    if (!expected) return null;
    const match = this.letters.find(
      (l) => l.state === 'falling' && l.char === expected && l.y > 40
    );
    return match ? { x: match.x, y: match.y } : null;
  }

  private getGroundY(): number {
    return Math.max(200, this.scale.height - 26);
  }

  private redrawSkyOverlay(): void {
    this.skyOverlayGfx.clear();
    if (this.profile.weatherLabel === 'Nuvens Carregadas') {
      this.skyOverlayGfx.fillStyle(0x1e293b, 0.14);
      this.skyOverlayGfx.fillRect(0, 0, this.scale.width, this.scale.height);
    }
  }

  private redrawGround(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const groundY = this.getGroundY();

    this.groundGfx.clear();
    // Soft soil shadow base
    this.groundGfx.fillStyle(0x14532d, 1);
    this.groundGfx.fillRect(0, groundY, w, h - groundY);
    // Lush bright meadow top grass lip
    this.groundGfx.fillStyle(0x22c55e, 1);
    this.groundGfx.fillRect(0, groundY, w, 9);
    // Crisp cartoon grass edge highlight
    this.groundGfx.lineStyle(2.5, 0x15803d, 1);
    this.groundGfx.lineBetween(0, groundY, w, groundY);
  }

  private spawnInitialClouds(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < this.profile.cloudCount; i++) {
      const isStorm = Math.random() < this.profile.stormCloudChance;
      const cw = 115 + Math.random() * 80;
      const ch = 46 + Math.random() * 24;
      const cx = (w / this.profile.cloudCount) * i + Math.random() * 90;
      const cy = 62 + Math.random() * Math.max(120, h * 0.42);
      const vx =
        (16 + Math.random() * 28) *
        (Math.random() < 0.5 ? 1 : -1) *
        (this.profile.weatherLabel === 'Vento Forte' ? 1.45 : 1);

      const container = this.add.container(cx, cy).setDepth(32);
      const g = this.add.graphics();
      this.drawCloudGraphic(g, cw, ch, isStorm);
      container.add(g);

      this.clouds.push({
        container,
        x: cx,
        y: cy,
        vx,
        width: cw,
        height: ch,
        isStorm,
      });
    }
  }

  private drawCloudGraphic(
    g: Phaser.GameObjects.Graphics,
    cw: number,
    ch: number,
    isStorm: boolean
  ): void {
    g.clear();
    const bodyColor = isStorm ? 0x64748b : 0xffffff;
    const shadeColor = isStorm ? 0x475569 : 0xe0f2fe;
    const outlineColor = isStorm ? 0x334155 : 0x7dd3fc;

    // Fluffy cloud puff silhouette (dense enough to genuinely hide letters passing behind!)
    g.fillStyle(shadeColor, isStorm ? 0.96 : 0.96);
    g.fillEllipse(0, 7, cw, ch * 0.72);
    g.fillStyle(bodyColor, isStorm ? 0.96 : 0.98);
    g.fillCircle(-cw * 0.28, 2, ch * 0.44);
    g.fillCircle(-cw * 0.08, -ch * 0.14, ch * 0.54);
    g.fillCircle(cw * 0.14, -ch * 0.08, ch * 0.48);
    g.fillCircle(cw * 0.29, 3, ch * 0.42);
    g.fillRoundedRect(-cw * 0.34, -1, cw * 0.68, ch * 0.45, 14);

    // Soft top highlight rim without cutting across the interior
    g.fillStyle(isStorm ? 0x94a3b8 : 0xffffff, 0.75);
    g.fillEllipse(-cw * 0.06, -ch * 0.28, cw * 0.32, ch * 0.22);
    void outlineColor;

    if (isStorm) {
      // Storm cloud cheeky zig-zag highlight
      g.fillStyle(0xfef08a, 0.9);
      g.fillTriangle(-4, ch * 0.12, 4, ch * 0.12, -2, ch * 0.34);
    }
  }

  private drawPlayerCharacter(bobOffset: number): void {
    const g = this.playerGfx;
    const info =
      LETTER_RESCUE_AVATARS.find((a) => a.id === this.cfg.avatarId) ??
      LETTER_RESCUE_AVATARS[0];
    const primary = Phaser.Display.Color.HexStringToColor(info.primaryColor).color;
    const secondary = Phaser.Display.Color.HexStringToColor(info.secondaryColor).color;

    g.clear();
    const yOff = bobOffset;

    // Soft ground shadow
    g.fillStyle(0x0f172a, 0.25);
    g.fillEllipse(0, 28, 48, 12);

    // Hero rescue vest / torso
    g.fillStyle(0x0284c7, 1);
    g.lineStyle(2.5, 0x0f172a, 1);
    g.fillRoundedRect(-17, 6 + yOff, 34, 21, 9);
    g.strokeRoundedRect(-17, 6 + yOff, 34, 21, 9);
    // Safety harness stripe
    g.fillStyle(0xfacc15, 1);
    g.fillRect(-15, 14 + yOff, 30, 4);

    // Animal ears (adapted by species)
    if (this.cfg.avatarId === 'coelho') {
      g.fillStyle(primary, 1);
      g.fillEllipse(-9, -24 + yOff, 10, 22);
      g.strokeEllipse(-9, -24 + yOff, 10, 22);
      g.fillEllipse(9, -24 + yOff, 10, 22);
      g.strokeEllipse(9, -24 + yOff, 10, 22);
    } else if (this.cfg.avatarId === 'gato' || this.cfg.avatarId === 'raposa') {
      g.fillStyle(primary, 1);
      g.fillTriangle(-19, -8 + yOff, -15, -24 + yOff, -5, -14 + yOff);
      g.strokeTriangle(-19, -8 + yOff, -15, -24 + yOff, -5, -14 + yOff);
      g.fillTriangle(19, -8 + yOff, 15, -24 + yOff, 5, -14 + yOff);
      g.strokeTriangle(19, -8 + yOff, 15, -24 + yOff, 5, -14 + yOff);
    } else if (this.cfg.avatarId === 'elefante') {
      g.fillStyle(primary, 1);
      g.fillEllipse(-22, -4 + yOff, 14, 22);
      g.strokeEllipse(-22, -4 + yOff, 14, 22);
      g.fillEllipse(22, -4 + yOff, 14, 22);
      g.strokeEllipse(22, -4 + yOff, 14, 22);
    } else {
      g.fillStyle(secondary, 1);
      g.fillCircle(-15, -15 + yOff, 7.5);
      g.strokeCircle(-15, -15 + yOff, 7.5);
      g.fillCircle(15, -15 + yOff, 7.5);
      g.strokeCircle(15, -15 + yOff, 7.5);
    }

    // Lion mane ring
    if (this.cfg.avatarId === 'leao') {
      g.fillStyle(secondary, 1);
      g.fillCircle(0, -5 + yOff, 22);
      g.strokeCircle(0, -5 + yOff, 22);
    }

    // Animal Head
    g.fillStyle(primary, 1);
    g.fillCircle(0, -5 + yOff, 18);
    g.strokeCircle(0, -5 + yOff, 18);

    // Muzzle / face patch
    g.fillStyle(this.cfg.avatarId === 'panda' ? 0xffffff : secondary, 0.85);
    g.fillEllipse(0, 1 + yOff, 18, 11);

    // Panda eye patches
    if (this.cfg.avatarId === 'panda') {
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(-7, -7 + yOff, 5.2);
      g.fillCircle(7, -7 + yOff, 5.2);
    }

    // Eyes looking slightly toward aim
    const lookAngle = Math.atan2(this.aimY - this.playerY, this.aimX - this.playerX);
    const lx = Math.cos(lookAngle) * 1.8;
    const ly = Math.sin(lookAngle) * 1.4;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(-6.5, -7 + yOff, 4);
    g.fillCircle(6.5, -7 + yOff, 4);
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(-6.5 + lx, -7 + ly + yOff, 2.2);
    g.fillCircle(6.5 + lx, -7 + ly + yOff, 2.2);

    // Cute nose & happy smile
    g.fillStyle(this.cfg.avatarId === 'pinguim' ? 0xf59e0b : 0x0f172a, 1);
    g.fillTriangle(-3, -1 + yOff, 3, -1 + yOff, 0, 2.5 + yOff);
    g.lineStyle(2, 0x0f172a, 1);
    g.beginPath();
    g.arc(0, 2.5 + yOff, 4.5, 0.2, Math.PI - 0.2);
    g.strokePath();
  }

  private spawnFallingLetter(initialY?: number): void {
    if (this.letters.length >= this.profile.maxConcurrentLetters) return;

    const activeChars = this.letters
      .filter((l) => l.state === 'falling')
      .map((l) => l.char);
    const char = chooseFallingLetterChar(
      this.ruleState,
      activeChars,
      this.profile.expectedLetterRatio
    );

    const w = this.scale.width;
    const margin = 56;
    const x = margin + Math.random() * Math.max(60, w - margin * 2);
    const y = initialY ?? -36 - Math.random() * 44;
    const vy =
      this.profile.fallSpeedMin +
      Math.random() * (this.profile.fallSpeedMax - this.profile.fallSpeedMin);
    const swayAmp = 14 + Math.random() * this.profile.lateralSwayIntensity;
    const swayFreq = 1.4 + Math.random() * 1.8;
    const driftVx = (Math.random() - 0.5) * 34;
    const radius = 33;

    const animalHeadId = pickRandomAnimalHeadId();
    const bellyColor = this.wordColorPlan.getBellyColorForChar(char);

    const container = this.add.container(x, y).setDepth(20);
    const bodyGfx = this.add.graphics();

    // Bold letter centered directly inside the character's square belly
    const letterText = this.add
      .text(0, 8, char, {
        fontFamily: '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif',
        fontSize: '30px',
        fontStyle: '900',
        color: '#FFFFFF',
        stroke: '#0F172A',
        strokeThickness: 5,
        align: 'center',
      })
      .setOrigin(0.5, 0.52);

    // Draw bodyGfx first (arms, legs, square belly, random animal head) and letter on top of square belly
    container.add([bodyGfx, letterText]);

    const actor: FallingLetterActor = {
      id: this.nextLetterId++,
      char,
      animalHeadId,
      bellyColor,
      container,
      bodyGfx,
      x,
      y,
      baseX: x,
      vy,
      swayAmp,
      swayFreq,
      swayPhase: Math.random() * Math.PI * 2,
      driftVx,
      radius,
      state: 'falling',
      animTime: Math.random() * 10,
      gfxAccum: 0,
      expression: 'falling',
      recoilTimer: 0,
    };

    this.drawLetterCharacterLimbsAndFace(actor);
    this.letters.push(actor);
  }

  private drawLetterCharacterLimbsAndFace(actor: FallingLetterActor): void {
    const g = actor.bodyGfx;
    g.clear();

    const t = actor.animTime;
    const happyRaise = actor.expression === 'happy' ? -10 : 0;
    const waveL = Math.sin(t * 9.5) * 7 + happyRaise;
    const waveR = Math.cos(t * 9.5) * 7 + happyRaise;
    const kickL = Math.sin(t * 8.5) * 5.5;
    const kickR = Math.sin(t * 8.5 + Math.PI) * 5.5;

    const animalInfo =
      LETTER_RESCUE_AVATARS.find((a) => a.id === actor.animalHeadId) ??
      LETTER_RESCUE_AVATARS[0];
    const headPrimary = Phaser.Display.Color.HexStringToColor(
      animalInfo.primaryColor
    ).color;
    const headSecondary = Phaser.Display.Color.HexStringToColor(
      animalInfo.secondaryColor
    ).color;
    const bellyFill = Phaser.Display.Color.HexStringToColor(
      actor.bellyColor.fill
    ).color;
    const bellyStroke = Phaser.Display.Color.HexStringToColor(
      actor.bellyColor.stroke
    ).color;
    const bellyAccent = Phaser.Display.Color.HexStringToColor(
      actor.bellyColor.accent
    ).color;

    // 1. Cartoon waving arms attached to sides of the square belly
    g.lineStyle(3.4, 0x0f172a, 1);
    // Left arm + paw/mitten
    g.lineBetween(-21, 5, -33, -1 + waveL);
    g.fillStyle(headPrimary, 1);
    g.fillCircle(-34, -1 + waveL, 4.6);
    g.strokeCircle(-34, -1 + waveL, 4.6);
    // Right arm + paw/mitten
    g.lineBetween(21, 5, 33, -1 + waveR);
    g.fillStyle(headPrimary, 1);
    g.fillCircle(34, -1 + waveR, 4.6);
    g.strokeCircle(34, -1 + waveR, 4.6);

    // 2. Cartoon kicking legs + shoes attached to bottom of square belly
    g.lineStyle(3.4, 0x0f172a, 1);
    g.lineBetween(-10, 28, -13 + kickL * 0.55, 40 + Math.abs(kickL) * 0.18);
    g.lineBetween(10, 28, 13 + kickR * 0.55, 40 + Math.abs(kickR) * 0.18);
    g.fillStyle(0xfacc15, 1);
    g.lineStyle(2.2, 0x0f172a, 1);
    g.fillEllipse(-14 + kickL * 0.55, 41, 10, 6);
    g.strokeEllipse(-14 + kickL * 0.55, 41, 10, 6);
    g.fillEllipse(14 + kickR * 0.55, 41, 10, 6);
    g.strokeEllipse(14 + kickR * 0.55, 41, 10, 6);

    // 3. SQUARE BELLY (barriga quadrada) in the exact color of the letter
    const bellySize = 42;
    const bx = -bellySize / 2;
    const by = -13;
    g.fillStyle(bellyFill, 1);
    g.fillRoundedRect(bx, by, bellySize, bellySize, 6);
    // Subtle top glossy highlight inside the square belly
    g.fillStyle(bellyAccent, 0.38);
    g.fillRoundedRect(bx + 3, by + 3, bellySize - 6, 9, 3);
    // Inner dark-tinted crisp border + outer cartoon ink border
    g.lineStyle(2.2, bellyStroke, 0.9);
    g.strokeRoundedRect(bx + 1.5, by + 1.5, bellySize - 3, bellySize - 3, 5);
    g.lineStyle(2.8, 0x0f172a, 1);
    g.strokeRoundedRect(bx, by, bellySize, bellySize, 6);

    // 4. RANDOM CARTOON ANIMAL HEAD perched right above the square belly
    this.drawRandomAnimalHead(
      g,
      actor.animalHeadId,
      headPrimary,
      headSecondary,
      actor.expression,
      0,
      -26
    );
  }

  private drawRandomAnimalHead(
    g: Phaser.GameObjects.Graphics,
    animalId: LetterRescueAvatarId,
    primary: number,
    secondary: number,
    expression: 'falling' | 'happy' | 'surprised',
    cx: number,
    cy: number
  ): void {
    g.lineStyle(2.2, 0x0f172a, 1);

    // Ears / Mane / Horns behind head
    if (animalId === 'leao') {
      g.fillStyle(secondary, 1);
      g.fillCircle(cx, cy, 18.5);
      g.strokeCircle(cx, cy, 18.5);
      g.fillStyle(primary, 1);
      g.fillCircle(cx - 12, cy - 11, 5.5);
      g.strokeCircle(cx - 12, cy - 11, 5.5);
      g.fillCircle(cx + 12, cy - 11, 5.5);
      g.strokeCircle(cx + 12, cy - 11, 5.5);
    } else if (animalId === 'coelho') {
      g.fillStyle(primary, 1);
      g.fillEllipse(cx - 7, cy - 19, 8.5, 19);
      g.strokeEllipse(cx - 7, cy - 19, 8.5, 19);
      g.fillEllipse(cx + 7, cy - 19, 8.5, 19);
      g.strokeEllipse(cx + 7, cy - 19, 8.5, 19);
      g.fillStyle(secondary, 1);
      g.fillEllipse(cx - 7, cy - 19, 4, 12);
      g.fillEllipse(cx + 7, cy - 19, 4, 12);
    } else if (animalId === 'gato' || animalId === 'raposa') {
      g.fillStyle(primary, 1);
      g.fillTriangle(cx - 15, cy - 3, cx - 13, cy - 20, cx - 3, cy - 11);
      g.strokeTriangle(cx - 15, cy - 3, cx - 13, cy - 20, cx - 3, cy - 11);
      g.fillTriangle(cx + 15, cy - 3, cx + 13, cy - 20, cx + 3, cy - 11);
      g.strokeTriangle(cx + 15, cy - 3, cx + 13, cy - 20, cx + 3, cy - 11);
      g.fillStyle(animalId === 'gato' ? 0xf9a8d4 : 0x0f172a, 1);
      g.fillTriangle(cx - 13, cy - 6, cx - 12, cy - 15, cx - 6, cy - 10);
      g.fillTriangle(cx + 13, cy - 6, cx + 12, cy - 15, cx + 6, cy - 10);
    } else if (animalId === 'cachorro') {
      g.fillStyle(secondary, 1);
      g.fillEllipse(cx - 15, cy + 1, 9, 17);
      g.strokeEllipse(cx - 15, cy + 1, 9, 17);
      g.fillEllipse(cx + 15, cy + 1, 9, 17);
      g.strokeEllipse(cx + 15, cy + 1, 9, 17);
    } else if (animalId === 'elefante') {
      g.fillStyle(primary, 1);
      g.fillEllipse(cx - 17, cy, 13, 19);
      g.strokeEllipse(cx - 17, cy, 13, 19);
      g.fillEllipse(cx + 17, cy, 13, 19);
      g.strokeEllipse(cx + 17, cy, 13, 19);
      g.fillStyle(secondary, 0.85);
      g.fillEllipse(cx - 16, cy + 1, 7, 12);
      g.fillEllipse(cx + 16, cy + 1, 7, 12);
    } else if (animalId === 'girafa') {
      g.lineStyle(2.8, 0x0f172a, 1);
      g.lineBetween(cx - 6, cy - 12, cx - 8, cy - 21);
      g.lineBetween(cx + 6, cy - 12, cx + 8, cy - 21);
      g.fillStyle(secondary, 1);
      g.fillCircle(cx - 8, cy - 21, 3.2);
      g.fillCircle(cx + 8, cy - 21, 3.2);
      g.lineStyle(2.2, 0x0f172a, 1);
      g.fillStyle(primary, 1);
      g.fillEllipse(cx - 14, cy - 9, 8, 5);
      g.strokeEllipse(cx - 14, cy - 9, 8, 5);
      g.fillEllipse(cx + 14, cy - 9, 8, 5);
      g.strokeEllipse(cx + 14, cy - 9, 8, 5);
    } else if (animalId === 'macaco') {
      g.fillStyle(primary, 1);
      g.fillCircle(cx - 15, cy - 1, 6.5);
      g.strokeCircle(cx - 15, cy - 1, 6.5);
      g.fillCircle(cx + 15, cy - 1, 6.5);
      g.strokeCircle(cx + 15, cy - 1, 6.5);
      g.fillStyle(secondary, 1);
      g.fillCircle(cx - 15, cy - 1, 3.5);
      g.fillCircle(cx + 15, cy - 1, 3.5);
    } else if (animalId !== 'pinguim') {
      // Tigre, Urso, Panda round top ears
      g.fillStyle(animalId === 'panda' ? 0x0f172a : primary, 1);
      g.fillCircle(cx - 12, cy - 11, 6.2);
      g.strokeCircle(cx - 12, cy - 11, 6.2);
      g.fillCircle(cx + 12, cy - 11, 6.2);
      g.strokeCircle(cx + 12, cy - 11, 6.2);
      if (animalId !== 'panda') {
        g.fillStyle(secondary, 1);
        g.fillCircle(cx - 12, cy - 11, 3.2);
        g.fillCircle(cx + 12, cy - 11, 3.2);
      }
    }

    // Main round animal head
    g.fillStyle(primary, 1);
    g.lineStyle(2.4, 0x0f172a, 1);
    g.fillCircle(cx, cy, 14.5);
    g.strokeCircle(cx, cy, 14.5);

    // Species facial details
    if (animalId === 'panda') {
      g.fillStyle(0x0f172a, 1);
      g.fillEllipse(cx - 5.5, cy - 1.5, 7.2, 8.2);
      g.fillEllipse(cx + 5.5, cy - 1.5, 7.2, 8.2);
    } else if (animalId === 'pinguim') {
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(cx, cy + 2.5, 19, 17);
    } else if (animalId === 'tigre') {
      g.fillStyle(0x0f172a, 1);
      g.fillRect(cx - 1.3, cy - 13, 2.6, 5.5);
      g.fillRect(cx - 6.5, cy - 11, 2.2, 4.5);
      g.fillRect(cx + 4.3, cy - 11, 2.2, 4.5);
    } else if (animalId === 'raposa') {
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(cx - 6.5, cy + 5.5, 10, 7.5);
      g.fillEllipse(cx + 6.5, cy + 5.5, 10, 7.5);
    } else if (animalId === 'macaco') {
      g.fillStyle(secondary, 1);
      g.fillEllipse(cx, cy + 3.5, 19, 12);
      g.fillCircle(cx - 4.5, cy - 2, 5.5);
      g.fillCircle(cx + 4.5, cy - 2, 5.5);
    } else if (animalId === 'girafa') {
      g.fillStyle(secondary, 0.85);
      g.fillCircle(cx - 8, cy - 6, 2.5);
      g.fillCircle(cx + 8, cy - 5, 2.2);
    } else if (animalId !== 'elefante') {
      // Soft snout / muzzle patch
      g.fillStyle(secondary, 0.85);
      g.fillEllipse(cx, cy + 4.5, 14, 8.5);
    }

    // Expressive cartoon eyes
    const eyeY = cy - 2.2;
    const eyeR = expression === 'surprised' ? 4.2 : 3.4;
    g.fillStyle(0xffffff, 1);
    g.lineStyle(1.6, 0x0f172a, 1);
    g.fillCircle(cx - 5.2, eyeY, eyeR);
    g.strokeCircle(cx - 5.2, eyeY, eyeR);
    g.fillCircle(cx + 5.2, eyeY, eyeR);
    g.strokeCircle(cx + 5.2, eyeY, eyeR);

    g.fillStyle(0x0f172a, 1);
    const pupilR = expression === 'surprised' ? 1.5 : 1.9;
    g.fillCircle(cx - 4.9, eyeY + 0.4, pupilR);
    g.fillCircle(cx + 5.5, eyeY + 0.4, pupilR);

    // Species nose / beak / elephant trunk + live emotional mouth
    if (animalId === 'pinguim') {
      g.fillStyle(0xf59e0b, 1);
      g.lineStyle(1.6, 0x0f172a, 1);
      g.fillTriangle(cx - 4.5, cy + 2, cx + 4.5, cy + 2, cx, cy + 7.5);
      g.strokeTriangle(cx - 4.5, cy + 2, cx + 4.5, cy + 2, cx, cy + 7.5);
    } else if (animalId === 'elefante') {
      g.fillStyle(primary, 1);
      g.lineStyle(1.8, 0x0f172a, 1);
      g.fillRoundedRect(cx - 3, cy + 1.5, 6, 10, 3);
      g.strokeRoundedRect(cx - 3, cy + 1.5, 6, 10, 3);
    } else {
      g.fillStyle(animalId === 'coelho' ? 0xf472b6 : 0x0f172a, 1);
      g.fillTriangle(cx - 2.6, cy + 2, cx + 2.6, cy + 2, cx, cy + 4.8);

      if (expression === 'happy') {
        g.fillStyle(0x16a34a, 1);
        g.lineStyle(1.6, 0x0f172a, 1);
        g.fillCircle(cx, cy + 7.5, 3.8);
        g.strokeCircle(cx, cy + 7.5, 3.8);
      } else if (expression === 'surprised') {
        g.fillStyle(0xef4444, 1);
        g.lineStyle(1.6, 0x0f172a, 1);
        g.fillCircle(cx, cy + 7.5, 3.4);
        g.strokeCircle(cx, cy + 7.5, 3.4);
      } else {
        g.lineStyle(1.8, 0x0f172a, 1);
        g.beginPath();
        g.arc(cx, cy + 5.6, 3.6, 0.2, Math.PI - 0.2);
        g.strokePath();
      }
    }
  }

  private fireEquipment(): void {
    if (this.shot.active || this.ruleState.status !== 'playing') return;

    const originX = this.playerX;
    const originY = this.playerY - 14;
    let dx = this.aimX - originX;
    let dy = this.aimY - originY;
    // Always fire upward into the sky
    if (dy > -24) dy = -120;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    const maxDist = Math.min(
      Math.hypot(this.scale.width, this.scale.height) * 0.92,
      Math.max(460, this.scale.height * 0.94)
    );

    this.shot = {
      active: true,
      phase: 'extending',
      originX,
      originY,
      tipX: originX,
      tipY: originY,
      dirX: dx,
      dirY: dy,
      maxDist,
      dist: 0,
      speedExtend:
        this.cfg.equipmentId === 'lanca'
          ? 1240
          : this.cfg.equipmentId === 'cesta'
            ? 960
            : 1020,
      speedReturn: 1220,
      caughtActor: null,
      clawOpenAmount: 1,
    };

    this.playerSquash = 1;
    this.cfg.onSfx(`launch-${this.cfg.equipmentId}` as LetterRescueSfxType);
  }

  private spawnParticles(x: number, y: number, colors: number[], count = 16): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 40,
        radius: 3 + Math.random() * 4.5,
        color: colors[i % colors.length],
        age: 0,
        maxAge: 0.42 + Math.random() * 0.25,
      });
    }
  }

  private spawnFloatingPopup(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Bricolage Grotesque", sans-serif',
        fontSize: '20px',
        fontStyle: '800',
        color,
        stroke: '#0F172A',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(45);

    this.tweens.add({
      targets: txt,
      y: y - 48,
      alpha: 0,
      duration: 760,
      ease: 'Cubic.Out',
      onComplete: () => txt.destroy(),
    });
  }

  update(_time: number, rawDeltaMs: number): void {
    if (this.isPaused) return;

    const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
    this.elapsedVisualSec += dt;

    // 1. Update Match Countdown Timer (40s)
    if (this.ruleState.status === 'playing') {
      const prevSec = Math.ceil(this.ruleState.remainingSec);
      this.ruleState.elapsedSec = Math.min(
        this.ruleState.durationSec,
        this.ruleState.elapsedSec + dt
      );
      this.ruleState.remainingSec = Math.max(
        0,
        this.ruleState.durationSec - this.ruleState.elapsedSec
      );
      const curSec = Math.ceil(this.ruleState.remainingSec);
      if (curSec <= 10 && curSec > 0 && curSec < prevSec && curSec < this.lastCountdownBeepSec) {
        this.lastCountdownBeepSec = curSec;
        this.cfg.onSfx('countdown-tick');
      }

      if (this.ruleState.remainingSec <= 0) {
        this.ruleState.status = 'lost';
        this.cfg.onSfx('time-up');
        this.finishMatch();
      }
    }

    // 2. Keyboard & Smooth Pointer Horizontal Movement for Player Animal
    const w = this.scale.width;
    let moveDir = 0;
    if (this.keyLeft?.isDown || this.keyA?.isDown) moveDir -= 1;
    if (this.keyRight?.isDown || this.keyD?.isDown) moveDir += 1;

    if (moveDir !== 0 && this.ruleState.status === 'playing') {
      this.playerX = Phaser.Math.Clamp(
        this.playerX + moveDir * 440 * dt,
        44,
        w - 44
      );
      this.aimX = Phaser.Math.Clamp(this.aimX + moveDir * 440 * dt, 24, w - 24);
      this.playerBobPhase += dt * 14;
    } else if (this.ruleState.status === 'playing') {
      // Smoothly follow pointer X so player stays aligned with aim
      const targetX = Phaser.Math.Clamp(this.aimX, 44, w - 44);
      const diff = targetX - this.playerX;
      if (Math.abs(diff) > 1.5) {
        const step = diff * Math.min(1, dt * 8.5);
        this.playerX += step;
        this.playerBobPhase += Math.abs(step) * 0.14;
      }
    }

    if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) {
      this.fireEquipment();
    }

    if (this.playerSquash > 0) {
      this.playerSquash = Math.max(0, this.playerSquash - dt * 5);
    }

    const bob = Math.sin(this.playerBobPhase) * 2.5;
    this.playerContainer.setPosition(this.playerX, this.playerY);
    this.playerContainer.setScale(
      1 + this.playerSquash * 0.12,
      1 - this.playerSquash * 0.1
    );
    this.playerGfxAccum += dt;
    if (this.playerGfxAccum >= 0.05) {
      this.playerGfxAccum = 0;
      this.drawPlayerCharacter(bob);
    }

    // 4. Move Clouds (dynamic visual occluders in front of letters)
    for (const cloud of this.clouds) {
      cloud.x += cloud.vx * dt;
      if (cloud.vx > 0 && cloud.x - cloud.width > w + 30) {
        cloud.x = -cloud.width;
      } else if (cloud.vx < 0 && cloud.x + cloud.width < -30) {
        cloud.x = w + cloud.width;
      }
      cloud.container.setPosition(
        cloud.x,
        cloud.y + Math.sin(this.elapsedVisualSec * 0.9 + cloud.y) * 4
      );
    }

    // 5. Spawn Falling Letters
    if (this.ruleState.status === 'playing') {
      this.spawnTimerMs += dt * 1000;
      if (this.spawnTimerMs >= this.profile.spawnIntervalMs) {
        this.spawnTimerMs = 0;
        this.spawnFallingLetter();
      }
    }

    // 6. Update Falling Letters & Ground Collisions
    const groundY = this.getGroundY();
    for (let i = this.letters.length - 1; i >= 0; i--) {
      const actor = this.letters[i];
      actor.animTime += dt;

      if (actor.state === 'falling') {
        actor.baseX += actor.driftVx * dt;
        if (actor.baseX < 46) {
          actor.baseX = 46;
          actor.driftVx = Math.abs(actor.driftVx);
        } else if (actor.baseX > w - 46) {
          actor.baseX = w - 46;
          actor.driftVx = -Math.abs(actor.driftVx);
        }

        actor.x = Phaser.Math.Clamp(
          actor.baseX +
            Math.sin(actor.animTime * actor.swayFreq + actor.swayPhase) *
              actor.swayAmp,
          36,
          w - 36
        );
        actor.y += actor.vy * dt;

        if (actor.recoilTimer > 0) {
          actor.recoilTimer = Math.max(0, actor.recoilTimer - dt);
          if (actor.recoilTimer === 0) {
            actor.expression = 'falling';
          }
        }

        const tilt =
          Math.sin(actor.animTime * actor.swayFreq + actor.swayPhase) * 0.14 +
          (actor.recoilTimer > 0 ? Math.sin(actor.recoilTimer * 48) * 0.28 : 0);
        actor.container.setPosition(actor.x, actor.y);
        actor.container.setRotation(tilt);
        actor.gfxAccum += dt;
        if (actor.gfxAccum >= 0.065) {
          actor.gfxAccum = 0;
          this.drawLetterCharacterLimbsAndFace(actor);
        }

        // Ground Impact Check
        if (actor.y + actor.radius >= groundY && this.ruleState.status === 'playing') {
          actor.state = 'ground_hit';
          const dropRes = evaluateGroundHit(this.ruleState, actor.char);
          this.cfg.onSfx('letter-lost');
          this.spawnParticles(
            actor.x,
            groundY - 4,
            dropRes.wasExpectedLetter
              ? [0xef4444, 0xfca5a5, 0xfacc15]
              : [0x94a3b8, 0xfef08a, 0x22c55e],
            dropRes.wasExpectedLetter ? 18 : 10
          );
          this.spawnFloatingPopup(
            actor.x,
            groundY - 22,
            dropRes.wasExpectedLetter ? 'PERDIDA! -100' : '-20',
            dropRes.wasExpectedLetter ? '#FCA5A5' : '#E2E8F0'
          );
          actor.container.destroy();
          this.letters.splice(i, 1);
          this.emitHud(true);
        }
      } else if (actor.state === 'captured_good') {
        actor.container.setPosition(actor.x, actor.y);
        actor.container.setScale(1.12);
        actor.container.setRotation(Math.sin(actor.animTime * 16) * 0.12);
        actor.gfxAccum += dt;
        if (actor.gfxAccum >= 0.065) {
          actor.gfxAccum = 0;
          this.drawLetterCharacterLimbsAndFace(actor);
        }
      }
    }

    // 7. Update Active Equipment Trajectory & Real Collision Detection
    this.updateEquipmentShot(dt);

    // 8. Draw Aim Sightline & Equipment
    this.drawAimReticle();
    this.drawEquipmentGraphics();

    // 9. Update & Render Particles
    this.fxGfx.clear();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      const alpha = Math.max(0, 1 - p.age / p.maxAge);
      this.fxGfx.fillStyle(p.color, alpha);
      this.fxGfx.fillCircle(p.x, p.y, p.radius * (0.4 + 0.6 * alpha));
    }

    // 10. Emit HUD only when displayed clock/score/progress actually changes
    this.emitHud(false);
  }

  private updateEquipmentShot(dt: number): void {
    if (!this.shot.active) return;

    this.shot.originX = this.playerX;
    this.shot.originY = this.playerY - 14;

    if (this.shot.phase === 'extending') {
      this.shot.dist += this.shot.speedExtend * dt;
      this.shot.tipX = this.shot.originX + this.shot.dirX * this.shot.dist;
      this.shot.tipY = this.shot.originY + this.shot.dirY * this.shot.dist;
      this.shot.clawOpenAmount = 1;

      // Real collision check against falling letter characters
      const tipHitRadius = this.cfg.equipmentId === 'cesta' ? 28 : 24;
      for (const actor of this.letters) {
        if (actor.state !== 'falling') continue;
        const distToLetter = Phaser.Math.Distance.Between(
          this.shot.tipX,
          this.shot.tipY,
          actor.x,
          actor.y
        );
        if (distToLetter <= actor.radius + tipHitRadius) {
          this.handleEquipmentCollision(actor);
          break;
        }
      }

      // Bounds / max distance check -> retract automatically
      if (
        this.shot.phase === 'extending' &&
        (this.shot.dist >= this.shot.maxDist ||
          this.shot.tipX < 10 ||
          this.shot.tipX > this.scale.width - 10 ||
          this.shot.tipY < 10)
      ) {
        this.shot.phase = 'returning';
      }
    } else {
      this.shot.dist = Math.max(0, this.shot.dist - this.shot.speedReturn * dt);
      this.shot.tipX = this.shot.originX + this.shot.dirX * this.shot.dist;
      this.shot.tipY = this.shot.originY + this.shot.dirY * this.shot.dist;
      this.shot.clawOpenAmount = this.shot.caughtActor ? 0.15 : 0.4;

      if (this.shot.caughtActor) {
        this.shot.caughtActor.x = this.shot.tipX;
        this.shot.caughtActor.y = this.shot.tipY;
      }

      if (this.shot.dist <= 8) {
        if (this.shot.caughtActor) {
          const idx = this.letters.indexOf(this.shot.caughtActor);
          if (idx >= 0) this.letters.splice(idx, 1);
          this.shot.caughtActor.container.destroy();
          this.shot.caughtActor = null;
        }
        this.shot.active = false;
      }
    }
  }

  private handleEquipmentCollision(actor: FallingLetterActor): void {
    const evalRes = evaluateLetterCapture(
      this.ruleState,
      actor.char,
      this.ruleState.elapsedSec
    );

    if (evalRes.accepted) {
      actor.state = 'captured_good';
      actor.expression = 'happy';
      this.drawLetterCharacterLimbsAndFace(actor);
      this.shot.caughtActor = actor;
      this.shot.phase = 'returning';
      this.shot.clawOpenAmount = 0.12;

      this.spawnParticles(
        actor.x,
        actor.y,
        [0x4ade80, 0xfacc15, 0x38bdf8, 0xffffff],
        22
      );
      this.spawnFloatingPopup(actor.x, actor.y - 16, `+100 (${actor.char})`, '#4ADE80');

      if (evalRes.completedWord) {
        this.cfg.onSfx('word-complete');
        this.spawnParticles(
          this.scale.width * 0.5,
          this.scale.height * 0.42,
          [0xfacc15, 0x4ade80, 0x38bdf8, 0xf43f5e, 0xa855f7],
          42
        );
        this.finishMatch();
      } else {
        this.cfg.onSfx('capture-correct');
      }
    } else {
      // Wrong letter: startled/surprised animation, NOT captured, equipment retracts
      actor.expression = 'surprised';
      actor.recoilTimer = 0.7;
      actor.vy *= 0.85;
      this.drawLetterCharacterLimbsAndFace(actor);
      this.shot.phase = 'returning';
      this.cfg.onSfx('capture-wrong');
      this.spawnParticles(actor.x, actor.y, [0xef4444, 0xfb923c, 0xfef08a], 14);
      this.spawnFloatingPopup(
        actor.x,
        actor.y - 18,
        `ERRADA! -50`,
        '#FCA5A5'
      );
    }

    this.emitHud(true);
  }

  private drawAimReticle(): void {
    const g = this.aimGfx;
    g.clear();
    if (this.ruleState.status !== 'playing') return;

    const ox = this.playerX;
    const oy = this.playerY - 14;
    // Dotted trajectory sightline from player to reticle
    const dx = this.aimX - ox;
    const dy = this.aimY - oy;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.min(18, Math.floor(dist / 26)));
    g.fillStyle(0xffffff, 0.55);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      g.fillCircle(ox + dx * t, oy + dy * t, 2.6);
    }

    // High-contrast circular reticle at aim point
    g.lineStyle(4, 0x0f172a, 0.75);
    g.strokeCircle(this.aimX, this.aimY, 18);
    g.lineStyle(2.4, 0xfef08a, 1);
    g.strokeCircle(this.aimX, this.aimY, 18);
    g.lineBetween(this.aimX - 24, this.aimY, this.aimX - 11, this.aimY);
    g.lineBetween(this.aimX + 11, this.aimY, this.aimX + 24, this.aimY);
    g.lineBetween(this.aimX, this.aimY - 24, this.aimX, this.aimY - 11);
    g.lineBetween(this.aimX, this.aimY + 11, this.aimX, this.aimY + 24);
  }

  private drawEquipmentGraphics(): void {
    const g = this.equipGfx;
    g.clear();
    if (!this.shot.active) return;

    const { originX, originY, tipX, tipY, dirX, dirY, clawOpenAmount } = this.shot;
    const angle = Math.atan2(dirY, dirX);
    const perpX = -dirY;
    const perpY = dirX;

    if (this.cfg.equipmentId === 'garra') {
      // Retractable mechanical steel cable
      g.lineStyle(5, 0x1e293b, 1);
      g.lineBetween(originX, originY, tipX, tipY);
      g.lineStyle(2.4, 0xcbd5e1, 1);
      g.lineBetween(originX, originY, tipX, tipY);

      // Articulated mechanical claw jaws opening & closing
      const spread = 8 + clawOpenAmount * 14;
      const tipFwdX = tipX + dirX * 16;
      const tipFwdY = tipY + dirY * 16;
      g.lineStyle(5, 0x0f172a, 1);
      g.lineBetween(tipX, tipY, tipX + perpX * spread + dirX * 6, tipY + perpY * spread + dirY * 6);
      g.lineBetween(tipX + perpX * spread + dirX * 6, tipY + perpY * spread + dirY * 6, tipFwdX + perpX * (spread * 0.45), tipFwdY + perpY * (spread * 0.45));
      g.lineBetween(tipX, tipY, tipX - perpX * spread + dirX * 6, tipY - perpY * spread + dirY * 6);
      g.lineBetween(tipX - perpX * spread + dirX * 6, tipY - perpY * spread + dirY * 6, tipFwdX - perpX * (spread * 0.45), tipFwdY - perpY * (spread * 0.45));

      g.lineStyle(2.6, 0xfacc15, 1);
      g.lineBetween(tipX, tipY, tipX + perpX * spread + dirX * 6, tipY + perpY * spread + dirY * 6);
      g.lineBetween(tipX, tipY, tipX - perpX * spread + dirX * 6, tipY - perpY * spread + dirY * 6);

      g.fillStyle(0x0284c7, 1);
      g.lineStyle(2.2, 0x0f172a, 1);
      g.fillCircle(tipX, tipY, 7.5);
      g.strokeCircle(tipX, tipY, 7.5);
    } else if (this.cfg.equipmentId === 'lanca') {
      // Glowing rescue tether + straight flying rescue spear
      g.lineStyle(3, 0xfed7aa, 0.75);
      g.lineBetween(originX, originY, tipX, tipY);

      const tailX = tipX - dirX * 36;
      const tailY = tipY - dirY * 36;
      g.lineStyle(6, 0x7c2d12, 1);
      g.lineBetween(tailX, tailY, tipX, tipY);
      g.lineStyle(3, 0xf97316, 1);
      g.lineBetween(tailX, tailY, tipX, tipY);

      // Spearhead triangle
      const p1x = tipX + dirX * 16;
      const p1y = tipY + dirY * 16;
      const p2x = tipX - dirX * 6 + perpX * 10;
      const p2y = tipY - dirY * 6 + perpY * 10;
      const p3x = tipX - dirX * 6 - perpX * 10;
      const p3y = tipY - dirY * 6 - perpY * 10;
      g.fillStyle(0xfacc15, 1);
      g.lineStyle(2.4, 0x0f172a, 1);
      g.fillTriangle(p1x, p1y, p2x, p2y, p3x, p3y);
      g.strokeTriangle(p1x, p1y, p2x, p2y, p3x, p3y);
    } else {
      // Rescue Basket with elastic rope & animated opening rim
      g.lineStyle(3.2, 0x065f46, 0.8);
      g.lineBetween(originX, originY, tipX, tipY);

      const rimW = 36 + clawOpenAmount * 8;
      const basketH = 26;
      const rx = tipX - rimW / 2;
      const ry = tipY - basketH / 2;

      g.fillStyle(0xf59e0b, 1);
      g.lineStyle(2.6, 0x0f172a, 1);
      g.fillRoundedRect(rx, ry + 4, rimW, basketH - 2, 8);
      g.strokeRoundedRect(rx, ry + 4, rimW, basketH - 2, 8);

      // Open basket rim ellipse
      g.fillStyle(0xfde68a, 1);
      g.fillEllipse(tipX, ry + 6, rimW + 4, 11);
      g.strokeEllipse(tipX, ry + 6, rimW + 4, 11);

      // Woven highlight lines
      g.lineStyle(1.8, 0x92400e, 0.9);
      g.lineBetween(rx + 6, ry + 15, rx + rimW - 6, ry + 15);
      g.lineBetween(rx + 8, ry + 21, rx + rimW - 8, ry + 21);

      // Keep angle referenced cleanly for lint hygiene
      void angle;
    }
  }

  private emitHud(force: boolean): void {
    const displayedSec = Math.ceil(this.ruleState.remainingSec);
    const sig = `${this.ruleState.status}|${this.ruleState.capturedIndex}|${this.ruleState.score}|${displayedSec}|${this.ruleState.lostLetters}`;
    if (!force && sig === this.lastHudSignature) return;
    this.lastHudSignature = sig;
    this.cfg.onHudUpdate({
      status: this.ruleState.status,
      wordDisplay: this.ruleState.wordDisplay,
      displayChars: this.ruleState.displayChars,
      capturedIndex: this.ruleState.capturedIndex,
      score: this.ruleState.score,
      remainingSec: this.ruleState.remainingSec,
      elapsedSec: this.ruleState.elapsedSec,
      correctCaptures: this.ruleState.correctCaptures,
      wrongCaptures: this.ruleState.wrongCaptures,
      lostLetters: this.ruleState.lostLetters,
      weatherLabel: this.profile.weatherLabel,
      activeLettersCount: this.letters.length,
    });
  }

  private finishMatch(): void {
    if (this.matchEndEmitted) return;
    this.matchEndEmitted = true;
    this.emitHud(true);

    const breakdown = getMatchScoreBreakdown(this.ruleState);
    this.cfg.onMatchEnd({
      outcome: this.ruleState.status === 'won' ? 'won' : 'lost',
      wordDisplay: this.ruleState.wordDisplay,
      score: this.ruleState.score,
      elapsedSec: Math.round(this.ruleState.elapsedSec * 10) / 10,
      lettersRescued: this.ruleState.capturedIndex,
      wordLength: this.ruleState.expectedChars.length,
      errors: this.ruleState.wrongCaptures,
      lostLetters: this.ruleState.lostLetters,
      breakdown,
    });
  }
}
