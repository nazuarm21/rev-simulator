import React from 'react';
import { ArrowRight, CheckCircle2, Crosshair, Eye } from 'lucide-react';
import {
  BUS_VESSEL_CAPACITIES,
  type BusCapacityL,
} from '../data/busInstallationData';
import {
  BUS_MENISCUS_PRESETS,
  type BusMeniscusPresetId,
} from '../data/busMeniscusData';
import {
  calculateBusMeniscusVolume,
  evaluateMeniscusAlignment,
  formatSignedMl,
} from '../utils/busMeniscusMetrology';

interface BusMeniscusToolbarProps {
  nominalVolumeL: BusCapacityL;
  meniscusReadingMl: number;
  plateZeroReadingMl: number;
  eyeOffsetMl: number;
  activePresetId: BusMeniscusPresetId;
  onChangeNominalVolumeL: (cap: BusCapacityL) => void;
  onChangeMeniscusReadingMl: (nextMl: number) => void;
  onChangePlateZeroReadingMl: (nextMl: number) => void;
  onChangeEyeOffsetMl: (nextOffsetMl: number) => void;
  onSelectPreset: (presetId: BusMeniscusPresetId) => void;
  onAlignPlateToMeniscus: () => void;
  onSendVolumeToCalculator: (actualVolumeL: number) => void;
}

export const BusMeniscusToolbar: React.FC<BusMeniscusToolbarProps> = ({
  nominalVolumeL,
  meniscusReadingMl,
  plateZeroReadingMl,
  eyeOffsetMl,
  activePresetId,
  onChangeNominalVolumeL,
  onChangeMeniscusReadingMl,
  onChangePlateZeroReadingMl,
  onChangeEyeOffsetMl,
  onSelectPreset,
  onAlignPlateToMeniscus,
  onSendVolumeToCalculator,
}) => {
  const volumeCalc = calculateBusMeniscusVolume({
    nominalVolumeL,
    readingMl: meniscusReadingMl,
  });

  const alignment = evaluateMeniscusAlignment({
    meniscusReadingMl,
    plateZeroReadingMl,
    eyeOffsetMl,
  });

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      {/* Row 1: Reference Examples (+16 mL / -33.5 mL), Nominal Capacity & Live Metrics */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Contoh pembacaan meniskus BUS"
          >
            {BUS_MENISCUS_PRESETS.map((preset) => {
              const active =
                activePresetId === preset.id &&
                Math.abs(meniscusReadingMl - preset.readingMl) < 0.1 &&
                nominalVolumeL === preset.nominalVolumeL;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  aria-pressed={active}
                  className={`min-h-8 rounded px-3 py-1 font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Pilih kapasitas nominal bejana"
          >
            {BUS_VESSEL_CAPACITIES.map((cap) => {
              const active = nominalVolumeL === cap;
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => onChangeNominalVolumeL(cap)}
                  aria-pressed={active}
                  className={`min-h-8 rounded px-2.5 py-1 font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cap} L
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Tabular Metrics */}
        <div className="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 xl:border-t-0 xl:pt-0">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Pembacaan Skala</div>
            <div
              data-testid="meniscus-reading-readout"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {volumeCalc.formattedReadingMl}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Volume Aktual V_BUS</div>
            <div
              data-testid="meniscus-actual-volume"
              className="font-mono text-sm font-semibold tabular-nums text-sky-800"
            >
              {volumeCalc.formattedActualVolumeL}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSendVolumeToCalculator(volumeCalc.actualVolumeL)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <span>Gunakan V_BUS ke Hitung Error</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Row 2: Meniscus Level Slider + Sliding Plate Alignment Slider */}
      <div className="mt-3.5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-3.5 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="meniscus-level-slider"
              className="text-xs font-semibold text-slate-800"
            >
              Tinggi Permukaan Air / Meniskus (mL)
            </label>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900">
              {formatSignedMl(meniscusReadingMl)}
            </span>
          </div>
          <input
            id="meniscus-level-slider"
            type="range"
            min={-100}
            max={100}
            step={0.5}
            value={meniscusReadingMl}
            onChange={(e) => onChangeMeniscusReadingMl(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          />
          <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-500">
            <span>−100 mL</span>
            <span>0 mL (Nominal)</span>
            <span>+100 mL</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sliding-plate-slider"
              className="text-xs font-semibold text-slate-800"
            >
              Posisi Pelat Geser (Garis Indeks 0)
            </label>
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                  alignment.isAligned
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {alignment.isAligned && (
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>{formatSignedMl(plateZeroReadingMl)}</span>
              </span>
              <button
                type="button"
                onClick={onAlignPlateToMeniscus}
                className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 whitespace-nowrap hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <Crosshair className="h-3 w-3" aria-hidden="true" />
                <span>Sejajarkan</span>
              </button>
            </div>
          </div>
          <input
            id="sliding-plate-slider"
            type="range"
            min={-110}
            max={100}
            step={0.5}
            value={plateZeroReadingMl}
            onChange={(e) => onChangePlateZeroReadingMl(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
            <span>{alignment.alignmentLabel}</span>
            <span className="font-mono tabular-nums">
              Δ {formatSignedMl(alignment.alignmentDeltaMl)}
            </span>
          </div>
        </div>
      </div>

      {/* Row 3: Anti-Parallax Eye Level Practice */}
      <div className="mt-3.5 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="eye-parallax-slider"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800"
          >
            <Eye className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>Simulasi Ketinggian Mata (Uji Kesalahan Paralaks)</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs tabular-nums text-slate-600">
              {Math.abs(eyeOffsetMl) < 1
                ? 'Sejajar 0° (Benar)'
                : eyeOffsetMl > 0
                  ? `Terlalu Tinggi (+${eyeOffsetMl})`
                  : `Terlalu Rendah (${eyeOffsetMl})`}
            </span>
            {Math.abs(eyeOffsetMl) >= 1 && (
              <button
                type="button"
                onClick={() => onChangeEyeOffsetMl(0)}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                Luruskan Mata
              </button>
            )}
          </div>
        </div>
        <input
          id="eye-parallax-slider"
          type="range"
          min={-30}
          max={30}
          step={1}
          value={eyeOffsetMl}
          onChange={(e) => onChangeEyeOffsetMl(Number(e.target.value))}
          className="mt-2 h-2 w-full cursor-pointer accent-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        />
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {volumeCalc.interpretation}
        </p>
      </div>
    </div>
  );
};
