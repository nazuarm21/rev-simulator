import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  METER_SPEC_PRESETS,
  calculateMeasuredFlowFromMeter,
  type CalculatedMeterTestPoints,
  type MeterTestPointId,
} from '../utils/meterFlowMetrology';

interface MeterFlowCalculatorPanelProps {
  selectedPresetId: string;
  q3Input: string;
  ratioRInput: string;
  q2q1Input: string;
  calculatedPoints: CalculatedMeterTestPoints;
  activeTargetPoint: MeterTestPointId;
  deltaVolumeInput: string;
  elapsedSecondsInput: string;
  stopwatchSeconds: number;
  stopwatchDeltaLiters: number;
  onSelectPreset: (presetId: string) => void;
  onChangeQ3Input: (val: string) => void;
  onChangeRatioRInput: (val: string) => void;
  onChangeQ2Q1Input: (val: string) => void;
  onSelectTargetPoint: (pointId: MeterTestPointId) => void;
  onChangeDeltaVolumeInput: (val: string) => void;
  onChangeElapsedSecondsInput: (val: string) => void;
  onUseStopwatchReading: () => void;
}

export const MeterFlowCalculatorPanel: React.FC<MeterFlowCalculatorPanelProps> = ({
  selectedPresetId,
  q3Input,
  ratioRInput,
  q2q1Input,
  calculatedPoints,
  activeTargetPoint,
  deltaVolumeInput,
  elapsedSecondsInput,
  stopwatchSeconds,
  stopwatchDeltaLiters,
  onSelectPreset,
  onChangeQ3Input,
  onChangeRatioRInput,
  onChangeQ2Q1Input,
  onSelectTargetPoint,
  onChangeDeltaVolumeInput,
  onChangeElapsedSecondsInput,
  onUseStopwatchReading,
}) => {
  const deltaNum = Number.parseFloat(deltaVolumeInput);
  const secondsNum = Number.parseFloat(elapsedSecondsInput);
  const targetPoint = calculatedPoints.points[activeTargetPoint];

  const measuredResult = calculateMeasuredFlowFromMeter({
    deltaVolumeL: Number.isNaN(deltaNum) ? 0 : deltaNum,
    elapsedSeconds: Number.isNaN(secondsNum) ? 0 : secondsNum,
    targetFlowLph: targetPoint.flowLph,
    targetPointId: activeTargetPoint,
  });

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="text-xs text-slate-500">
        Perhitungan Metrologi · SNI 2547:2008 / OIML R49
      </div>
      <h2 className="mt-1 text-base font-semibold text-slate-900">
        Hitung Debit Titik Uji Meter Air
      </h2>

      {/* Part 1: Meter Spec Parameters -> Q1, Q2, Q3, Q4 */}
      <div className="mt-3 space-y-2.5 border-b border-slate-200 pb-4">
        <div>
          <label
            htmlFor="meter-preset-select"
            className="block text-xs font-semibold text-slate-800"
          >
            Preset Spesifikasi Pelat Meter
          </label>
          <select
            id="meter-preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {METER_SPEC_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="meter-q3-input"
              className="block text-[11px] font-semibold text-slate-700"
            >
              Q₃ (m³/jam)
            </label>
            <input
              id="meter-q3-input"
              type="number"
              step="0.1"
              min="0.1"
              value={q3Input}
              onChange={(e) => onChangeQ3Input(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="meter-ratio-r-input"
              className="block text-[11px] font-semibold text-slate-700"
            >
              Rasio R
            </label>
            <input
              id="meter-ratio-r-input"
              type="number"
              step="1"
              min="10"
              value={ratioRInput}
              onChange={(e) => onChangeRatioRInput(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="meter-q2q1-input"
              className="block text-[11px] font-semibold text-slate-700"
            >
              Q₂ / Q₁
            </label>
            <input
              id="meter-q2q1-input"
              type="number"
              step="0.1"
              min="1.1"
              value={q2q1Input}
              onChange={(e) => onChangeQ2Q1Input(e.target.value)}
              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Computed Q1-Q4 Table */}
        {calculatedPoints.valid ? (
          <div className="overflow-hidden rounded border border-slate-200">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-2.5 py-1.5 font-semibold">Titik</th>
                  <th className="px-2.5 py-1.5 font-semibold">Rumus</th>
                  <th className="px-2.5 py-1.5 text-right font-semibold">m³/jam</th>
                  <th className="px-2.5 py-1.5 text-right font-semibold">L/jam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {calculatedPoints.orderedPoints.map((pt) => (
                  <tr
                    key={`tbl-${pt.id}`}
                    className={
                      pt.id === activeTargetPoint ? 'bg-sky-50/70 font-semibold text-slate-900' : 'text-slate-700'
                    }
                  >
                    <td className="px-2.5 py-1.5 font-bold">{pt.id}</td>
                    <td className="px-2.5 py-1.5 font-sans text-[11px]">{pt.formulaText}</td>
                    <td className="px-2.5 py-1.5 text-right">{pt.flowM3h}</td>
                    <td className="px-2.5 py-1.5 text-right">
                      {pt.flowLph.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {calculatedPoints.errorMessage}
          </p>
        )}
      </div>

      {/* Part 2: Stopwatch Measured Flow Verification Q = (ΔV / t) * 3600 */}
      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-900">
            Verifikasi Debit Stopwatch
          </h3>
          <span className="font-mono text-[11px] text-slate-500">
            Q = (ΔV / t) × 3.600
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {(['Q1', 'Q2', 'Q3', 'Q4'] as MeterTestPointId[]).map((ptId) => {
            const active = activeTargetPoint === ptId;
            return (
              <button
                key={`calc-pt-${ptId}`}
                type="button"
                onClick={() => onSelectTargetPoint(ptId)}
                aria-pressed={active}
                className={`min-h-8 rounded border px-2 py-1 font-mono text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {ptId}
              </button>
            );
          })}
        </div>

        {stopwatchSeconds > 0 && stopwatchDeltaLiters > 0 && (
          <button
            type="button"
            onClick={onUseStopwatchReading}
            className="w-full rounded border border-sky-200 bg-sky-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-sky-900 hover:bg-sky-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600"
          >
            Salin Data Stopwatch ({stopwatchDeltaLiters.toFixed(2)} L / {stopwatchSeconds.toFixed(1)} s)
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="meter-delta-v-input"
              className="block text-xs font-semibold text-slate-800"
            >
              Volume ΔV (Liter)
            </label>
            <input
              id="meter-delta-v-input"
              type="number"
              step="0.1"
              min="0.1"
              value={deltaVolumeInput}
              onChange={(e) => onChangeDeltaVolumeInput(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="meter-elapsed-s-input"
              className="block text-xs font-semibold text-slate-800"
            >
              Waktu t (detik)
            </label>
            <input
              id="meter-elapsed-s-input"
              type="number"
              step="0.1"
              min="0.1"
              value={elapsedSecondsInput}
              onChange={(e) => onChangeElapsedSecondsInput(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        <div
          data-testid="meter-flow-calc-result"
          className={`rounded-md border p-3.5 ${
            !measuredResult.valid
              ? 'border-amber-300 bg-amber-50'
              : measuredResult.isWithinSettingBand
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-red-300 bg-red-50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              {measuredResult.isWithinSettingBand ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className={`h-4 w-4 ${measuredResult.valid ? 'text-red-700' : 'text-amber-700'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={
                  !measuredResult.valid
                    ? 'text-amber-900'
                    : measuredResult.isWithinSettingBand
                      ? 'text-emerald-900'
                      : 'text-red-900'
                }
              >
                {measuredResult.statusLabel}
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-slate-700">
              Target {targetPoint.flowLph.toLocaleString('id-ID')} L/jam
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-mono text-xl font-bold tabular-nums text-slate-900">
              {measuredResult.measuredLph === null
                ? '—'
                : `${measuredResult.measuredLph.toLocaleString('id-ID')} L/jam`}
            </span>
            {measuredResult.measuredM3h !== null && (
              <span className="font-mono text-xs tabular-nums text-slate-600">
                ({measuredResult.measuredM3h} m³/jam)
              </span>
            )}
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {measuredResult.recommendation}
          </p>
        </div>
      </div>
    </div>
  );
};
