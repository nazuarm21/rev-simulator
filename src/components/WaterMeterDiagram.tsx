import React, { useState } from 'react';
import type { InstallationComponent } from '../data/installationData';
import { METER_COMPONENTS } from '../data/meterFlowData';
import {
  decomposeMeterReadingLiters,
  type MeterSpecPreset,
  type MeterTestPointId,
} from '../utils/meterFlowMetrology';
import type { VisualMode } from './InstallationDiagram';

interface WaterMeterDiagramProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  visualMode: VisualMode;
  showGrid: boolean;
  showCallouts: boolean;
  selectedId: string;
  highlightedIds: string[];
  spec: MeterSpecPreset;
  q3M3h: number;
  ratioR: number;
  q2q1Ratio: number;
  meterTotalLiters: number;
  simulatedFlowLph: number;
  stopwatchRunning: boolean;
  stopwatchSeconds: number;
  stopwatchDeltaLiters: number;
  activeTargetPoint: MeterTestPointId;
  onSelectComponent: (id: string) => void;
}

const METER_REFERENCE_IMAGE_PATH = `${import.meta.env.BASE_URL}assets/aistudio/meter_air_fix_24c3531f.png`;

function buildMeterLeaderPath(comp: InstallationComponent): string {
  const { anchor, labelPos } = comp;
  if (comp.id === 'meter-odometer') {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'meter-specs') {
    return `M ${anchor.x} ${anchor.y} L 292 ${anchor.y} L 292 ${labelPos.y} L ${labelPos.x + 68} ${labelPos.y}`;
  }
  if (comp.id === 'meter-star') {
    return `M ${anchor.x} ${anchor.y} L 570 436 L 570 ${labelPos.y} L ${labelPos.x + 68} ${labelPos.y}`;
  }
  if (comp.id === 'meter-dial-001') {
    return `M 760 424 L 910 424 L 910 ${labelPos.y} L ${labelPos.x - 68} ${labelPos.y}`;
  }
  if (comp.id === 'meter-dial-0001') {
    return `M ${anchor.x} 552 L ${anchor.x} ${labelPos.y} L ${labelPos.x - 68} ${labelPos.y}`;
  }
  if (comp.id === 'meter-sni') {
    return `M ${anchor.x} ${anchor.y} L ${anchor.x} 676 L ${labelPos.x} 676 L ${labelPos.x} ${labelPos.y - 16}`;
  }
  if (comp.id === 'meter-housing') {
    return `M ${anchor.x} ${anchor.y} L 784 122 L ${labelPos.x - 68} 122`;
  }
  if (comp.id === 'meter-pipe') {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y - 16}`;
  }
  return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y}`;
}

function renderSubDialTicks(cx: number, cy: number, radius: number) {
  const ticks: React.ReactNode[] = [];
  for (let i = 0; i < 50; i++) {
    const angleDeg = i * 7.2 - 90;
    const rad = (angleDeg * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    const rOuter = radius - 1;
    const rInner = isMajor ? radius - 8 : radius - 4.5;
    const x1 = cx + Math.cos(rad) * rInner;
    const y1 = cy + Math.sin(rad) * rInner;
    const x2 = cx + Math.cos(rad) * rOuter;
    const y2 = cy + Math.sin(rad) * rOuter;
    ticks.push(
      <line
        key={`t-${cx}-${i}`}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="#0F172A"
        strokeWidth={isMajor ? '1.3' : '0.75'}
      />
    );
    if (isMajor) {
      const digit = i / 5;
      const rText = radius + 6.5;
      const tx = cx + Math.cos(rad) * rText;
      const ty = cy + Math.sin(rad) * rText + 3;
      ticks.push(
        <text
          key={`d-${cx}-${digit}`}
          x={tx}
          y={ty}
          textAnchor="middle"
          fill="#0F172A"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="IBM Plex Mono, monospace"
        >
          {digit}
        </text>
      );
    }
  }
  return ticks;
}

export const WaterMeterDiagram: React.FC<WaterMeterDiagramProps> = ({
  svgRef,
  visualMode,
  showGrid,
  showCallouts,
  selectedId,
  highlightedIds,
  spec,
  q3M3h,
  ratioR,
  q2q1Ratio,
  meterTotalLiters,
  simulatedFlowLph,
  stopwatchRunning,
  stopwatchSeconds,
  stopwatchDeltaLiters,
  activeTargetPoint,
  onSelectComponent,
}) => {
  const [imageError, setImageError] = useState(false);
  const dial = decomposeMeterReadingLiters(meterTotalLiters);

  const flowClass =
    simulatedFlowLph >= 400
      ? 'flow-stream-fast'
      : simulatedFlowLph >= 40
        ? 'flow-stream-medium'
        : simulatedFlowLph > 0
          ? 'flow-stream-slow'
          : '';

  const getDimOpacity = (id: string) => {
    if (!selectedId) return 1;
    if (selectedId === id || highlightedIds.includes(id)) return 1;
    return 0.65;
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white select-none"
      style={{ aspectRatio: '1200 / 845' }}
      data-testid="water-meter-diagram-stage"
    >
      {/* Reference Image Layer */}
      {visualMode === 'reference' && (
        <div className="absolute inset-0 bg-white">
          {!imageError ? (
            <img
              src={METER_REFERENCE_IMAGE_PATH}
              alt="Gambar referensi pelat register dan dial Meter Air SNI 2547:2008"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center text-slate-600">
              <p className="text-sm font-medium text-slate-800">
                Gambar referensi Meter Air tidak tersedia
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Gunakan mode Ilustrasi Minimalis untuk menampilkan skema dial interaktif.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Main SVG Plate (1200 x 845 aligned 1:1 with meter_air_fix_24c3531f.png) */}
      <svg
        ref={svgRef}
        viewBox="0 0 1200 845"
        className="relative z-[1] h-full w-full"
        role="img"
        aria-label="Ilustrasi teknis pembacaan dial dan perhitungan debit titik uji Meter Air"
      >
        <defs>
          <pattern id="meter-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
          </pattern>
          <marker
            id="meter-flow-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#0284C7" />
          </marker>
        </defs>

        {/* Minimalist Plate Canvas */}
        {visualMode === 'minimalist' && (
          <g>
            <rect x="0" y="0" width="1200" height="845" fill="#FFFFFF" />
            {showGrid && <rect x="0" y="0" width="1200" height="845" fill="url(#meter-grid)" />}
          </g>
        )}

        {/* Top Technical Title Block & Legend */}
        <g>
          {visualMode === 'reference' && (
            <rect
              x="18"
              y="10"
              width="1164"
              height="52"
              rx="4"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          )}
          <text
            x="30"
            y="30"
            fill="#0F172A"
            fontSize="13"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
            letterSpacing="0.03em"
          >
            PELAT 03 · IDENTIFIKASI DIAL &amp; HITUNG DEBIT TITIK UJI METER AIR
          </text>
          <text
            x="30"
            y="48"
            fill="#64748B"
            fontSize="11"
            fontWeight="500"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Standar SNI 2547:2008 / OIML R49 · Target Uji {activeTargetPoint} · Q = (ΔV / t) × 3.600 L/jam
          </text>

          <g transform="translate(838, 24)">
            <rect x="0" y="4" width="14" height="6" rx="1" fill="#0284C7" />
            <text x="20" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Aliran Air
            </text>
            <rect x="92" y="4" width="14" height="6" rx="1" fill="#EA580C" />
            <text x="112" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Jarum Uji
            </text>
            <rect x="184" y="4" width="14" height="6" rx="1" fill="#0F172A" />
            <text x="204" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Register m³
            </text>
          </g>

          {visualMode === 'minimalist' && (
            <line x1="30" y1="66" x2="1170" y2="66" stroke="#E2E8F0" strokeWidth="1" />
          )}
        </g>

        {/* Minimalist Vector Water Meter Assembly */}
        {visualMode === 'minimalist' && (
          <g>
            {/* Horizontal Test Pipe (08) */}
            <g
              style={{ opacity: getDimOpacity('meter-pipe') }}
              onClick={() => onSelectComponent('meter-pipe')}
              className="cursor-pointer"
            >
              <rect x="0" y="302" width="1200" height="216" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.6" />
              <rect x="0" y="302" width="1200" height="26" fill="#7DD3FC" opacity="0.55" />
              <rect x="0" y="492" width="1200" height="26" fill="#0284C7" opacity="0.28" />
              {/* Flow Direction Arrow */}
              <line
                x1="96"
                y1="410"
                x2="246"
                y2="410"
                stroke="#0284C7"
                strokeWidth="2.4"
                markerEnd="url(#meter-flow-arrow)"
              />
              <line
                x1="948"
                y1="410"
                x2="1104"
                y2="410"
                stroke="#0284C7"
                strokeWidth="2.4"
                markerEnd="url(#meter-flow-arrow)"
              />
            </g>

            {/* Outer Blue Casing & Locking Lugs + Brass Bezel (07) */}
            <g
              style={{ opacity: getDimOpacity('meter-housing') }}
              onClick={() => onSelectComponent('meter-housing')}
              className="cursor-pointer"
            >
              {/* 4 Casing Locking Lugs */}
              <rect x="378" y="218" width="44" height="32" rx="4" transform="rotate(-40 400 234)" fill="#0284C7" stroke="#0F172A" strokeWidth="1.6" />
              <rect x="814" y="274" width="44" height="32" rx="4" transform="rotate(-32 836 290)" fill="#0284C7" stroke="#0F172A" strokeWidth="1.6" />
              <rect x="342" y="544" width="44" height="32" rx="4" transform="rotate(-38 364 560)" fill="#0284C7" stroke="#0F172A" strokeWidth="1.6" />
              <rect x="742" y="618" width="44" height="32" rx="4" transform="rotate(-30 764 634)" fill="#0284C7" stroke="#0F172A" strokeWidth="1.6" />

              {/* Outer Blue Body Ring */}
              <circle cx="600" cy="422" r="286" fill="#0284C7" stroke="#0F172A" strokeWidth="2" />
              {/* Brass / Gold Bezel Ring */}
              <circle cx="600" cy="422" r="254" fill="#D4AF37" stroke="#0F172A" strokeWidth="1.8" />
              {/* Inner Shadow Ring */}
              <circle cx="600" cy="422" r="230" fill="#E2E8F0" stroke="#334155" strokeWidth="1.4" />
              {/* White Meter Faceplate */}
              <circle cx="600" cy="422" r="222" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.2" />
            </g>

            {/* Header Label on Dial Face */}
            <text
              x="600"
              y="264"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="16"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
              letterSpacing="0.06em"
            >
              {spec.id === 'linflow-16-r50' ? 'BANDUNG - INDONESIA' : 'METROLOGI AIR · SNI'}
            </text>
            <text
              x="612"
              y="296"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="17"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              m³
            </text>

            {/* 6-Digit Mechanical Odometer (01) */}
            <g
              style={{ opacity: getDimOpacity('meter-odometer') }}
              onClick={() => onSelectComponent('meter-odometer')}
              className="cursor-pointer"
            >
              <rect x="472" y="302" width="268" height="60" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.6" />
              {dial.odometerDigits.map((digit, idx) => {
                const dx = 480 + idx * 42;
                const isRed = idx >= 4;
                return (
                  <g key={`odo-${idx}`}>
                    <rect
                      x={dx}
                      y="309"
                      width="36"
                      height="46"
                      rx="2"
                      fill={isRed ? '#B91C1C' : '#0F172A'}
                      stroke="#475569"
                      strokeWidth="1"
                    />
                    <text
                      x={dx + 18}
                      y="342"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="30"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {digit}
                    </text>
                  </g>
                );
              })}
              {/* Decimal comma separator */}
              <text
                x="646"
                y="376"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="26"
                fontWeight="800"
                fontFamily="IBM Plex Mono, monospace"
              >
                ,
              </text>
              {/* x0.01 pointer triangle */}
              <polygon points="694,284 689,297 699,297" fill="#0F172A" />
              <polygon points="742,326 752,321 752,331" fill="#0F172A" />
              <text
                x="738"
                y="386"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                ×0,01
              </text>
            </g>

            {/* Brand & Metrology Specs Block (02) */}
            <g
              style={{ opacity: getDimOpacity('meter-specs') }}
              onClick={() => onSelectComponent('meter-specs')}
              className="cursor-pointer"
            >
              <rect x="424" y="400" width="128" height="108" rx="4" fill="#F8FAFC" fillOpacity="0.6" stroke="#E2E8F0" strokeWidth="1" />
              <rect x="432" y="404" width="16" height="16" rx="2" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="1.2" />
              <text x="440" y="416" textAnchor="middle" fill="#B91C1C" fontSize="10" fontWeight="700">
                Lf
              </text>
              <text
                x="454"
                y="416"
                fill="#0284C7"
                fontSize="14"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {spec.id === 'linflow-16-r50' ? 'LINFLOW' : 'METER UJI'}
              </text>
              <text x="432" y="444" fill="#0F172A" fontSize="14" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                Q₃ {q3M3h.toFixed(1)} m³/h
              </text>
              <text x="432" y="464" fill="#0F172A" fontSize="14" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                R  {ratioR} – H
              </text>
              <text x="432" y="484" fill="#0F172A" fontSize="13.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                Q₂/Q₁ = {q2q1Ratio.toFixed(1)}
              </text>
              <text x="432" y="502" fill="#0F172A" fontSize="13" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                ΔP ≤ {spec.maxDeltaPBar.toFixed(2)} bar
              </text>
            </g>

            {/* SNI Standard Badge (06) */}
            <g
              style={{ opacity: getDimOpacity('meter-sni') }}
              onClick={() => onSelectComponent('meter-sni')}
              className="cursor-pointer"
            >
              <rect x="470" y="520" width="44" height="24" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
              <text
                x="492"
                y="537"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="14"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                SNI
              </text>
              <text
                x="492"
                y="557"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {spec.sniLabel}
              </text>
            </g>

            {/* Central Flow Star Indicator (03) */}
            <g
              style={{ opacity: getDimOpacity('meter-star') }}
              onClick={() => onSelectComponent('meter-star')}
              className="cursor-pointer"
            >
              <circle cx="600" cy="406" r="29" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
              <circle cx="600" cy="406" r="22" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
              <g transform={`rotate(${dial.starAngleDeg} 600 406)`}>
                <polygon
                  points="600,384 606,400 622,406 606,412 600,428 594,412 578,406 594,400"
                  fill="#475569"
                  stroke="#0F172A"
                  strokeWidth="1"
                />
                <circle cx="600" cy="406" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
              </g>
            </g>

            {/* Right Sub-Dial ×0,001 (1 L / tick, 10 L / rev) (04) */}
            <g
              style={{ opacity: getDimOpacity('meter-dial-001') }}
              onClick={() => onSelectComponent('meter-dial-001')}
              className="cursor-pointer"
            >
              <circle cx="719" cy="424" r="30" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
              {renderSubDialTicks(719, 424, 38)}
              {/* Rotating Red Pointer */}
              <g transform={`rotate(${dial.x001AngleDeg} 719 424)`}>
                <path
                  d="M 719 392 L 726 420 A 12 12 0 1 1 712 420 Z"
                  fill="#EA580C"
                  stroke="#9A3412"
                  strokeWidth="1.2"
                />
                <circle cx="719" cy="424" r="3.5" fill="#FFFFFF" fillOpacity="0.45" />
              </g>
              <text
                x="719"
                y="486"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                ×0,001
              </text>
            </g>

            {/* Bottom Sub-Dial ×0,0001 (0.1 L / tick, 1 L / rev) (05) */}
            <g
              style={{ opacity: getDimOpacity('meter-dial-0001') }}
              onClick={() => onSelectComponent('meter-dial-0001')}
              className="cursor-pointer"
            >
              <circle cx="643" cy="509" r="30" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
              {renderSubDialTicks(643, 509, 38)}
              {/* Rotating Red Pointer */}
              <g transform={`rotate(${dial.x0001AngleDeg} 643 509)`}>
                <path
                  d="M 643 477 L 650 505 A 12 12 0 1 1 636 505 Z"
                  fill="#EA580C"
                  stroke="#9A3412"
                  strokeWidth="1.2"
                />
                <circle cx="643" cy="509" r="3.5" fill="#FFFFFF" fillOpacity="0.45" />
              </g>
              <text
                x="612"
                y="572"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                ×0,0001
              </text>
            </g>
          </g>
        )}

        {/* Reference-mode Interactive Hit Targets & Live Sub-dial Angle Indicator */}
        {visualMode === 'reference' && (
          <g>
            {/* Odometer Hit Target */}
            <rect
              x="472"
              y="296"
              width="270"
              height="68"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-odometer')}
            />
            {/* Specs Hit Target */}
            <rect
              x="418"
              y="404"
              width="134"
              height="104"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-specs')}
            />
            {/* Star Indicator Hit Target + subtle live sweep when running */}
            <circle
              cx="600"
              cy="406"
              r="30"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-star')}
            />
            {simulatedFlowLph > 0 && (
              <g transform={`rotate(${dial.starAngleDeg} 600 406)`} className="pointer-events-none">
                <circle cx="600" cy="382" r="3" fill="#0284C7" />
              </g>
            )}
            {/* x0.001 Sub-dial Hit Target + Live Tracker Dot */}
            <circle
              cx="716"
              cy="426"
              r="44"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-dial-001')}
            />
            {stopwatchDeltaLiters > 0 && (
              <g transform={`rotate(${dial.x001AngleDeg} 716 426)`} className="pointer-events-none">
                <line x1="716" y1="426" x2="716" y2="388" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="716" cy="388" r="4" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
              </g>
            )}
            {/* x0.0001 Sub-dial Hit Target + Live Tracker Dot */}
            <circle
              cx="641"
              cy="510"
              r="44"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-dial-0001')}
            />
            {stopwatchDeltaLiters > 0 && (
              <g transform={`rotate(${dial.x0001AngleDeg} 641 510)`} className="pointer-events-none">
                <line x1="641" y1="510" x2="641" y2="472" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="641" cy="472" r="4" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
              </g>
            )}
            {/* SNI Badge Hit Target */}
            <rect
              x="456"
              y="520"
              width="74"
              height="48"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => onSelectComponent('meter-sni')}
            />
          </g>
        )}

        {/* Animated Hydraulic Flow Stream inside Horizontal Pipes (BOTH modes) */}
        {simulatedFlowLph > 0 && (
          <g className="pointer-events-none">
            <path
              d="M 16 410 L 308 410"
              fill="none"
              stroke="#0284C7"
              strokeWidth="4.5"
              className={flowClass}
            />
            <path
              d="M 892 410 L 1184 410"
              fill="none"
              stroke="#0284C7"
              strokeWidth="4.5"
              className={flowClass}
            />
          </g>
        )}

        {/* Live Stopwatch & Dial Readout HUD on Plate */}
        <g data-screen-only="true">
          <rect
            x="24"
            y="78"
            width="238"
            height="58"
            rx="4"
            fill="#FFFFFF"
            fillOpacity="0.95"
            stroke={stopwatchRunning ? '#0284C7' : '#CBD5E1'}
            strokeWidth="1.2"
          />
          <text
            x="36"
            y="96"
            fill="#64748B"
            fontSize="10"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {stopwatchRunning ? 'STOPWATCH AKTIF' : 'STOPWATCH & PEMBACAAN DIAL'}
          </text>
          <text
            x="36"
            y="120"
            fill="#0F172A"
            fontSize="14.5"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            {stopwatchSeconds.toFixed(1)} s · ΔV {stopwatchDeltaLiters.toFixed(2)} L
          </text>
        </g>

        {/* Technical Leader Lines & Anchors */}
        {showCallouts && (
          <g>
            {METER_COMPONENTS.map((comp) => {
              const isSelected = selectedId === comp.id;
              const isStageFocus = highlightedIds.includes(comp.id);
              const strokeColor = isSelected
                ? '#0F172A'
                : isStageFocus
                  ? '#0284C7'
                  : '#64748B';

              return (
                <g key={comp.id}>
                  <path
                    d={buildMeterLeaderPath(comp)}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected ? '1.8' : '1.15'}
                  />
                  <circle
                    cx={comp.anchor.x}
                    cy={comp.anchor.y}
                    r={isSelected ? '4.5' : '3.4'}
                    fill={isSelected ? '#DC2626' : '#FFFFFF'}
                    stroke={strokeColor}
                    strokeWidth="1.6"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Export-Only Static Labels */}
        <g data-export-only="true" display="none">
          {METER_COMPONENTS.map((comp) => (
            <g
              key={`export-meter-${comp.id}`}
              transform={`translate(${comp.labelPos.x}, ${comp.labelPos.y})`}
            >
              <rect
                x="-68"
                y="-14"
                width="136"
                height="26"
                rx="3"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="1.1"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {comp.code} · {comp.shortLabel}
              </text>
            </g>
          ))}
        </g>
      </svg>

      {/* Accessible Interactive HTML Callout Buttons */}
      {showCallouts && (
        <div className="pointer-events-none absolute inset-0 z-[2]">
          {METER_COMPONENTS.map((comp) => {
            const isSelected = selectedId === comp.id;
            const isStageFocus = highlightedIds.includes(comp.id);
            const leftPct = (comp.labelPos.x / 1200) * 100;
            const topPct = (comp.labelPos.y / 845) * 100;

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSelectComponent(comp.id)}
                aria-label={`Pilih komponen ${comp.code}: ${comp.name}`}
                aria-pressed={isSelected}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-medium leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 md:px-2 md:py-1 md:text-[11px] ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : isStageFocus
                      ? 'border-sky-600 bg-sky-50 text-sky-950 hover:bg-sky-100'
                      : 'border-slate-300 bg-white/95 text-slate-800 hover:border-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold">{comp.code}</span>
                <span className="mx-1 hidden opacity-40 md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden md:inline">{comp.shortLabel}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
