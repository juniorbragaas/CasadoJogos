import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCentripetalPhysics,
  computeEnduranceScore,
  computeGearAndRpm,
  getRivalColorPalette,
  resolveDynamicWeather,
  sortEnduranceRanking,
  stepCheckpointState,
} from './endurancePhysics';
import { DEFAULT_ENDURANCE_MODALITIES } from './enduranceCatalog';
import { EnduranceRaceRecord } from '../types/enduranceTypes';

test('scoring depends EXCLUSIVELY on total elapsed race time in seconds', () => {
  assert.equal(computeEnduranceScore(0), 0);
  assert.equal(computeEnduranceScore(59.9), 59);
  assert.equal(computeEnduranceScore(60), 60);
  assert.equal(computeEnduranceScore(120.4), 120);
  assert.equal(computeEnduranceScore(300.99), 300);
  assert.equal(computeEnduranceScore(-10), 0);
});

test('centripetal physics F = m * v² / r triggers skid under rain/snow and tight fast curves', () => {
  const straightDry = computeCentripetalPhysics({
    massKg: 1300,
    speedKmh: 240,
    curveStrength: 0,
    weather: 'sol',
    handlingRating: 80,
    isAquatic: false,
    steerInput: 0,
  });
  assert.equal(straightDry.centripetalForceN, 0);
  assert.equal(straightDry.isSkidding, false);

  const curveDry = computeCentripetalPhysics({
    massKg: 1300,
    speedKmh: 220,
    curveStrength: 1.2,
    weather: 'sol',
    handlingRating: 80,
    isAquatic: false,
    steerInput: 0,
  });
  const curveRain = computeCentripetalPhysics({
    massKg: 1300,
    speedKmh: 220,
    curveStrength: 1.2,
    weather: 'chuva',
    handlingRating: 80,
    isAquatic: false,
    steerInput: 0,
  });
  const curveSnow = computeCentripetalPhysics({
    massKg: 1300,
    speedKmh: 220,
    curveStrength: 1.2,
    weather: 'neve',
    handlingRating: 80,
    isAquatic: false,
    steerInput: 0,
  });

  assert.ok(curveRain.frictionCoefficient < curveDry.frictionCoefficient);
  assert.ok(curveSnow.frictionCoefficient < curveRain.frictionCoefficient);
  assert.equal(curveSnow.isSkidding, true);
  assert.ok(curveSnow.skidIntensity > curveRain.skidIntensity);
  assert.ok(Math.abs(curveSnow.lateralPushPerSec) > Math.abs(curveDry.lateralPushPerSec));
});

test('6-gear + Neutral simulation progresses cleanly across N and 1ª..6ª gears', () => {
  const autoMod = DEFAULT_ENDURANCE_MODALITIES[0];

  const neutral = computeGearAndRpm({
    speedKmh: 0,
    maxSpeedKmh: 300,
    modality: autoMod,
    autoTransmission: true,
    manualGear: 0,
    throttle: 0,
  });
  assert.equal(neutral.gearLabel, 'N');

  const first = computeGearAndRpm({
    speedKmh: 30,
    maxSpeedKmh: 300,
    modality: autoMod,
    autoTransmission: true,
    manualGear: 1,
    throttle: 1,
  });
  assert.equal(first.gearLabel, '1');

  const fourth = computeGearAndRpm({
    speedKmh: 170,
    maxSpeedKmh: 300,
    modality: autoMod,
    autoTransmission: true,
    manualGear: 4,
    throttle: 1,
  });
  assert.equal(fourth.gearLabel, '4');

  const sixth = computeGearAndRpm({
    speedKmh: 285,
    maxSpeedKmh: 300,
    modality: autoMod,
    autoTransmission: true,
    manualGear: 6,
    throttle: 1,
  });
  assert.equal(sixth.gearLabel, '6');
  assert.ok(sixth.rpm <= autoMod.redlineRpm);
});

test('rival color palette excludes player color so rivals mirror the model in different colors', () => {
  const playerColor = '#DC2626';
  const rivals = getRivalColorPalette(playerColor);
  assert.ok(rivals.length >= 4);
  assert.equal(
    rivals.some((hex) => hex.toUpperCase() === playerColor),
    false
  );
});

test('checkpoint system adds bonus time upon crossing and ends race when timer hits zero', () => {
  const crossed = stepCheckpointState({
    dt: 0.5,
    distanceDeltaM: 120,
    checkpointDistRemainingM: 90,
    checkpointTimeRemaining: 12,
    checkpointStage: 1,
    difficulty: 'normal',
  });
  assert.equal(crossed.reachedCheckpoint, true);
  assert.equal(crossed.checkpointStage, 2);
  assert.ok(crossed.timeBonusAdded > 0);
  assert.ok(crossed.checkpointTimeRemaining > 12);
  assert.equal(crossed.isTimeExpired, false);

  const expired = stepCheckpointState({
    dt: 2.0,
    distanceDeltaM: 20,
    checkpointDistRemainingM: 400,
    checkpointTimeRemaining: 1.2,
    checkpointStage: 2,
    difficulty: 'normal',
  });
  assert.equal(expired.isTimeExpired, true);
  assert.equal(expired.checkpointTimeRemaining, 0);
});

test('dynamic weather cycles during the race when weather effects are enabled', () => {
  assert.equal(resolveDynamicWeather('sol', 10, true), 'sol');
  assert.equal(resolveDynamicWeather('sol', 45, true), 'chuva');
  assert.equal(resolveDynamicWeather('sol', 85, true), 'neve');
  assert.equal(resolveDynamicWeather('neve', 85, false), 'sol');
});

test('ranking sorts exclusively by highest total race time descending', () => {
  const base: Omit<EnduranceRaceRecord, 'id' | 'elapsedSeconds' | 'score' | 'overtakes'> = {
    playedAt: '2026-11-29T12:00:00.000Z',
    playerName: 'Piloto',
    avatarId: 'capacete_f1',
    modalityId: 'automovel',
    modalityName: 'Automóvel',
    vehicleId: 'auto-gt-apex',
    vehicleName: 'GT Apex V8',
    vehicleColor: '#DC2626',
    scenarioId: 'sc-montanha',
    scenarioName: 'Estrada de Montanha',
    weather: 'sol',
    checkpointsReached: 2,
    collisions: 0,
    topSpeedKmh: 280,
  };

  const sorted = sortEnduranceRanking([
    { ...base, id: 'a', elapsedSeconds: 64, score: 64, overtakes: 50 },
    { ...base, id: 'b', elapsedSeconds: 185, score: 185, overtakes: 3 },
    { ...base, id: 'c', elapsedSeconds: 120, score: 120, overtakes: 20 },
  ]);

  assert.deepEqual(
    sorted.map((r) => r.id),
    ['b', 'c', 'a']
  );
});
