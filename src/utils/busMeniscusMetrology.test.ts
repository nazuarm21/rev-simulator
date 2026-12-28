import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateBusMeniscusVolume,
  evaluateMeniscusAlignment,
  formatSignedMl,
} from './busMeniscusMetrology';

test('calculateBusMeniscusVolume computes +16 mL example on 10 L BUS accurately', () => {
  const result = calculateBusMeniscusVolume({
    nominalVolumeL: 10,
    readingMl: 16,
  });

  assert.equal(result.valid, true);
  assert.equal(result.signLabel, '+');
  assert.equal(result.actualVolumeMl, 10016);
  assert.equal(result.actualVolumeL, 10.016);
  assert.equal(result.formattedReadingMl, '+16 mL');
  assert.ok(Math.abs(result.deviationPercentOfNominal - 0.16) < 1e-9);
});

test('calculateBusMeniscusVolume computes -33.5 mL example on 10 L BUS accurately', () => {
  const result = calculateBusMeniscusVolume({
    nominalVolumeL: 10,
    readingMl: -33.5,
  });

  assert.equal(result.valid, true);
  assert.equal(result.signLabel, '-');
  assert.equal(result.actualVolumeMl, 9966.5);
  assert.equal(result.actualVolumeL, 9.9665);
  assert.equal(result.formattedReadingMl, '−33,5 mL');
  assert.ok(Math.abs(result.deviationPercentOfNominal - -0.335) < 1e-9);
});

test('calculateBusMeniscusVolume handles 0 mL nominal reading and scales across 50 L BUS', () => {
  const zeroRes = calculateBusMeniscusVolume({ nominalVolumeL: 10, readingMl: 0 });
  assert.equal(zeroRes.valid, true);
  assert.equal(zeroRes.signLabel, '0');
  assert.equal(zeroRes.actualVolumeL, 10);

  const bus50 = calculateBusMeniscusVolume({ nominalVolumeL: 50, readingMl: 25 });
  assert.equal(bus50.valid, true);
  assert.equal(bus50.actualVolumeL, 50.025);
});

test('evaluateMeniscusAlignment detects exact plate alignment and parallax direction', () => {
  const aligned = evaluateMeniscusAlignment({
    meniscusReadingMl: 16,
    plateZeroReadingMl: 16,
    eyeOffsetMl: 0,
  });
  assert.equal(aligned.isAligned, true);
  assert.equal(aligned.alignmentDeltaMl, 0);
  assert.equal(aligned.parallaxBiasMl, 0);

  const misalignedHighEye = evaluateMeniscusAlignment({
    meniscusReadingMl: -33.5,
    plateZeroReadingMl: -25,
    eyeOffsetMl: 20,
  });
  assert.equal(misalignedHighEye.isAligned, false);
  assert.equal(misalignedHighEye.alignmentDeltaMl, 8.5);
  assert.ok(misalignedHighEye.parallaxBiasMl < 0);
  assert.equal(formatSignedMl(-33.5), '−33,5 mL');
});
