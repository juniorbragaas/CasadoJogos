import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterHomeGameCards,
  HOME_GAME_CARDS,
  normalizeSearchText,
} from './homeCatalog';

test('normalizeSearchText removes diacritics, trims, and lowercases text', () => {
  assert.equal(normalizeSearchText('  Lotofácil  Prêmios '), 'lotofacil  premios');
  assert.equal(normalizeSearchText('Roleta da Sorte'), 'roleta da sorte');
});

test('filterHomeGameCards returns all cards on empty query and matches accents/keywords accurately', () => {
  assert.equal(filterHomeGameCards('').length, HOME_GAME_CARDS.length);
  assert.equal(filterHomeGameCards('   ').length, HOME_GAME_CARDS.length);

  const megaMatch = filterHomeGameCards('mega-sena');
  assert.equal(megaMatch.length, 1);
  assert.equal(megaMatch[0].id, 'loterias');

  const lotofacilMatch = filterHomeGameCards('lotofacil');
  assert.equal(lotofacilMatch.length, 1);
  assert.equal(lotofacilMatch[0].id, 'loterias');

  const bingoMatch = filterHomeGameCards('bingo');
  assert.equal(bingoMatch.length, 1);
  assert.equal(bingoMatch[0].id, 'bingo');

  const roletaMatch = filterHomeGameCards('roleta da sorte');
  assert.equal(roletaMatch.length, 1);
  assert.equal(roletaMatch[0].id, 'roleta-russa');
  assert.equal(roletaMatch[0].title, 'Roleta da Sorte');

  const premiosMatch = filterHomeGameCards('premios');
  assert.equal(premiosMatch.length, 1);
  assert.equal(premiosMatch[0].id, 'roleta-russa');

  const bksMatch = filterHomeGameCards('baralho bks');
  assert.equal(bksMatch.length, 1);
  assert.equal(bksMatch[0].id, 'baralho-bks');
  assert.equal(bksMatch[0].title, 'BARALHO BKS');

  const bksShortMatch = filterHomeGameCards('bks');
  assert.equal(bksShortMatch.length, 1);
  assert.equal(bksShortMatch[0].id, 'baralho-bks');

  const memoriaMatch = filterHomeGameCards('jogo da memoria');
  assert.equal(memoriaMatch.length, 1);
  assert.equal(memoriaMatch[0].id, 'memoria');
  assert.equal(memoriaMatch[0].title, 'Jogo da Memória');

  const farkleMatch = filterHomeGameCards('farkle imagens');
  assert.equal(farkleMatch.length, 1);
  assert.equal(farkleMatch[0].id, 'farkle');
  assert.equal(farkleMatch[0].title, 'Farkle Imagens');

  const knightMatch = filterHomeGameCards('cavaleiro das cartas');
  assert.equal(knightMatch.length, 1);
  assert.equal(knightMatch[0].id, 'cavaleiro-cartas');
  assert.equal(knightMatch[0].title, 'CAVALEIRO DAS CARTAS');

  const letterRescueMatch = filterHomeGameCards('salve letras');
  assert.equal(letterRescueMatch.length, 1);
  assert.equal(letterRescueMatch[0].id, 'resgate-letras');
  assert.equal(letterRescueMatch[0].title, 'SALVE LETRAS');

  const jigsawMatch = filterHomeGameCards('monte quebra-cabeca');
  assert.equal(jigsawMatch.length, 1);
  assert.equal(jigsawMatch[0].id, 'quebra-cabeca');
  assert.equal(jigsawMatch[0].title, 'MONTE QUEBRA-CABEÇA');

  const dotsMatch = filterHomeGameCards('dots');
  assert.equal(dotsMatch.length, 1);
  assert.equal(dotsMatch[0].id, 'dots-batalha');
  assert.equal(dotsMatch[0].title, 'DOTS – BATALHA DE PONTOS');

  const enduranceMatch = filterHomeGameCards('endurance');
  assert.equal(enduranceMatch.length, 0);

  const snakeEduMatch = filterHomeGameCards('cobrinha');
  assert.equal(snakeEduMatch.length, 1);
  assert.equal(snakeEduMatch[0].id, 'cobrinha-educativa');
  assert.equal(snakeEduMatch[0].title, 'JOGO DA COBRINHA EDUCATIVA');

  const noMatch = filterHomeGameCards('xadrez impossivel');
  assert.equal(noMatch.length, 0);
});
