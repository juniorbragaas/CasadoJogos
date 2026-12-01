import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMatchRounds,
  compareCards,
  createMatchState,
  createShuffledDeck,
  formatBeatenRanges,
  formatCardNumber,
  getBeatenCards,
  getCardName,
  getLostToCards,
  isValidKnightMatchState,
  KNIGHT_DECK_SIZE,
  KNIGHT_LOSSES_PER_CARD,
  KNIGHT_WINS_PER_CARD,
  playRound,
  validatePlayerRoundsChoice,
} from './knightCardsEngine';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('1-6. All 100 cards, all 4,950 unique confrontations: 50 wins, 49 losses, card 100 beats 001..050, zero draws', () => {
  // Check every single card from 1 to 100
  for (let card = 1; card <= KNIGHT_DECK_SIZE; card++) {
    const beaten = getBeatenCards(card);
    const lostTo = getLostToCards(card);

    assert.equal(
      beaten.length,
      KNIGHT_WINS_PER_CARD,
      `Card ${card} must beat exactly 50 cards`
    );
    assert.equal(
      lostTo.length,
      KNIGHT_LOSSES_PER_CARD,
      `Card ${card} must lose to exactly 49 cards`
    );

    const uniqueBeaten = new Set(beaten);
    const uniqueLostTo = new Set(lostTo);
    assert.equal(uniqueBeaten.size, 50);
    assert.equal(uniqueLostTo.size, 49);
    assert.equal(uniqueBeaten.has(card), false);
    assert.equal(uniqueLostTo.has(card), false);

    // Every beaten card is won by `card` in compareCards(card, opp)
    for (const opp of beaten) {
      const result = compareCards(card, opp);
      assert.equal(result.winner, 'A');
      assert.equal(result.winnerCard, card);
      assert.equal(result.loserCard, opp);
    }

    // Every lostTo card beats `card` in compareCards(card, opp)
    for (const opp of lostTo) {
      const result = compareCards(card, opp);
      assert.equal(result.winner, 'B');
      assert.equal(result.winnerCard, opp);
      assert.equal(result.loserCard, card);
    }
  }

  // Test all 4,950 unique unordered pairs {a, b} with 1 <= a < b <= 100
  let totalUniqueConfrontations = 0;
  for (let a = 1; a <= KNIGHT_DECK_SIZE; a++) {
    for (let b = a + 1; b <= KNIGHT_DECK_SIZE; b++) {
      totalUniqueConfrontations++;
      const res = compareCards(a, b);
      assert.notEqual(
        res.winner,
        'draw',
        `Pair (${a}, ${b}) must never result in a draw`
      );
      assert.ok(res.winner === 'A' || res.winner === 'B');
      assert.ok(res.winnerCard === a || res.winnerCard === b);
    }
  }
  assert.equal(totalUniqueConfrontations, 4950);

  // Explicit mandatory check: Card 100 beats 001 through 050 and loses to 051 through 099
  for (let target = 1; target <= 50; target++) {
    const res = compareCards(100, target);
    assert.equal(res.winner, 'A', `Card 100 must beat ${formatCardNumber(target)}`);
  }
  for (let target = 51; target <= 99; target++) {
    const res = compareCards(100, target);
    assert.equal(res.winner, 'B', `Card 100 must lose to ${formatCardNumber(target)}`);
  }

  // Check card formatting & range labels
  assert.equal(getCardName(1), 'Elemento 001');
  assert.equal(getCardName(100), 'Elemento 100');
  assert.equal(formatBeatenRanges(1), '002 até 051');
  assert.equal(formatBeatenRanges(50), '051 até 100');
  assert.equal(formatBeatenRanges(70), '071 até 100 e 001 até 020');
  assert.equal(formatBeatenRanges(100), '001 até 050');
});

test('7. Independent decks contain 100 unique cards (1..100) with zero duplicates', () => {
  const rng = createSeededRandom(42);
  const deck1 = createShuffledDeck(rng);
  const deck2 = createShuffledDeck(rng);

  assert.equal(deck1.length, 100);
  assert.equal(deck2.length, 100);
  assert.equal(new Set(deck1).size, 100);
  assert.equal(new Set(deck2).size, 100);

  for (let n = 1; n <= 100; n++) {
    assert.ok(deck1.includes(n));
    assert.ok(deck2.includes(n));
  }

  // Independent shuffling should produce distinct orders
  const identicalPositions = deck1.filter((card, i) => card === deck2[i]).length;
  assert.ok(
    identicalPositions < 25,
    'Two independently shuffled decks should not share the same sequence'
  );
});

test('9-10. Only even round counts (2..100) are valid and total rounds is the arithmetic mean', () => {
  assert.equal(validatePlayerRoundsChoice(2).valid, true);
  assert.equal(validatePlayerRoundsChoice(10).valid, true);
  assert.equal(validatePlayerRoundsChoice(30).valid, true);
  assert.equal(validatePlayerRoundsChoice(100).valid, true);

  assert.equal(validatePlayerRoundsChoice(1).valid, false);
  assert.equal(validatePlayerRoundsChoice(3).valid, false);
  assert.equal(validatePlayerRoundsChoice(15).valid, false);
  assert.equal(validatePlayerRoundsChoice(99).valid, false);
  assert.equal(validatePlayerRoundsChoice(0).valid, false);
  assert.equal(validatePlayerRoundsChoice(102).valid, false);
  assert.equal(validatePlayerRoundsChoice(10.5).valid, false);

  // Example from specification: 10 and 30 -> 20
  const ex1 = calculateMatchRounds(10, 30);
  assert.equal(ex1.exactAverage, 20);
  assert.equal(ex1.totalRounds, 20);
  assert.equal(ex1.adjustedToEven, false);

  // Same choice: 20 and 20 -> 20
  const ex2 = calculateMatchRounds(20, 20);
  assert.equal(ex2.totalRounds, 20);
  assert.equal(ex2.adjustedToEven, false);

  // Odd midpoint of two even choices (10 + 12)/2 = 11 -> kept even (12) with flag
  const ex3 = calculateMatchRounds(10, 12);
  assert.equal(ex3.exactAverage, 11);
  assert.equal(ex3.totalRounds, 12);
  assert.equal(ex3.totalRounds % 2, 0);
  assert.equal(ex3.adjustedToEven, true);

  assert.throws(() => calculateMatchRounds(9, 10));
  assert.throws(() => calculateMatchRounds(10, 11));
});

test('8, 11-12. Full 100-round match: zero card reuse, winner gets next deck choice, scores and match end behave accurately', () => {
  const rng = createSeededRandom(2026);
  let state = createMatchState(
    {
      player1Name: 'Arthur',
      player2Name: 'Lancelot',
      player1RoundsChoice: 100,
      player2RoundsChoice: 100,
    },
    rng
  );

  assert.equal(state.totalRounds, 100);
  assert.equal(state.deck1.length, 100);
  assert.equal(state.deck2.length, 100);
  assert.equal(isValidKnightMatchState(state), true);

  const seenFromDeck1 = new Set<number>();
  const seenFromDeck2 = new Set<number>();

  for (let round = 1; round <= 100; round++) {
    const choice = round % 2 === 0 ? 'opponent' : 'own';
    const chooserBefore = state.currentChooser;
    const p1ScoreBefore = state.p1Score;
    const p2ScoreBefore = state.p2Score;

    const { nextState, record } = playRound(state, choice, rng);

    assert.equal(record.roundNumber, round);
    assert.equal(record.chooser, chooserBefore);
    assert.equal(record.deckChoice, choice);

    // One card must come from Deck 1 and one from Deck 2
    assert.notEqual(record.p1SourceDeck, record.p2SourceDeck);

    const cardFromDeck1 =
      record.p1SourceDeck === 'p1' ? record.p1Card : record.p2Card;
    const cardFromDeck2 =
      record.p1SourceDeck === 'p2' ? record.p1Card : record.p2Card;

    // Never reuse any card in either deck
    assert.equal(seenFromDeck1.has(cardFromDeck1), false);
    assert.equal(seenFromDeck2.has(cardFromDeck2), false);
    seenFromDeck1.add(cardFromDeck1);
    seenFromDeck2.add(cardFromDeck2);

    assert.equal(nextState.deck1.length, 100 - round);
    assert.equal(nextState.deck2.length, 100 - round);
    assert.equal(nextState.usedDeck1.length, round);
    assert.equal(nextState.usedDeck2.length, round);

    // Verify scoreboard updates and chooser right transfer
    if (record.winner === 'p1') {
      assert.equal(nextState.p1Score, p1ScoreBefore + 1);
      assert.equal(nextState.p2Score, p2ScoreBefore);
      assert.equal(nextState.currentChooser, 'p1');
    } else if (record.winner === 'p2') {
      assert.equal(nextState.p2Score, p2ScoreBefore + 1);
      assert.equal(nextState.p1Score, p1ScoreBefore);
      assert.equal(nextState.currentChooser, 'p2');
    } else {
      // Exceptional identical card draw keeps chooser right with round initiator
      assert.equal(record.p1Card, record.p2Card);
      assert.equal(nextState.p1Score, p1ScoreBefore);
      assert.equal(nextState.p2Score, p2ScoreBefore);
      assert.equal(nextState.currentChooser, chooserBefore);
    }

    state = nextState;
  }

  assert.equal(state.status, 'finished');
  assert.equal(state.deck1.length, 0);
  assert.equal(state.deck2.length, 0);
  assert.equal(seenFromDeck1.size, 100);
  assert.equal(seenFromDeck2.size, 100);

  if (state.p1Score > state.p2Score) {
    assert.equal(state.matchWinner, 'p1');
  } else if (state.p2Score > state.p1Score) {
    assert.equal(state.matchWinner, 'p2');
  } else {
    assert.equal(state.matchWinner, 'draw');
  }

  // Block any further draws once finished
  assert.throws(() => playRound(state, 'own', rng));
});
