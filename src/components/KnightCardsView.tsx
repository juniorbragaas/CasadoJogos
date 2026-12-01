import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CreateKnightMatchConfig,
  createMatchState,
  DeckChoice,
  KnightMatchState,
  KnightPlayerId,
  KnightRoundRecord,
  loadPersistedKnightMatch,
  playRound,
  savePersistedKnightMatch,
} from '../utils/knightCardsEngine';
import { playKnightSfx } from '../utils/knightCardsAudio';
import {
  createDefaultKnightDeckSnapshot,
  fetchKnightCustomDeck,
  KnightCustomDeckSnapshot,
  KnightPlayerProfileId,
  saveKnightPlayerProfile,
} from '../utils/knightCardsApi';
import { resolveKnightPlayerAvatarUrl } from '../utils/knightPlayerAvatars';
import { KnightSetupPanel } from './knight/KnightSetupPanel';
import { DuelAnimationStage, KnightDuelArena } from './knight/KnightDuelArena';
import { KnightMatchSummaryModal } from './knight/KnightMatchSummaryModal';
import { KnightCardEditorModal } from './knight/KnightCardEditorModal';
import { KnightPlayerEditorModal } from './knight/KnightPlayerEditorModal';

export function KnightCardsView() {
  const [match, setMatch] = useState<KnightMatchState | null>(() => {
    const saved = loadPersistedKnightMatch();
    if (saved) return saved;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return createMatchState({
          player1Name: 'Cavaleiro Viking',
          player2Name: 'Cavaleiro Romano',
          player1RoundsChoice: 10,
          player2RoundsChoice: 10,
        });
      }
    }
    return null;
  });

  const [lastConfig, setLastConfig] = useState<CreateKnightMatchConfig>(() => {
    const saved = loadPersistedKnightMatch();
    if (saved) {
      return {
        player1Name: saved.player1Name,
        player2Name: saved.player2Name,
        player1RoundsChoice: saved.player1RoundsChoice,
        player2RoundsChoice: saved.player2RoundsChoice,
      };
    }
    return {
      player1Name: 'Cavaleiro Viking',
      player2Name: 'Cavaleiro Romano',
      player1RoundsChoice: 10,
      player2RoundsChoice: 10,
    };
  });

  const [stage, setStage] = useState<DuelAnimationStage>(() => {
    const saved = loadPersistedKnightMatch();
    if (saved && saved.history.length > 0 && saved.status === 'finished') {
      return 'resolved';
    }
    return 'idle';
  });

  const [activeRecord, setActiveRecord] = useState<KnightRoundRecord | null>(
    () => {
      const saved = loadPersistedKnightMatch();
      if (saved && saved.history.length > 0 && saved.status === 'finished') {
        return saved.history[saved.history.length - 1];
      }
      return null;
    }
  );

  const [highlightedDeck, setHighlightedDeck] = useState<KnightPlayerId | null>(
    null
  );
  const [summaryModalOpen, setSummaryModalOpen] = useState<boolean>(() => {
    const saved = loadPersistedKnightMatch();
    return Boolean(saved && saved.status === 'finished');
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [playerEditorOpen, setPlayerEditorOpen] = useState(false);
  const [playerEditorTarget, setPlayerEditorTarget] =
    useState<KnightPlayerProfileId>('p1');
  const [deckSnapshot, setDeckSnapshot] = useState<KnightCustomDeckSnapshot>(
    () => createDefaultKnightDeckSnapshot()
  );

  const timersRef = useRef<number[]>([]);
  const pendingFinishedRef = useRef<boolean>(false);

  // Load saved custom cards & player profiles from SQLite database
  useEffect(() => {
    let active = true;
    fetchKnightCustomDeck()
      .then((snapshot) => {
        if (!active) return;
        setDeckSnapshot(snapshot);
        setLastConfig((prev) => ({
          ...prev,
          player1Name: snapshot.players.p1.name,
          player2Name: snapshot.players.p2.name,
        }));
      })
      .catch(() => {
        // Keep default built-in elemental cards & 3D Viking/Roman knights if server is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Persist match automatically on every state update so refreshing preserves full progress
  useEffect(() => {
    savePersistedKnightMatch(match);
  }, [match]);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!match) {
      document.body.dataset.state = 'title';
    } else if (match.status === 'finished' && summaryModalOpen) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
    return () => {
      delete document.body.dataset.state;
    };
  }, [match, summaryModalOpen]);

  const handleOpenPlayerEditor = useCallback(
    (playerId: KnightPlayerProfileId) => {
      setPlayerEditorTarget(playerId);
      setPlayerEditorOpen(true);
    },
    []
  );

  const handlePlayerSaved = useCallback(
    (playerId: KnightPlayerProfileId, name: string) => {
      setLastConfig((prev) =>
        playerId === 'p1'
          ? { ...prev, player1Name: name }
          : { ...prev, player2Name: name }
      );
      setMatch((prev) => {
        if (!prev) return prev;
        return playerId === 'p1'
          ? { ...prev, player1Name: name }
          : { ...prev, player2Name: name };
      });
    },
    []
  );

  const handleStartMatch = useCallback(
    (config: CreateKnightMatchConfig) => {
      clearTimers();
      const freshMatch = createMatchState(config);
      setLastConfig(config);
      setMatch(freshMatch);
      setStage('idle');
      setActiveRecord(null);
      setHighlightedDeck(null);
      setSummaryModalOpen(false);
      pendingFinishedRef.current = false;

      // Keep edited player names synced to SQLite when starting from Setup
      const syncPromises: Promise<unknown>[] = [];
      if (config.player1Name !== deckSnapshot.players.p1.name) {
        syncPromises.push(
          saveKnightPlayerProfile('p1', { name: config.player1Name }).then(
            (updated) =>
              setDeckSnapshot({
                cards: updated.cards,
                backImageUrl: updated.backImageUrl,
                players: updated.players,
              })
          )
        );
      }
      if (config.player2Name !== deckSnapshot.players.p2.name) {
        syncPromises.push(
          saveKnightPlayerProfile('p2', { name: config.player2Name }).then(
            (updated) =>
              setDeckSnapshot({
                cards: updated.cards,
                backImageUrl: updated.backImageUrl,
                players: updated.players,
              })
          )
        );
      }
      if (syncPromises.length > 0) {
        void Promise.allSettled(syncPromises);
      }
    },
    [clearTimers, deckSnapshot.players.p1.name, deckSnapshot.players.p2.name]
  );

  const finalizeRoundAnimation = useCallback(
    (record: KnightRoundRecord, matchJustFinished: boolean) => {
      clearTimers();
      setHighlightedDeck(null);
      setStage('resolved');
      if (record.winner === 'draw') {
        playKnightSfx('defeat', soundEnabled);
      } else {
        playKnightSfx('victory', soundEnabled);
      }

      if (matchJustFinished) {
        const endTimer = window.setTimeout(() => {
          playKnightSfx('matchEnd', soundEnabled);
          setSummaryModalOpen(true);
        }, 900);
        timersRef.current.push(endTimer);
      }
    },
    [clearTimers, soundEnabled]
  );

  const handleChooseDeck = useCallback(
    (choice: DeckChoice) => {
      if (!match || match.status !== 'playing' || stage !== 'idle') return;
      clearTimers();

      const { nextState, record } = playRound(match, choice);
      const matchJustFinished = nextState.status === 'finished';
      pendingFinishedRef.current = matchJustFinished;

      setMatch(nextState);
      setActiveRecord(record);
      setHighlightedDeck(record.chosenDeckOwner);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        finalizeRoundAnimation(record, matchJustFinished);
        return;
      }

      setStage('deck-highlight');

      const tDraw = window.setTimeout(() => {
        setStage('drawing');
        playKnightSfx('draw', soundEnabled);
      }, 300);

      const tMove = window.setTimeout(() => {
        setStage('moving');
      }, 640);

      const tFlip = window.setTimeout(() => {
        setStage('flipping');
        playKnightSfx('reveal', soundEnabled);
      }, 1020);

      const tClash = window.setTimeout(() => {
        setStage('clashing');
        playKnightSfx('clash', soundEnabled);
      }, 1580);

      const tResolve = window.setTimeout(() => {
        finalizeRoundAnimation(record, matchJustFinished);
      }, 2020);

      timersRef.current.push(tDraw, tMove, tFlip, tClash, tResolve);
    },
    [clearTimers, finalizeRoundAnimation, match, soundEnabled, stage]
  );

  const handleSkipAnimation = useCallback(() => {
    if (!activeRecord) return;
    finalizeRoundAnimation(activeRecord, pendingFinishedRef.current);
  }, [activeRecord, finalizeRoundAnimation]);

  const handleNextRound = useCallback(() => {
    if (!match || match.status !== 'playing') return;
    clearTimers();
    setStage('idle');
    setActiveRecord(null);
    setHighlightedDeck(null);
  }, [clearTimers, match]);

  const handleRematch = useCallback(() => {
    handleStartMatch(lastConfig);
  }, [handleStartMatch, lastConfig]);

  const handleNewSetup = useCallback(() => {
    clearTimers();
    setMatch(null);
    setStage('idle');
    setActiveRecord(null);
    setHighlightedDeck(null);
    setSummaryModalOpen(false);
    pendingFinishedRef.current = false;
  }, [clearTimers]);

  const customizedCount = Object.keys(deckSnapshot.cards).length;
  const player1AvatarUrl = resolveKnightPlayerAvatarUrl(
    'p1',
    deckSnapshot.players.p1.avatarUrl
  );
  const player2AvatarUrl = resolveKnightPlayerAvatarUrl(
    'p2',
    deckSnapshot.players.p2.avatarUrl
  );

  return (
    <>
      {!match ? (
        <KnightSetupPanel
          initialPlayer1Name={lastConfig.player1Name}
          initialPlayer2Name={lastConfig.player2Name}
          initialP1Rounds={lastConfig.player1RoundsChoice}
          initialP2Rounds={lastConfig.player2RoundsChoice}
          player1AvatarUrl={player1AvatarUrl}
          player2AvatarUrl={player2AvatarUrl}
          customizedCardsCount={customizedCount}
          onOpenCardEditor={() => setEditorOpen(true)}
          onOpenPlayerEditor={handleOpenPlayerEditor}
          onStartMatch={handleStartMatch}
        />
      ) : (
        <>
          <KnightDuelArena
            match={match}
            deckSnapshot={deckSnapshot}
            stage={stage}
            activeRecord={activeRecord}
            highlightedDeck={highlightedDeck}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onChooseDeck={handleChooseDeck}
            onSkipAnimation={handleSkipAnimation}
            onNextRound={handleNextRound}
            onOpenSummary={() => setSummaryModalOpen(true)}
            onOpenCardEditor={() => setEditorOpen(true)}
            onOpenPlayerEditor={handleOpenPlayerEditor}
            onNewMatch={handleNewSetup}
          />

          {match.status === 'finished' && summaryModalOpen && (
            <KnightMatchSummaryModal
              match={match}
              player1AvatarUrl={player1AvatarUrl}
              player2AvatarUrl={player2AvatarUrl}
              onRematch={handleRematch}
              onNewSetup={handleNewSetup}
            />
          )}
        </>
      )}

      <KnightCardEditorModal
        isOpen={editorOpen}
        deckSnapshot={deckSnapshot}
        onDeckSnapshotChange={setDeckSnapshot}
        onClose={() => setEditorOpen(false)}
      />

      <KnightPlayerEditorModal
        isOpen={playerEditorOpen}
        initialPlayerId={playerEditorTarget}
        deckSnapshot={deckSnapshot}
        onDeckSnapshotChange={setDeckSnapshot}
        onPlayerSaved={handlePlayerSaved}
        onClose={() => setPlayerEditorOpen(false)}
      />
    </>
  );
}
