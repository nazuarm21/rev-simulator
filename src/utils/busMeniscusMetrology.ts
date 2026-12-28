import type { BusCapacityL } from '../data/busInstallationData';

export const BUS_NECK_SCALE_MIN_ML = -150;
export const BUS_NECK_SCALE_MAX_ML = 150;
export const BUS_NECK_STEP_ML = 5;

/**
 * Physical vertical offset (in mL units along the MDH 10 L neck scale)
 * between the top sight edge of the sliding plate (which touches the
 * concave meniscus bottom) and the calibrated `0` index line on the plate.
 * Measured directly from the MDH 10 L BUS reference plates:
 * +16 mL reading -> plate top edge near +65 mL (offset ~49 mL).
 */
export const PLATE_TOP_TO_ZERO_OFFSET_ML = 49;

export interface BusMeniscusVolumeInput {
  nominalVolumeL: BusCapacityL;
  readingMl: number;
}

export interface BusMeniscusVolumeResult {
  valid: boolean;
  nominalVolumeL: number;
  nominalVolumeMl: number;
  readingMl: number;
  actualVolumeMl: number;
  actualVolumeL: number;
  deviationPercentOfNominal: number;
  signLabel: '+' | '-' | '0';
  formattedReadingMl: string;
  formattedActualVolumeL: string;
  formattedActualVolumeMl: string;
  interpretation: string;
}

export interface MeniscusAlignmentInput {
  /** True meniscus reading in mL (-100 to +100, or clamped within neck range) */
  meniscusReadingMl: number;
  /** Current position of the sliding plate's `0` index line on the main neck scale (mL) */
  plateZeroReadingMl: number;
  /** Eye vertical offset in mL relative to true horizontal sightline (0 = level) */
  eyeOffsetMl?: number;
}

export interface MeniscusAlignmentResult {
  meniscusReadingMl: number;
  plateZeroReadingMl: number;
  /** Visual main-scale height where the concave meniscus bottom rests */
  meniscusBottomNeckPosMl: number;
  /** Visual main-scale height where the sliding plate top edge currently sits */
  plateTopNeckPosMl: number;
  /** Signed misalignment (plate - meniscus) in mL; 0 means plate top touches meniscus bottom */
  alignmentDeltaMl: number;
  isAligned: boolean;
  alignmentLabel: string;
  parallaxBiasMl: number;
  perceivedReadingMl: number;
  parallaxNote: string;
}

export function clampMeniscusReadingMl(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-100, Math.min(100, Math.round(value * 2) / 2));
}

export function clampPlateZeroMl(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-110, Math.min(100, Math.round(value * 2) / 2));
}

export function formatSignedMl(valueMl: number): string {
  const rounded = Math.round(valueMl * 10) / 10;
  if (Math.abs(rounded) < 0.05) return '0 mL';
  const absText = Math.abs(rounded).toLocaleString('id-ID', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 1,
    maximumFractionDigits: 1,
  });
  return `${rounded > 0 ? '+' : '−'}${absText} mL`;
}

export function calculateBusMeniscusVolume(
  input: BusMeniscusVolumeInput
): BusMeniscusVolumeResult {
  const { nominalVolumeL, readingMl } = input;
  const nominalVolumeMl = nominalVolumeL * 1000;

  if (
    !Number.isFinite(nominalVolumeL) ||
    nominalVolumeL <= 0 ||
    !Number.isFinite(readingMl) ||
    readingMl < BUS_NECK_SCALE_MIN_ML ||
    readingMl > BUS_NECK_SCALE_MAX_ML
  ) {
    return {
      valid: false,
      nominalVolumeL,
      nominalVolumeMl,
      readingMl: 0,
      actualVolumeMl: nominalVolumeMl,
      actualVolumeL: nominalVolumeL,
      deviationPercentOfNominal: 0,
      signLabel: '0',
      formattedReadingMl: '—',
      formattedActualVolumeL: `${nominalVolumeL.toLocaleString('id-ID')} L`,
      formattedActualVolumeMl: `${nominalVolumeMl.toLocaleString('id-ID')} mL`,
      interpretation:
        'Pembacaan skala leher BUS di luar rentang kalibrasi (−150 mL s.d. +150 mL).',
    };
  }

  const normalizedReadingMl = Math.round(readingMl * 10) / 10;
  const actualVolumeMl = Math.round((nominalVolumeMl + normalizedReadingMl) * 10) / 10;
  const actualVolumeL = actualVolumeMl / 1000;
  const deviationPercentOfNominal = (normalizedReadingMl / nominalVolumeMl) * 100;
  const signLabel: '+' | '-' | '0' =
    normalizedReadingMl > 0 ? '+' : normalizedReadingMl < 0 ? '-' : '0';

  const formattedReadingMl = formatSignedMl(normalizedReadingMl);
  const formattedActualVolumeL = `${actualVolumeL.toLocaleString('id-ID', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })} L`;
  const formattedActualVolumeMl = `${actualVolumeMl.toLocaleString('id-ID', {
    minimumFractionDigits: Number.isInteger(actualVolumeMl) ? 0 : 1,
    maximumFractionDigits: 1,
  })} mL`;

  const interpretation =
    signLabel === '+'
      ? `Permukaan meniskus berada di atas garis nol (${formattedReadingMl}), sehingga volume aktual V_BUS melebihi isi nominal ${nominalVolumeL} L sebesar ${Math.abs(normalizedReadingMl).toLocaleString('id-ID')} mL.`
      : signLabel === '-'
        ? `Permukaan meniskus berada di bawah garis nol (${formattedReadingMl}), sehingga volume aktual V_BUS kurang dari isi nominal ${nominalVolumeL} L sebesar ${Math.abs(normalizedReadingMl).toLocaleString('id-ID')} mL.`
        : `Garis 0 pelat geser berimpit tepat dengan skala 0 leher BUS, sehingga volume aktual V_BUS sama persis dengan isi nominal ${nominalVolumeL} L.`;

  return {
    valid: true,
    nominalVolumeL,
    nominalVolumeMl,
    readingMl: normalizedReadingMl,
    actualVolumeMl,
    actualVolumeL,
    deviationPercentOfNominal,
    signLabel,
    formattedReadingMl,
    formattedActualVolumeL,
    formattedActualVolumeMl,
    interpretation,
  };
}

export function evaluateMeniscusAlignment(
  input: MeniscusAlignmentInput
): MeniscusAlignmentResult {
  const meniscusReadingMl = clampMeniscusReadingMl(input.meniscusReadingMl);
  const plateZeroReadingMl = clampPlateZeroMl(input.plateZeroReadingMl);
  const eyeOffsetMl = input.eyeOffsetMl ?? 0;

  const meniscusBottomNeckPosMl = meniscusReadingMl + PLATE_TOP_TO_ZERO_OFFSET_ML;
  const plateTopNeckPosMl = plateZeroReadingMl + PLATE_TOP_TO_ZERO_OFFSET_ML;
  const alignmentDeltaMl = Math.round((plateZeroReadingMl - meniscusReadingMl) * 10) / 10;
  const isAligned = Math.abs(alignmentDeltaMl) <= 0.5;

  const alignmentLabel = isAligned
    ? 'Pelat Sejajar Dasar Meniskus'
    : alignmentDeltaMl > 0
      ? `Pelat Terlalu Tinggi (+${Math.abs(alignmentDeltaMl).toLocaleString('id-ID')} mL)`
      : `Pelat Terlalu Rendah (−${Math.abs(alignmentDeltaMl).toLocaleString('id-ID')} mL)`;

  // Parallax geometry: eye positioned above sightline projects meniscus downward (lower reading)
  const rawParallaxBias = Math.round(-eyeOffsetMl * 0.35 * 10) / 10;
  const parallaxBiasMl = rawParallaxBias === 0 ? 0 : rawParallaxBias;
  const perceivedReadingMl =
    Math.round((meniscusReadingMl + parallaxBiasMl) * 10) / 10;

  const parallaxNote =
    Math.abs(eyeOffsetMl) < 1
      ? 'Mata tegak lurus sejajar dasar meniskus cekung (bebas kesalahan paralaks).'
      : eyeOffsetMl > 0
        ? `Mata terlalu tinggi: bacaan tampak lebih rendah (${formatSignedMl(parallaxBiasMl)}) akibat paralaks.`
        : `Mata terlalu rendah: bacaan tampak lebih tinggi (${formatSignedMl(parallaxBiasMl)}) akibat paralaks.`;

  return {
    meniscusReadingMl,
    plateZeroReadingMl,
    meniscusBottomNeckPosMl,
    plateTopNeckPosMl,
    alignmentDeltaMl,
    isAligned,
    alignmentLabel,
    parallaxBiasMl,
    perceivedReadingMl,
    parallaxNote,
  };
}
