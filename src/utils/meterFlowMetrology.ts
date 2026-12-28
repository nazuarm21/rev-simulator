import type { FlowRegime } from '../data/installationData';

export type MeterTestPointId = FlowRegime | 'Q4';

export interface MeterSpecPreset {
  id: string;
  label: string;
  brandLabel: string;
  q3M3h: number;
  ratioR: number;
  q2q1Ratio: number;
  maxDeltaPBar: number;
  sniLabel: string;
}

export const METER_SPEC_PRESETS: MeterSpecPreset[] = [
  {
    id: 'linflow-16-r50',
    label: 'Q₃ 1,6 m³/h · R50 (LINFLOW)',
    brandLabel: 'LINFLOW · BANDUNG - INDONESIA',
    q3M3h: 1.6,
    ratioR: 50,
    q2q1Ratio: 1.6,
    maxDeltaPBar: 0.25,
    sniLabel: 'SNI 2547:2008 LSPr-013-IDN',
  },
  {
    id: 'dn15-25-r80',
    label: 'Q₃ 2,5 m³/h · R80 (DN15)',
    brandLabel: 'METER UJI STANDAR · DN15',
    q3M3h: 2.5,
    ratioR: 80,
    q2q1Ratio: 1.6,
    maxDeltaPBar: 0.4,
    sniLabel: 'SNI 2547:2008 / OIML R49',
  },
  {
    id: 'dn20-40-r100',
    label: 'Q₃ 4,0 m³/h · R100 (DN20)',
    brandLabel: 'METER UJI STANDAR · DN20',
    q3M3h: 4.0,
    ratioR: 100,
    q2q1Ratio: 1.6,
    maxDeltaPBar: 0.63,
    sniLabel: 'SNI 2547:2008 / OIML R49',
  },
  {
    id: 'dn25-63-r160',
    label: 'Q₃ 6,3 m³/h · R160 (DN25)',
    brandLabel: 'METER UJI STANDAR · DN25',
    q3M3h: 6.3,
    ratioR: 160,
    q2q1Ratio: 1.6,
    maxDeltaPBar: 0.63,
    sniLabel: 'SNI 2547:2008 / OIML R49',
  },
];

export interface MeterFlowPointSpec {
  id: MeterTestPointId;
  name: string;
  formulaText: string;
  flowM3h: number;
  flowLph: number;
  flowLpm: number;
  flowLps: number;
  toleranceMpePercent: number;
  recommendedDial: '×0,0001' | '×0,001';
  recommendedVolumeL: number;
  targetDurationSeconds: number;
}

export interface CalculatedMeterTestPoints {
  valid: boolean;
  errorMessage: string | null;
  q3M3h: number;
  ratioR: number;
  q2q1Ratio: number;
  points: Record<MeterTestPointId, MeterFlowPointSpec>;
  orderedPoints: MeterFlowPointSpec[];
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export function getRecommendedObservationVolumeL(
  id: MeterTestPointId,
  flowLph: number
): { volumeL: number; dial: '×0,0001' | '×0,001' } {
  if (id === 'Q1') return { volumeL: 1, dial: '×0,0001' };
  if (id === 'Q2') return { volumeL: flowLph >= 80 ? 2 : 1, dial: '×0,0001' };
  if (id === 'Q3') {
    if (flowLph >= 4000) return { volumeL: 50, dial: '×0,001' };
    if (flowLph >= 2400) return { volumeL: 20, dial: '×0,001' };
    return { volumeL: 10, dial: '×0,001' };
  }
  // Q4
  if (flowLph >= 4000) return { volumeL: 50, dial: '×0,001' };
  return { volumeL: 20, dial: '×0,001' };
}

export function calculateTestFlowPoints(input: {
  q3M3h: number;
  ratioR: number;
  q2q1Ratio: number;
}): CalculatedMeterTestPoints {
  const { q3M3h, ratioR, q2q1Ratio } = input;
  const invalid =
    !Number.isFinite(q3M3h) ||
    q3M3h <= 0 ||
    !Number.isFinite(ratioR) ||
    ratioR <= 0 ||
    !Number.isFinite(q2q1Ratio) ||
    q2q1Ratio <= 1;

  if (invalid) {
    const emptyPoint = (id: MeterTestPointId, name: string): MeterFlowPointSpec => ({
      id,
      name,
      formulaText: '—',
      flowM3h: 0,
      flowLph: 0,
      flowLpm: 0,
      flowLps: 0,
      toleranceMpePercent: id === 'Q1' ? 5 : 2,
      recommendedDial: id === 'Q1' || id === 'Q2' ? '×0,0001' : '×0,001',
      recommendedVolumeL: 1,
      targetDurationSeconds: 0,
    });
    const points: Record<MeterTestPointId, MeterFlowPointSpec> = {
      Q1: emptyPoint('Q1', 'Debit Minimum'),
      Q2: emptyPoint('Q2', 'Debit Transisi'),
      Q3: emptyPoint('Q3', 'Debit Nominal'),
      Q4: emptyPoint('Q4', 'Debit Maksimum'),
    };
    return {
      valid: false,
      errorMessage: 'Pastikan nilai Q₃ > 0, rasio R > 0, dan rasio Q₂/Q₁ > 1.',
      q3M3h: 0,
      ratioR: 0,
      q2q1Ratio: 0,
      points,
      orderedPoints: [points.Q1, points.Q2, points.Q3, points.Q4],
    };
  }

  const q1M3h = q3M3h / ratioR;
  const q2M3h = q1M3h * q2q1Ratio;
  const q4M3h = q3M3h * 1.25;

  const makePoint = (
    id: MeterTestPointId,
    name: string,
    formulaText: string,
    flowM3hRaw: number,
    toleranceMpePercent: number
  ): MeterFlowPointSpec => {
    const flowLphRaw = flowM3hRaw * 1000;
    const obs = getRecommendedObservationVolumeL(id, flowLphRaw);
    const targetSecondsRaw = (obs.volumeL / flowLphRaw) * 3600;
    return {
      id,
      name,
      formulaText,
      flowM3h: roundTo(flowM3hRaw, 4),
      flowLph: roundTo(flowLphRaw, 2),
      flowLpm: roundTo(flowLphRaw / 60, 3),
      flowLps: roundTo(flowLphRaw / 3600, 4),
      toleranceMpePercent,
      recommendedDial: obs.dial,
      recommendedVolumeL: obs.volumeL,
      targetDurationSeconds: roundTo(targetSecondsRaw, 1),
    };
  };

  const points: Record<MeterTestPointId, MeterFlowPointSpec> = {
    Q1: makePoint('Q1', 'Debit Minimum', 'Q₃ / R', q1M3h, 5),
    Q2: makePoint('Q2', 'Debit Transisi', 'Q₁ × (Q₂/Q₁)', q2M3h, 2),
    Q3: makePoint('Q3', 'Debit Nominal', 'Nilai Pelat Nama Q₃', q3M3h, 2),
    Q4: makePoint('Q4', 'Debit Maksimum', '1,25 × Q₃', q4M3h, 2),
  };

  return {
    valid: true,
    errorMessage: null,
    q3M3h: roundTo(q3M3h, 3),
    ratioR: roundTo(ratioR, 1),
    q2q1Ratio: roundTo(q2q1Ratio, 2),
    points,
    orderedPoints: [points.Q1, points.Q2, points.Q3, points.Q4],
  };
}

export interface MeasuredFlowResult {
  valid: boolean;
  measuredLph: number | null;
  measuredM3h: number | null;
  measuredLpm: number | null;
  deviationPercent: number | null;
  isWithinSettingBand: boolean;
  statusCode: 'INVALID' | 'ON_TARGET' | 'TOO_LOW' | 'TOO_HIGH';
  statusLabel: string;
  recommendation: string;
}

export function calculateMeasuredFlowFromMeter(input: {
  deltaVolumeL: number;
  elapsedSeconds: number;
  targetFlowLph: number;
  targetPointId: MeterTestPointId;
}): MeasuredFlowResult {
  const { deltaVolumeL, elapsedSeconds, targetFlowLph, targetPointId } = input;
  if (
    !Number.isFinite(deltaVolumeL) ||
    deltaVolumeL <= 0 ||
    !Number.isFinite(elapsedSeconds) ||
    elapsedSeconds <= 0 ||
    !Number.isFinite(targetFlowLph) ||
    targetFlowLph <= 0
  ) {
    return {
      valid: false,
      measuredLph: null,
      measuredM3h: null,
      measuredLpm: null,
      deviationPercent: null,
      isWithinSettingBand: false,
      statusCode: 'INVALID',
      statusLabel: 'DATA BELUM LENGKAP',
      recommendation:
        'Masukkan volume terbaca ΔV (> 0 L) dan waktu tempuh stopwatch t (> 0 detik).',
    };
  }

  const measuredLphRaw = (deltaVolumeL / elapsedSeconds) * 3600;
  const deviationRaw = ((measuredLphRaw - targetFlowLph) / targetFlowLph) * 100;
  const isWithinBand = Math.abs(deviationRaw) <= 5.0001;

  if (isWithinBand) {
    return {
      valid: true,
      measuredLph: roundTo(measuredLphRaw, 2),
      measuredM3h: roundTo(measuredLphRaw / 1000, 4),
      measuredLpm: roundTo(measuredLphRaw / 60, 2),
      deviationPercent: roundTo(deviationRaw, 2),
      isWithinSettingBand: true,
      statusCode: 'ON_TARGET',
      statusLabel: `SESUAI TITIK UJI ${targetPointId}`,
      recommendation: `Debit aktual masuk rentang toleransi penyetelan ±5% terhadap target ${targetPointId} (${targetFlowLph.toLocaleString('id-ID')} L/jam). Pengambilan data galat dapat dimulai.`,
    };
  }

  if (deviationRaw < 0) {
    return {
      valid: true,
      measuredLph: roundTo(measuredLphRaw, 2),
      measuredM3h: roundTo(measuredLphRaw / 1000, 4),
      measuredLpm: roundTo(measuredLphRaw / 60, 2),
      deviationPercent: roundTo(deviationRaw, 2),
      isWithinSettingBand: false,
      statusCode: 'TOO_LOW',
      statusLabel: `DEBIT TERLALU RENDAH (${roundTo(deviationRaw, 1)}%)`,
      recommendation: `Buka sedikit lagi kran pengatur laju alir hingga debit naik mendekati ${targetFlowLph.toLocaleString('id-ID')} L/jam.`,
    };
  }

  return {
    valid: true,
    measuredLph: roundTo(measuredLphRaw, 2),
    measuredM3h: roundTo(measuredLphRaw / 1000, 4),
    measuredLpm: roundTo(measuredLphRaw / 60, 2),
    deviationPercent: roundTo(deviationRaw, 2),
    isWithinSettingBand: false,
    statusCode: 'TOO_HIGH',
    statusLabel: `DEBIT TERLALU TINGGI (+${roundTo(deviationRaw, 1)}%)`,
    recommendation: `Kecilkan bukaan kran pengatur laju alir agar debit turun ke kisaran ${targetFlowLph.toLocaleString('id-ID')} L/jam.`,
  };
}

export interface MeterDialDecomposition {
  totalLiters: number;
  totalM3: number;
  odometerDigits: [string, string, string, string, string, string];
  x001Value: number;
  x001AngleDeg: number;
  x0001Value: number;
  x0001AngleDeg: number;
  starAngleDeg: number;
}

export function decomposeMeterReadingLiters(totalLiters: number): MeterDialDecomposition {
  const safeLiters = Math.max(0, Number.isFinite(totalLiters) ? totalLiters : 0);
  const totalM3 = safeLiters / 1000;
  // Odometer shows 4 black m3 digits + 2 red digits (0.1 m3 and 0.01 m3 = tens of liters)
  const scaled10L = Math.floor(safeLiters / 10 + 1e-9) % 1000000;
  const padded = String(scaled10L).padStart(6, '0');
  const odometerDigits: [string, string, string, string, string, string] = [
    padded[0],
    padded[1],
    padded[2],
    padded[3],
    padded[4],
    padded[5],
  ];

  // x0.001 dial: 1 revolution = 10 liters (0.01 m3), ticks 0..9 = 1 liter each
  const x001Value = safeLiters % 10;
  const x001AngleDeg = (x001Value / 10) * 360;

  // x0.0001 dial: 1 revolution = 1 liter (0.001 m3), ticks 0..9 = 0.1 liter each
  const x0001Value = (safeLiters * 10) % 10;
  const x0001AngleDeg = (x0001Value / 10) * 360;

  // Star indicator rotates 1 full turn per 0.5 liter for lively visual motion
  const starAngleDeg = ((safeLiters % 0.5) / 0.5) * 360;

  return {
    totalLiters: roundTo(safeLiters, 2),
    totalM3: roundTo(totalM3, 4),
    odometerDigits,
    x001Value: roundTo(x001Value, 2),
    x001AngleDeg: roundTo(x001AngleDeg, 1),
    x0001Value: roundTo(x0001Value, 2),
    x0001AngleDeg: roundTo(x0001AngleDeg, 1),
    starAngleDeg: roundTo(starAngleDeg, 1),
  };
}
