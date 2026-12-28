import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMeasuredFlowFromMeter,
  calculateTestFlowPoints,
  decomposeMeterReadingLiters,
} from './meterFlowMetrology';

test('calculateTestFlowPoints computes exact SNI Q1-Q4 for LINFLOW Q3=1.6 R=50 Q2/Q1=1.6', () => {
  const res = calculateTestFlowPoints({
    q3M3h: 1.6,
    ratioR: 50,
    q2q1Ratio: 1.6,
  });

  assert.equal(res.valid, true);
  assert.equal(res.points.Q1.flowLph, 32);
  assert.equal(res.points.Q1.flowM3h, 0.032);
  assert.equal(res.points.Q1.recommendedDial, '×0,0001');
  assert.equal(res.points.Q1.recommendedVolumeL, 1);
  assert.equal(res.points.Q1.targetDurationSeconds, 112.5);

  assert.equal(res.points.Q2.flowLph, 51.2);
  assert.equal(res.points.Q2.flowM3h, 0.0512);
  assert.equal(res.points.Q2.toleranceMpePercent, 2);

  assert.equal(res.points.Q3.flowLph, 1600);
  assert.equal(res.points.Q3.recommendedDial, '×0,001');
  assert.equal(res.points.Q3.recommendedVolumeL, 10);
  assert.equal(res.points.Q3.targetDurationSeconds, 22.5);

  assert.equal(res.points.Q4.flowLph, 2000);
  assert.equal(res.points.Q4.flowM3h, 2);
});

test('calculateTestFlowPoints rejects invalid meter specs cleanly', () => {
  const res = calculateTestFlowPoints({ q3M3h: 0, ratioR: 50, q2q1Ratio: 1.6 });
  assert.equal(res.valid, false);
  assert.ok(res.errorMessage);
});

test('calculateMeasuredFlowFromMeter evaluates on-target, low, high, and invalid inputs', () => {
  const onTarget = calculateMeasuredFlowFromMeter({
    deltaVolumeL: 1,
    elapsedSeconds: 112.5,
    targetFlowLph: 32,
    targetPointId: 'Q1',
  });
  assert.equal(onTarget.valid, true);
  assert.equal(onTarget.measuredLph, 32);
  assert.equal(onTarget.isWithinSettingBand, true);
  assert.equal(onTarget.statusCode, 'ON_TARGET');

  const tooLow = calculateMeasuredFlowFromMeter({
    deltaVolumeL: 10,
    elapsedSeconds: 30,
    targetFlowLph: 1600,
    targetPointId: 'Q3',
  });
  assert.equal(tooLow.measuredLph, 1200);
  assert.equal(tooLow.statusCode, 'TOO_LOW');
  assert.equal(tooLow.isWithinSettingBand, false);

  const tooHigh = calculateMeasuredFlowFromMeter({
    deltaVolumeL: 10,
    elapsedSeconds: 18,
    targetFlowLph: 1600,
    targetPointId: 'Q3',
  });
  assert.equal(tooHigh.measuredLph, 2000);
  assert.equal(tooHigh.statusCode, 'TOO_HIGH');

  const invalid = calculateMeasuredFlowFromMeter({
    deltaVolumeL: 0,
    elapsedSeconds: 10,
    targetFlowLph: 1600,
    targetPointId: 'Q3',
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.statusCode, 'INVALID');
});

test('decomposeMeterReadingLiters maps 37722.6 L to exact odometer and sub-dial angles', () => {
  const dial = decomposeMeterReadingLiters(37722.6);
  assert.deepEqual(dial.odometerDigits, ['0', '0', '3', '7', '7', '2']);
  assert.equal(dial.x001Value, 2.6);
  assert.equal(dial.x001AngleDeg, 93.6);
  assert.equal(dial.x0001Value, 6);
  assert.equal(dial.x0001AngleDeg, 216);
});
