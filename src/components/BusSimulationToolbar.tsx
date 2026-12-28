import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Power,
  RotateCcw,
} from 'lucide-react';
import {
  BUS_VESSEL_CAPACITIES,
  type BusCapacityL,
} from '../data/busInstallationData';
import type { BusHydraulicState } from '../utils/busMetrology';
import { REGIME_OPENING_PERCENT } from '../utils/metrology';

interface BusSimulationToolbarProps {
  pumpOn: boolean;
  ballValveOpen: boolean;
  drainValveOpen: boolean;
  valveOpeningPercent: number;
  vesselCapacityL: BusCapacityL;
  hydraulic: BusHydraulicState;
  onTogglePump: () => void;
  onToggleBallValve: () => void;
  onToggleDrainValve: () => void;
  onChangeValveOpening: (nextPercent: number) => void;
  onChangeVesselCapacity: (capacity: BusCapacityL) => void;
  onFillToTarget: () => void;
  onResetVessel: () => void;
}

const VALVE_PRESETS: { label: string; percent: number }[] = [
  { label: 'Tutup', percent: 0 },
  { label: 'Q₁ Min', percent: REGIME_OPENING_PERCENT.Q1 },
  { label: 'Q₂ Transisi', percent: REGIME_OPENING_PERCENT.Q2 },
  { label: 'Q₃ Nominal', percent: REGIME_OPENING_PERCENT.Q3 },
];

export const BusSimulationToolbar: React.FC<BusSimulationToolbarProps> = ({
  pumpOn,
  ballValveOpen,
  drainValveOpen,
  valveOpeningPercent,
  vesselCapacityL,
  hydraulic,
  onTogglePump,
  onToggleBallValve,
  onToggleDrainValve,
  onChangeValveOpening,
  onChangeVesselCapacity,
  onFillToTarget,
  onResetVessel,
}) => {
  const zoneLabel =
    valveOpeningPercent === 0
      ? 'Tertutup (0 L/jam)'
      : `Zona ${hydraulic.activeRegime ?? 'Q1'} · ~${hydraulic.flowRateLph.toLocaleString('id-ID')} L/jam`;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      {/* Row 1: Primary Apparatus Switches + Live Metrics */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePump}
            aria-pressed={pumpOn}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              pumpOn
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Panel MCB: {pumpOn ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBallValve}
            aria-pressed={ballValveOpen}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              ballValveOpen
                ? 'border-sky-700 bg-sky-50 text-sky-900 hover:bg-sky-100'
                : 'border-red-700 bg-red-50 text-red-900 hover:bg-red-100'
            }`}
          >
            <span>Kran Utama: {ballValveOpen ? 'TERBUKA' : 'TERTUTUP'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDrainValve}
            aria-pressed={drainValveOpen}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              drainValveOpen
                ? 'border-amber-700 bg-amber-50 text-amber-950 hover:bg-amber-100'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <span>
              Kran Penguras BUS: {drainValveOpen ? 'TERBUKA (Kuras)' : 'TERTUTUP (Tampung)'}
            </span>
          </button>
        </div>

        {/* Live Tabular Metrics */}
        <div className="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 xl:border-t-0 xl:pt-0">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Debit Rotameter</div>
            <div
              data-testid="bus-metric-flow"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {hydraulic.flowRateLph.toLocaleString('id-ID')} L/jam
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Volume Tertampung</div>
            <div
              data-testid="bus-metric-volume"
              className="font-mono text-sm font-semibold tabular-nums text-slate-900"
            >
              {hydraulic.collectedVolumeL.toFixed(1)} / {vesselCapacityL} L
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Status Sistem</div>
            <div
              data-testid="bus-hydraulic-status"
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                hydraulic.statusCode === 'FILLING' || hydraulic.statusCode === 'FULL'
                  ? 'text-sky-700'
                  : hydraulic.statusCode === 'BLOCKED'
                    ? 'text-red-700'
                    : hydraulic.statusCode === 'DRAINING'
                      ? 'text-amber-700'
                      : 'text-slate-700'
              }`}
            >
              {hydraulic.statusCode === 'FILLING' ? (
                <Droplets className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : hydraulic.statusCode === 'BLOCKED' ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{hydraulic.statusLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Capacity Selector (5L / 10L / 50L / 200L) + Presets + Quick Vessel Actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Kapasitas BUS:
            </span>
            <div
              className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Pilih kapasitas nominal Bejana Ukur Standar"
            >
              {BUS_VESSEL_CAPACITIES.map((cap) => {
                const active = vesselCapacityL === cap;
                return (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onChangeVesselCapacity(cap)}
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

          <div
            className="flex flex-wrap items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
            role="group"
            aria-label="Pilih preset bukaan kran rotameter"
          >
            {VALVE_PRESETS.map((item) => {
              const active = valveOpeningPercent === item.percent;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onChangeValveOpening(item.percent)}
                  aria-pressed={active}
                  className={`min-h-8 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onFillToTarget}
            className="inline-flex min-h-8 items-center gap-1.5 rounded border border-sky-700 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900 whitespace-nowrap shrink-0 hover:bg-sky-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600"
          >
            <span>Isi ke Target ({vesselCapacityL} L)</span>
          </button>
          <button
            type="button"
            onClick={onResetVessel}
            className="inline-flex min-h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kosongkan</span>
          </button>
        </div>
      </div>

      {/* Row 3: Continuous Rotameter / Gate Valve Slider */}
      <div className="mt-3.5 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="bus-valve-opening-slider"
            className="text-xs font-semibold text-slate-800"
          >
            Bukaan Kran Pengatur Rotameter (06)
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">{zoneLabel}</span>
            <span
              data-testid="bus-valve-opening-readout"
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900"
            >
              {valveOpeningPercent}%
            </span>
          </div>
        </div>

        <input
          id="bus-valve-opening-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={valveOpeningPercent}
          onChange={(e) => onChangeValveOpening(Number(e.target.value))}
          aria-valuetext={`${valveOpeningPercent} persen (${zoneLabel})`}
          className="mt-2 h-2 w-full cursor-pointer accent-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        />

        <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-slate-500">
          {VALVE_PRESETS.map((preset) => (
            <button
              key={`bus-tick-${preset.percent}`}
              type="button"
              onClick={() => onChangeValveOpening(preset.percent)}
              className={`rounded px-1 py-0.5 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                valveOpeningPercent === preset.percent
                  ? 'font-semibold text-sky-700'
                  : 'text-slate-500'
              }`}
            >
              {preset.percent}% · {preset.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
        {hydraulic.statusNote}
      </p>
    </div>
  );
};
