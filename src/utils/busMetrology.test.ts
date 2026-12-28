import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBusHydraulicState, stepBusVesselVolume } from './busMetrology';
import { REGIME_OPENING_PERCENT } from './metrology';

test('computeBusHydraulicState reports IDLE when pump is off and tank is empty', () => {
  const state = computeBusHydraulicState({
    pumpOn: false,
    ballValveOpen: true,
    valveOpeningPercent: REGIME_OPENING_PERCENT.Q3,
    drainValveOpen: false,
    vesselCapacityL: 50,
    collectedVolumeL: 0,
  });
  assert.equal(state.statusCode, 'IDLE');
  assert.equal(state.flowRateLph, 0);
  assert.equal(state.rotameterFloatPercent, 0);
  assert.equal(state.deliveryActive, false);
});

test('computeBusHydraulicState reports BLOCKED at ball-valve and gate-valve properly', () => {
  const blockedMain = computeBusHydraulicState({
    pumpOn: true,
    ballValveOpen: false,
    valveOpeningPercent: 100,
    drainValveOpen: false,
    vesselCapacityL: 10,
    collectedVolumeL: 2.5,
  });
  assert.equal(blockedMain.statusCode, 'BLOCKED');
  assert.equal(blockedMain.blockedAt, 'ball-valve');
  assert.equal(blockedMain.pressureTankActive, true);
  assert.equal(blockedMain.midstreamActive, false);

  const blockedGate = computeBusHydraulicState({
    pumpOn: true,
    ballValveOpen: true,
    valveOpeningPercent: 0,
    drainValveOpen: false,
    vesselCapacityL: 10,
    collectedVolumeL: 2.5,
  });
  assert.equal(blockedGate.statusCode, 'BLOCKED');
  assert.equal(blockedGate.blockedAt, 'gate-valve');
  assert.equal(blockedGate.midstreamActive, true);
  assert.equal(blockedGate.deliveryActive, false);
});

test('computeBusHydraulicState transitions across FILLING, FULL, and DRAINING states', () => {
  const filling = computeBusHydraulicState({
    pumpOn: true,
    ballValveOpen: true,
    valveOpeningPercent: REGIME_OPENING_PERCENT.Q1,
    drainValveOpen: false,
    vesselCapacityL: 5,
    collectedVolumeL: 2.5,
  });
  assert.equal(filling.statusCode, 'FILLING');
  assert.equal(filling.flowRateLph, 32);
  assert.equal(filling.vesselFillPercent, 50);
  assert.equal(filling.deliveryActive, true);
  assert.equal(filling.rotameterFloatPercent, 18);

  const full = computeBusHydraulicState({
    pumpOn: true,
    ballValveOpen: true,
    valveOpeningPercent: REGIME_OPENING_PERCENT.Q3,
    drainValveOpen: false,
    vesselCapacityL: 50,
    collectedVolumeL: 50,
  });
  assert.equal(full.statusCode, 'FULL');
  assert.equal(full.vesselFillPercent, 100);
  assert.equal(full.deliveryActive, false);

  const draining = computeBusHydraulicState({
    pumpOn: true,
    ballValveOpen: true,
    valveOpeningPercent: REGIME_OPENING_PERCENT.Q3,
    drainValveOpen: true,
    vesselCapacityL: 50,
    collectedVolumeL: 12,
  });
  assert.equal(draining.statusCode, 'DRAINING');
  assert.equal(draining.drainFlowActive, true);
});

test('stepBusVesselVolume accumulates, caps at vesselCapacityL, and drains cleanly', () => {
  const filled = stepBusVesselVolume({
    currentVolumeL: 4.5,
    vesselCapacityL: 5,
    flowRateLph: 2500,
    flowActive: true,
    drainValveOpen: false,
    dtSeconds: 2,
    timeScale: 1,
  });
  assert.equal(filled, 5);

  const held = stepBusVesselVolume({
    currentVolumeL: 3.2,
    vesselCapacityL: 5,
    flowRateLph: 0,
    flowActive: false,
    drainValveOpen: false,
    dtSeconds: 5,
    timeScale: 1,
  });
  assert.equal(held, 3.2);

  const drained = stepBusVesselVolume({
    currentVolumeL: 2.0,
    vesselCapacityL: 10,
    flowRateLph: 0,
    flowActive: false,
    drainValveOpen: true,
    dtSeconds: 1,
  });
  assert.equal(drained, 0);
});
