import type { BusCapacityL } from '../data/busInstallationData';
import type { FlowRegime } from '../data/installationData';
import {
  calculateFlowRateForOpening,
  clampValveOpening,
  getRegimeFromOpening,
} from './metrology';

export interface BusHydraulicInput {
  pumpOn: boolean;
  ballValveOpen: boolean;
  valveOpeningPercent: number;
  drainValveOpen: boolean;
  vesselCapacityL: BusCapacityL;
  collectedVolumeL: number;
}

export interface BusHydraulicState {
  statusCode: 'IDLE' | 'BLOCKED' | 'FILLING' | 'FULL' | 'DRAINING';
  blockedAt: 'ball-valve' | 'gate-valve' | null;
  activeRegime: FlowRegime | null;
  statusLabel: string;
  statusNote: string;
  suctionActive: boolean;
  pressureTankActive: boolean;
  upstreamActive: boolean;
  midstreamActive: boolean;
  deliveryActive: boolean;
  drainFlowActive: boolean;
  flowRateLph: number;
  pressureBar: number;
  rotameterFloatPercent: number;
  valveOpeningPercent: number;
  vesselCapacityL: BusCapacityL;
  collectedVolumeL: number;
  vesselFillPercent: number;
}

export function calculateBusPressureBar(valveOpeningPercent: number): number {
  const pct = clampValveOpening(valveOpeningPercent);
  if (pct <= 0) return 2.4;
  if (pct <= 18) return Math.round((2.1 - (pct / 18) * 0.2) * 10) / 10;
  if (pct <= 34) return Math.round((1.9 - ((pct - 18) / 16) * 0.2) * 10) / 10;
  return Math.round((1.7 - ((pct - 34) / 66) * 0.3) * 10) / 10;
}

export function computeBusHydraulicState(input: BusHydraulicInput): BusHydraulicState {
  const pct = clampValveOpening(input.valveOpeningPercent);
  const activeRegime = getRegimeFromOpening(pct);
  const clampedVolume = Math.max(0, Math.min(input.vesselCapacityL, input.collectedVolumeL));
  const fillPercent = Math.round((clampedVolume / input.vesselCapacityL) * 1000) / 10;

  if (!input.pumpOn) {
    const drainingResidual = input.drainValveOpen && clampedVolume > 0;
    return {
      statusCode: drainingResidual ? 'DRAINING' : 'IDLE',
      blockedAt: null,
      activeRegime,
      statusLabel: drainingResidual
        ? `MENGURAS BUS · Sisa ${clampedVolume.toFixed(1)} L`
        : 'SIAGA · Pompa Mati',
      statusNote: drainingResidual
        ? 'Pompa mati dan Kran Penguras BUS terbuka. Air bejana mengalir kembali ke Ground Tank.'
        : 'Panel sakelar pompa dalam kondisi OFF. Aman untuk memasang Meter Air Uji atau membaca meniskus BUS.',
      suctionActive: false,
      pressureTankActive: false,
      upstreamActive: false,
      midstreamActive: false,
      deliveryActive: false,
      drainFlowActive: drainingResidual,
      flowRateLph: 0,
      pressureBar: 0,
      rotameterFloatPercent: 0,
      valveOpeningPercent: pct,
      vesselCapacityL: input.vesselCapacityL,
      collectedVolumeL: clampedVolume,
      vesselFillPercent: fillPercent,
    };
  }

  if (!input.ballValveOpen) {
    const drainingResidual = input.drainValveOpen && clampedVolume > 0;
    return {
      statusCode: 'BLOCKED',
      blockedAt: 'ball-valve',
      activeRegime,
      statusLabel: 'TERTAHAN · Kran Utama Tertutup',
      statusNote:
        'Pompa dan Tangki Tekan bertekanan, namun aliran tertahan di Kran Pipa Utama (04). Buka kran untuk memulai aliran ke BUS.',
      suctionActive: true,
      pressureTankActive: true,
      upstreamActive: true,
      midstreamActive: false,
      deliveryActive: false,
      drainFlowActive: drainingResidual,
      flowRateLph: 0,
      pressureBar: 2.4,
      rotameterFloatPercent: 0,
      valveOpeningPercent: pct,
      vesselCapacityL: input.vesselCapacityL,
      collectedVolumeL: clampedVolume,
      vesselFillPercent: fillPercent,
    };
  }

  if (pct === 0) {
    const drainingResidual = input.drainValveOpen && clampedVolume > 0;
    return {
      statusCode: 'BLOCKED',
      blockedAt: 'gate-valve',
      activeRegime: null,
      statusLabel: 'TERTAHAN · Kran Rotameter Tertutup',
      statusNote:
        'Kran Utama terbuka, namun Kran Pengatur Rotameter (06) tertutup 0%. Putar roda katup untuk mengatur debit uji.',
      suctionActive: true,
      pressureTankActive: true,
      upstreamActive: true,
      midstreamActive: true,
      deliveryActive: false,
      drainFlowActive: drainingResidual,
      flowRateLph: 0,
      pressureBar: 2.4,
      rotameterFloatPercent: 0,
      valveOpeningPercent: 0,
      vesselCapacityL: input.vesselCapacityL,
      collectedVolumeL: clampedVolume,
      vesselFillPercent: fillPercent,
    };
  }

  const flowRateLph = calculateFlowRateForOpening(pct);
  const pressureBar = calculateBusPressureBar(pct);
  const rotameterFloatPercent = Math.max(8, pct);
  const regimeTag = activeRegime ?? 'Q1';

  if (input.drainValveOpen) {
    return {
      statusCode: 'DRAINING',
      blockedAt: null,
      activeRegime: regimeTag,
      statusLabel: `BILAS / MENGURAS · ${flowRateLph.toLocaleString('id-ID')} L/jam`,
      statusNote:
        'Kran Penguras BUS (08) terbuka sehingga air langsung mengalir ke Ground Tank (cocok untuk pembilasan jalur/flushing sebelum penakaran).',
      suctionActive: true,
      pressureTankActive: true,
      upstreamActive: true,
      midstreamActive: true,
      deliveryActive: true,
      drainFlowActive: true,
      flowRateLph,
      pressureBar,
      rotameterFloatPercent,
      valveOpeningPercent: pct,
      vesselCapacityL: input.vesselCapacityL,
      collectedVolumeL: clampedVolume,
      vesselFillPercent: fillPercent,
    };
  }

  const isFull = clampedVolume >= input.vesselCapacityL - 0.001;
  if (isFull) {
    return {
      statusCode: 'FULL',
      blockedAt: null,
      activeRegime: regimeTag,
      statusLabel: `BEJANA PENUH · ${input.vesselCapacityL} L (${regimeTag})`,
      statusNote: `Target nominal ${input.vesselCapacityL} L pada Bejana Ukur Standar (07) telah tercapai. Catat volume dan buka Kran Penguras untuk siklus berikutnya.`,
      suctionActive: true,
      pressureTankActive: true,
      upstreamActive: true,
      midstreamActive: true,
      deliveryActive: false,
      drainFlowActive: false,
      flowRateLph: 0,
      pressureBar,
      rotameterFloatPercent: 0,
      valveOpeningPercent: pct,
      vesselCapacityL: input.vesselCapacityL,
      collectedVolumeL: input.vesselCapacityL,
      vesselFillPercent: 100,
    };
  }

  return {
    statusCode: 'FILLING',
    blockedAt: null,
    activeRegime: regimeTag,
    statusLabel: `MENGISI BUS · Zona ${regimeTag} (${pct}%)`,
    statusNote: `Air mengalir stabil pada ${flowRateLph.toLocaleString('id-ID')} L/jam mengisi Bejana Ukur Standar ${input.vesselCapacityL} L.`,
    suctionActive: true,
    pressureTankActive: true,
    upstreamActive: true,
    midstreamActive: true,
    deliveryActive: true,
    drainFlowActive: false,
    flowRateLph,
    pressureBar,
    rotameterFloatPercent,
    valveOpeningPercent: pct,
    vesselCapacityL: input.vesselCapacityL,
    collectedVolumeL: clampedVolume,
    vesselFillPercent: fillPercent,
  };
}

export interface StepBusVolumeInput {
  currentVolumeL: number;
  vesselCapacityL: BusCapacityL;
  flowRateLph: number;
  flowActive: boolean;
  drainValveOpen: boolean;
  dtSeconds: number;
  timeScale?: number;
}

export function stepBusVesselVolume(input: StepBusVolumeInput): number {
  const dt = Math.max(0, input.dtSeconds);
  const scale = input.timeScale ?? 1;
  const clampedCurrent = Math.max(0, Math.min(input.vesselCapacityL, input.currentVolumeL));

  if (input.drainValveOpen) {
    const drainRateLps = Math.max(2, input.vesselCapacityL * 0.35);
    const next = clampedCurrent - drainRateLps * dt;
    return Math.max(0, Math.round(next * 1000) / 1000);
  }

  if (input.flowActive && input.flowRateLph > 0) {
    const fillRateLps = (input.flowRateLph / 3600) * scale;
    const next = clampedCurrent + fillRateLps * dt;
    return Math.min(input.vesselCapacityL, Math.round(next * 1000) / 1000);
  }

  return clampedCurrent;
}
