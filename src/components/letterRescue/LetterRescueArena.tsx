import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import Phaser from 'phaser';
import type {
  LetterRescueAvatarId,
  LetterRescueEquipmentId,
} from '../../utils/letterRescueEngine';
import type { LetterRescueSfxType } from '../../utils/letterRescueAudio';
import {
  LETTER_RESCUE_SKY_BG_URL,
  LetterRescueLiveHud,
  LetterRescueMatchSummary,
  LetterRescuePhaserScene,
} from './LetterRescuePhaserScene';

export interface LetterRescueArenaHandle {
  fireEquipment: () => void;
}

interface LetterRescueArenaProps {
  matchKey: number;
  word: string;
  avatarId: LetterRescueAvatarId;
  equipmentId: LetterRescueEquipmentId;
  paused: boolean;
  onHudUpdate: (hud: LetterRescueLiveHud) => void;
  onSfx: (sfx: LetterRescueSfxType) => void;
  onMatchEnd: (summary: LetterRescueMatchSummary) => void;
}

export const LetterRescueArena = forwardRef<
  LetterRescueArenaHandle,
  LetterRescueArenaProps
>(function LetterRescueArena(
  {
    matchKey,
    word,
    avatarId,
    equipmentId,
    paused,
    onHudUpdate,
    onSfx,
    onMatchEnd,
  },
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<LetterRescuePhaserScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const callbacksRef = useRef({ onHudUpdate, onSfx, onMatchEnd });
  callbacksRef.current = { onHudUpdate, onSfx, onMatchEnd };
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useImperativeHandle(
    ref,
    () => ({
      fireEquipment: () => {
        sceneRef.current?.triggerFireFromButton();
      },
    }),
    []
  );

  // Mount isolated Phaser 3 game instance once per matchKey
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width || window.innerWidth || 960));
    const height = Math.max(280, Math.round(rect.height || 480));

    const scene = new LetterRescuePhaserScene({
      word,
      avatarId,
      equipmentId,
      initialPaused: pausedRef.current,
      onHudUpdate: (hud) => callbacksRef.current.onHudUpdate(hud),
      onSfx: (sfx) => callbacksRef.current.onSfx(sfx),
      onMatchEnd: (summary) => callbacksRef.current.onMatchEnd(summary),
    });
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: container,
      width,
      height,
      transparent: true,
      banner: false,
      scene: [scene],
      scale: {
        mode: Phaser.Scale.NONE,
      },
      fps: {
        target: 40,
        limit: 42,
      },
    });
    gameRef.current = game;

    const resizeObserver = new ResizeObserver(() => {
      const nextRect = container.getBoundingClientRect();
      const nw = Math.max(320, Math.round(nextRect.width));
      const nh = Math.max(260, Math.round(nextRect.height));
      if (gameRef.current && (nw !== gameRef.current.scale.width || nh !== gameRef.current.scale.height)) {
        gameRef.current.scale.resize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      sceneRef.current = null;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [matchKey, word, avatarId, equipmentId]);

  useEffect(() => {
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#38BDF8]">
      <img
        src={LETTER_RESCUE_SKY_BG_URL}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
      />
      <div
        ref={mountRef}
        data-testid="letter-rescue-phaser-stage"
        className="relative z-10 w-full h-full overflow-hidden touch-none select-none cursor-crosshair"
      />
    </div>
  );
});
