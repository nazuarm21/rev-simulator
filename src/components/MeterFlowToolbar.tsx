import React from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import type {
  CalculatedMeterTestPoints,
  MeterTestPointId,
} from '../utils/meterFlowMetrology';

interface MeterFlowToolbarProps {
  calculatedPoints: CalculatedMeterTestPoints;
  activeTargetPoint: MeterTestPointId;
  simulatedFlowLph: number;
  stopwatchRunning: boolean;
  stopwatchSeconds: number;
  stopwatchDeltaLiters: number;
  onSelectTargetPoint: (pointId: MeterTestPointId) => void;
  onChangeSimulatedFlowLph: (lph: number) => void;
  onToggleStopwatch: () => void;
  onResetStopwatch: () => void;
  onSendStopwatchToCalculator: () => void;
}

export const MeterFlowToolbar: React.FC<MeterFlowToolbarProps> = ({
  calculatedPoints,
  activeTargetPoint,
  simulatedFlowLph,
  stopwatchRunning,
  stopwatchSeconds,
  stopwatchDeltaLiters,
  onSelectTargetPoint,
  onChangeSimulatedFlowLph,
  onToggleStopwatch,
  onResetStopwatch,
  onSendStopwatchToCalculator,
}) => {
  const activeSpec = calculatedPoints.points[activeTargetPoint];
  const maxSliderLph = Math.max(2500, Math.ceil(calculatedPoints.points.Q4.flowLph * 1.25));
  const instantFlowFromStopwatch =
    stopwatchSeconds > 0 && stopwatchDeltaLiters > 0
      ? (stopwatchDeltaLiters / stopwatchSeconds) * 3600
      : null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      {/* Row 1: Stopwatch Controls & Live Metrics */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleStopwatch}
            aria-pressed={stopwatchRunning}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              stopwatchRunning
                ? 'border-amber-700 bg-amber-50 text-amber-950 hover:bg-amber-100'
                : 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            {stopwatchRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Jeda Stopwatch</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mulai Stopwatch</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetStopwatch}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onSendStopwatchToCalculator}
            disabled={stopwatchSeconds <= 0 || stopwatchDeltaLiters <= 0}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-sky-700 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 whitespace-nowrap shrink-0 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <span>Hitung dari Stopwatch</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Live Tabular Metrics */}
        <div className="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 xl:border-t-0 xl:pt-0">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Waktu Stopwatch (t)</div>
            <div
              data-testid="meter-stopwatch-time"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {stopwatchSeconds.toFixed(1)} detik
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Volume Terbaca (ΔV)</div>
            <div
              data-testid="meter-stopwatch-volume"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {stopwatchDeltaLiters.toFixed(2)} L
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Debit Terukur</div>
            <div
              data-testid="meter-measured-flow"
              className="font-mono text-sm font-semibold tabular-nums text-sky-800"
            >
              {instantFlowFromStopwatch !== null
                ? `${instantFlowFromStopwatch.toLocaleString('id-ID', { maximumFractionDigits: 1 })} L/jam`
                : `${simulatedFlowLph.toLocaleString('id-ID', { maximumFractionDigits: 1 })} L/jam`}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: 4-Point Target Cards (Q1, Q2, Q3, Q4) */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5 sm:grid-cols-4">
        {calculatedPoints.orderedPoints.map((pt) => {
          const active = pt.id === activeTargetPoint;
          return (
            <button
              key={pt.id}
              type="button"
              onClick={() => onSelectTargetPoint(pt.id)}
              aria-pressed={active}
              className={`rounded-md border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="font-mono font-bold">{pt.id}</span>
                <span className={active ? 'text-slate-300' : 'text-slate-500'}>
                  {pt.recommendedDial}
                </span>
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {pt.flowLph.toLocaleString('id-ID')} L/jam
              </div>
              <div className={`mt-0.5 font-mono text-[11px] tabular-nums ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {pt.recommendedVolumeL} L ≈ {pt.targetDurationSeconds} s
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 3: Simulated Pipe Flow Rate Control */}
      <div className="mt-3.5 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="meter-flow-sim-slider"
            className="text-xs font-semibold text-slate-800"
          >
            Simulasi Laju Alir Pipa (Target {activeTargetPoint}:{' '}
            {activeSpec.flowLph.toLocaleString('id-ID')} L/jam)
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeSimulatedFlowLph(0)}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Tutup (0)
            </button>
            <button
              type="button"
              onClick={() => onChangeSimulatedFlowLph(Math.round(activeSpec.flowLph * 0.88 * 10) / 10)}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              −12% Rendah
            </button>
            <button
              type="button"
              onClick={() => onChangeSimulatedFlowLph(activeSpec.flowLph)}
              className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-900 hover:bg-sky-100"
            >
              Tepat {activeTargetPoint}
            </button>
            <button
              type="button"
              onClick={() => onChangeSimulatedFlowLph(Math.round(activeSpec.flowLph * 1.12 * 10) / 10)}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
            >
              +12% Tinggi
            </button>
          </div>
        </div>

        <input
          id="meter-flow-sim-slider"
          type="range"
          min={0}
          max={maxSliderLph}
          step={1}
          value={Math.min(maxSliderLph, Math.round(simulatedFlowLph))}
          onChange={(e) => onChangeSimulatedFlowLph(Number(e.target.value))}
          aria-valuetext={`${Math.round(simulatedFlowLph)} liter per jam`}
          className="mt-2 h-2 w-full cursor-pointer accent-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        />
      </div>
    </div>
  );
};
