import React, { useRef, useState } from 'react';
import type { BusCapacityL } from '../data/busInstallationData';
import {
  BUS_MENISCUS_COMPONENTS,
  BUS_MENISCUS_PRESETS,
  type BusMeniscusPresetId,
} from '../data/busMeniscusData';
import type { InstallationComponent } from '../data/installationData';
import {
  BUS_NECK_SCALE_MAX_ML,
  BUS_NECK_SCALE_MIN_ML,
  BUS_NECK_STEP_ML,
  PLATE_TOP_TO_ZERO_OFFSET_ML,
  calculateBusMeniscusVolume,
  clampPlateZeroMl,
  evaluateMeniscusAlignment,
  formatSignedMl,
} from '../utils/busMeniscusMetrology';
import type { VisualMode } from './InstallationDiagram';

interface BusMeniscusDiagramProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  visualMode: VisualMode;
  showGrid: boolean;
  showCallouts: boolean;
  selectedId: string;
  highlightedIds: string[];
  nominalVolumeL: BusCapacityL;
  meniscusReadingMl: number;
  plateZeroReadingMl: number;
  eyeOffsetMl: number;
  activePresetId: BusMeniscusPresetId;
  onSelectComponent: (id: string) => void;
  onChangePlateZeroMl: (nextMl: number) => void;
  onSelectPreset: (presetId: BusMeniscusPresetId) => void;
}

const ZERO_Y = 416;
const PX_PER_ML = 1.914;

function mlToSvgY(ml: number): number {
  return ZERO_Y - ml * PX_PER_ML;
}

function getOverlayCoords(
  comp: InstallationComponent,
  visualMode: VisualMode,
  activePresetId: BusMeniscusPresetId,
  meniscusBottomNeckPosMl: number,
  plateTopNeckPosMl: number,
  plateZeroReadingMl: number
): { anchor: { x: number; y: number }; labelPos: { x: number; y: number } } {
  if (visualMode === 'reference') {
    const refPresetMl = activePresetId === 'plus-16' ? 16 : -33.5;
    const refMeniscusY = mlToSvgY(refPresetMl + PLATE_TOP_TO_ZERO_OFFSET_ML);
    const refZeroPlateY = mlToSvgY(refPresetMl);
    const refLockKnobY = refZeroPlateY + 121;

    switch (comp.id) {
      case 'meniscus-main-scale':
        return { anchor: { x: 482, y: mlToSvgY(100) }, labelPos: { x: 148, y: 205 } };
      case 'meniscus-nominal-zero':
        return { anchor: { x: 482, y: ZERO_Y }, labelPos: { x: 148, y: 416 } };
      case 'meniscus-curve':
        return {
          anchor: { x: 600, y: refMeniscusY },
          labelPos: { x: 1036, y: activePresetId === 'plus-16' ? 236 : 316 },
        };
      case 'meniscus-sliding-plate':
        return {
          anchor: { x: 632, y: refZeroPlateY },
          labelPos: { x: 1036, y: activePresetId === 'plus-16' ? 385 : 468 },
        };
      case 'meniscus-lock-knob':
        return {
          anchor: { x: 616, y: refLockKnobY },
          labelPos: { x: 1036, y: activePresetId === 'plus-16' ? 526 : 604 },
        };
      case 'meniscus-nameplate':
        return {
          anchor: { x: 716, y: 452 },
          labelPos: { x: 1036, y: activePresetId === 'plus-16' ? 676 : 728 },
        };
      default:
        return { anchor: comp.anchor, labelPos: comp.labelPos };
    }
  }

  // Minimalist interactive schematic coordinates (neck column centered at x = 324)
  const meniscusY = mlToSvgY(meniscusBottomNeckPosMl);
  const plateZeroY = mlToSvgY(plateZeroReadingMl);
  const plateLockY = mlToSvgY(plateTopNeckPosMl) + 204;

  switch (comp.id) {
    case 'meniscus-main-scale':
      return { anchor: { x: 244, y: mlToSvgY(100) }, labelPos: { x: 104, y: 205 } };
    case 'meniscus-nominal-zero':
      return { anchor: { x: 244, y: ZERO_Y }, labelPos: { x: 104, y: 416 } };
    case 'meniscus-curve':
      return { anchor: { x: 324, y: meniscusY }, labelPos: { x: 560, y: 215 } };
    case 'meniscus-sliding-plate':
      return { anchor: { x: 356, y: plateZeroY }, labelPos: { x: 560, y: 378 } };
    case 'meniscus-lock-knob':
      return { anchor: { x: 324, y: plateLockY }, labelPos: { x: 560, y: 536 } };
    case 'meniscus-nameplate':
      return { anchor: { x: 416, y: 412 }, labelPos: { x: 560, y: 678 } };
    default:
      return { anchor: comp.anchor, labelPos: comp.labelPos };
  }
}

function buildMeniscusLeaderPath(
  anchor: { x: number; y: number },
  labelPos: { x: number; y: number }
): string {
  const isLeft = labelPos.x < anchor.x;
  const edgeX = isLeft ? labelPos.x + 86 : labelPos.x - 86;
  const elbowX = isLeft ? anchor.x - 42 : anchor.x + 42;
  if (Math.abs(anchor.y - labelPos.y) < 8) {
    return `M ${anchor.x} ${anchor.y} L ${edgeX} ${labelPos.y}`;
  }
  return `M ${anchor.x} ${anchor.y} L ${elbowX} ${anchor.y} L ${elbowX} ${labelPos.y} L ${edgeX} ${labelPos.y}`;
}

export const BusMeniscusDiagram: React.FC<BusMeniscusDiagramProps> = ({
  svgRef,
  visualMode,
  showGrid,
  showCallouts,
  selectedId,
  highlightedIds,
  nominalVolumeL,
  meniscusReadingMl,
  plateZeroReadingMl,
  eyeOffsetMl,
  activePresetId,
  onSelectComponent,
  onChangePlateZeroMl,
  onSelectPreset,
}) => {
  const [imageError, setImageError] = useState(false);
  const [isDraggingPlate, setIsDraggingPlate] = useState(false);
  const plateDragRef = useRef<{
    active: boolean;
    startY: number;
    startPlateMl: number;
  }>({
    active: false,
    startY: 0,
    startPlateMl: plateZeroReadingMl,
  });

  const alignment = evaluateMeniscusAlignment({
    meniscusReadingMl,
    plateZeroReadingMl,
    eyeOffsetMl,
  });

  const volumeCalc = calculateBusMeniscusVolume({
    nominalVolumeL,
    readingMl: meniscusReadingMl,
  });

  const activePreset =
    BUS_MENISCUS_PRESETS.find((p) => p.id === activePresetId) ??
    BUS_MENISCUS_PRESETS[0];

  const referenceImageUrl = `${import.meta.env.BASE_URL}assets/aistudio/${activePreset.imageFilename}`;

  const meniscusBottomY = mlToSvgY(alignment.meniscusBottomNeckPosMl);
  const plateTopY = mlToSvgY(alignment.plateTopNeckPosMl);
  const plateZeroY = mlToSvgY(alignment.plateZeroReadingMl);
  const plateHeightPx = 236;

  // Parallax eye-level geometry on the right instructional panel
  const eyeCenterX = 1098;
  const eyeCenterY = meniscusBottomY - eyeOffsetMl * PX_PER_ML;
  const rayHitX = 955;
  const rayHitY = meniscusBottomY;
  // Extended ray to left scale backdrop inside inset schematic
  const projectedScaleY = rayHitY + (rayHitY - eyeCenterY) * 0.42;

  const handlePlatePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    plateDragRef.current = {
      active: true,
      startY: e.clientY,
      startPlateMl: plateZeroReadingMl,
    };
    setIsDraggingPlate(true);
    onSelectComponent('meniscus-sliding-plate');
  };

  const handlePlatePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!plateDragRef.current.active) return;
    const svgEl = svgRef.current;
    const rect = svgEl?.getBoundingClientRect();
    const scaleY = rect && rect.height > 0 ? 848 / rect.height : 1;
    const dySvg = (e.clientY - plateDragRef.current.startY) * scaleY;
    const dMl = -dySvg / PX_PER_ML;
    onChangePlateZeroMl(clampPlateZeroMl(plateDragRef.current.startPlateMl + dMl));
  };

  const handlePlatePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!plateDragRef.current.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    plateDragRef.current.active = false;
    setIsDraggingPlate(false);
  };

  const getDimOpacity = (id: string) => {
    if (!selectedId) return 1;
    if (selectedId === id || highlightedIds.includes(id)) return 1;
    return 0.72;
  };

  // Generate graduated ticks (-170 to +175 in steps of 5 mL, numbered every 50 mL)
  const scaleTicks: number[] = [];
  for (let ml = -170; ml <= 175; ml += BUS_NECK_STEP_ML) {
    scaleTicks.push(ml);
  }

  // Generate fine ticks on sliding plate (10 above 0, 10 below 0)
  const plateTicks: number[] = [];
  for (let k = -10; k <= 10; k += 1) {
    plateTicks.push(k);
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white select-none"
      style={{ aspectRatio: '1200 / 848' }}
      data-testid="bus-meniscus-stage"
    >
      {/* Reference Image Switcher Pill-Free Header Strip inside Stage (Referensi Asli only) */}
      {visualMode === 'reference' && (
        <div
          data-screen-only="true"
          className="no-print absolute top-3 right-3 z-10 flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs"
          role="group"
          aria-label="Pilih foto referensi pembacaan meniskus BUS"
        >
          {BUS_MENISCUS_PRESETS.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setImageError(false);
                  onSelectPreset(preset.id);
                }}
                aria-pressed={active}
                className={`min-h-7 rounded px-2.5 py-1 font-mono text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Reference Image Layer (centered 600x800 inside 1200x848) */}
      {visualMode === 'reference' && (
        <div className="pointer-events-none absolute inset-0 bg-white">
          {!imageError ? (
            <img
              src={referenceImageUrl}
              alt={`Foto referensi pembacaan meniskus Bejana Ukur Standar (BUS) ${activePreset.label}`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              style={{
                position: 'absolute',
                left: '25%',
                top: `${(24 / 848) * 100}%`,
                width: '50%',
                height: `${(800 / 848) * 100}%`,
                objectFit: 'contain',
              }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center text-slate-600">
              <p className="text-sm font-medium text-slate-800">
                Gambar referensi meniskus tidak tersedia
              </p>
            </div>
          )}
        </div>
      )}

      {/* Main SVG Technical Plate */}
      <svg
        ref={svgRef}
        viewBox="0 0 1200 848"
        className="relative z-[1] h-full w-full"
        role="img"
        aria-label="Ilustrasi teknis cara pembacaan meniskus Bejana Ukur Standar (BUS)"
      >
        <defs>
          <pattern id="meniscus-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
          </pattern>
          <linearGradient id="metal-neck-bg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="18%" stopColor="#E2E8F0" />
            <stop offset="50%" stopColor="#F8FAFC" />
            <stop offset="82%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="sliding-plate-bg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="35%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="bus-water-col" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="50%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <clipPath id="sight-tube-clip">
            <rect x="292" y="34" width="64" height="776" />
          </clipPath>
        </defs>

        {/* Background Grid in Minimalist Mode */}
        {visualMode === 'minimalist' && (
          <g>
            <rect width="1200" height="848" fill="#FFFFFF" />
            {showGrid && <rect width="1200" height="848" fill="url(#meniscus-grid)" />}
          </g>
        )}

        {/* Reference Mode Left/Right Callout Sidebars */}
        {visualMode === 'reference' && (
          <g>
            {/* Subtle frame around centered MDH photo */}
            <rect
              x="300"
              y="24"
              width="600"
              height="800"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="1.2"
            />
            <text
              x="600"
              y="840"
              textAnchor="middle"
              fill="#475569"
              fontSize="12"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              {activePreset.summary}
            </text>
          </g>
        )}

        {/* Minimalist Interactive BUS Neck & Sliding Plate Schematic */}
        {visualMode === 'minimalist' && (
          <g>
            {/* Plate Title Strip (positioned cleanly over right instructional column) */}
            <text
              x="698"
              y="40"
              fill="#0F172A"
              fontSize="14"
              fontWeight="700"
              fontFamily="Inter, sans-serif"
            >
              PEMBACAAN MENISKUS LEHER BEJANA UKUR STANDAR (BUS)
            </text>
            <text
              x="698"
              y="60"
              fill="#64748B"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
            >
              Skala utama ±150 mL (1 strip = 5 mL) · Geser pelat ke dasar meniskus
            </text>

            {/* Left Interactive BUS Neck Plate Frame */}
            <g transform="translate(0, 26)">
              <rect
                x="184"
                y="24"
                width="284"
                height="776"
                rx="4"
                fill="url(#metal-neck-bg)"
                stroke="#334155"
                strokeWidth="1.6"
              />

              {/* Sight glass dark backdrop */}
              <rect
                x="288"
                y="24"
                width="72"
                height="776"
                fill="#475569"
                stroke="#334155"
                strokeWidth="1.2"
              />

              {/* Water column with concave meniscus top inside glass tube */}
              <g clipPath="url(#sight-tube-clip)">
                <path
                  d={`M 292 ${meniscusBottomY - 11} Q 324 ${meniscusBottomY + 11} 356 ${meniscusBottomY - 11} L 356 810 L 292 810 Z`}
                  fill="url(#bus-water-col)"
                />
                {/* Crisp white concave meniscus highlight arc */}
                <path
                  d={`M 292 ${meniscusBottomY - 11} Q 324 ${meniscusBottomY + 11} 356 ${meniscusBottomY - 11}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                />
                {/* Glass inner wall specular highlight */}
                <line
                  x1="297"
                  y1="24"
                  x2="297"
                  y2="800"
                  stroke="#FFFFFF"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                />
              </g>

              {/* Main Scale Graduations (Left of sight glass) */}
              <g
                opacity={getDimOpacity('meniscus-main-scale')}
                onClick={() => onSelectComponent('meniscus-main-scale')}
                className="cursor-pointer"
              >
                {scaleTicks.map((ml) => {
                  const y = mlToSvgY(ml);
                  if (y < 42 || y > 786) return null;
                  const isMajor50 = ml % 50 === 0 && Math.abs(ml) <= 150;
                  const isMid25 = ml % 25 === 0 && !isMajor50;
                  const tickX1 = isMajor50 ? 250 : isMid25 ? 256 : 268;
                  const isZero = ml === 0;
                  return (
                    <g key={`tick-${ml}`}>
                      <line
                        x1={tickX1}
                        y1={y}
                        x2="288"
                        y2={y}
                        stroke={isZero ? '#0369A1' : '#0F172A'}
                        strokeWidth={isZero ? '2.4' : isMajor50 ? '1.8' : isMid25 ? '1.3' : '0.9'}
                      />
                      {isMajor50 && (
                        <text
                          x="244"
                          y={y + 4.5}
                          textAnchor="end"
                          fill={isZero ? '#0369A1' : '#0F172A'}
                          fontSize="13.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {Math.abs(ml)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* + / - Zone labels subtle */}
                <text
                  x="212"
                  y="102"
                  fill="#0369A1"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  (+) mL
                </text>
                <text
                  x="212"
                  y="742"
                  fill="#B45309"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  (−) mL
                </text>
              </g>

              {/* Horizontal projection guide from sliding plate `0` line to main scale */}
              <line
                x1="250"
                y1={plateZeroY}
                x2="356"
                y2={plateZeroY}
                stroke={alignment.isAligned ? '#047857' : '#D97706'}
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />

              {/* Horizontal tangent guide at true bottom of concave meniscus */}
              <line
                x1="288"
                y1={meniscusBottomY}
                x2="478"
                y2={meniscusBottomY}
                stroke="#0284C7"
                strokeWidth="1.3"
                strokeDasharray="3 3"
              />

              {/* Draggable Sliding Plate (Pelat Geser 10 - 0 - 10) */}
              <g
                data-testid="interactive-sliding-plate"
                onPointerDown={handlePlatePointerDown}
                onPointerMove={handlePlatePointerMove}
                onPointerUp={handlePlatePointerUp}
                onPointerCancel={handlePlatePointerUp}
                style={{ cursor: isDraggingPlate ? 'grabbing' : 'ns-resize' }}
                opacity={getDimOpacity('meniscus-sliding-plate')}
              >
                <rect
                  x="291"
                  y={plateTopY}
                  width="66"
                  height={plateHeightPx}
                  fill="url(#sliding-plate-bg)"
                  fillOpacity="0.9"
                  stroke={alignment.isAligned ? '#047857' : '#0F172A'}
                  strokeWidth={alignment.isAligned ? '1.8' : '1.2'}
                />
                {/* Top sight edge highlight */}
                <line
                  x1="291"
                  y1={plateTopY}
                  x2="357"
                  y2={plateTopY}
                  stroke={alignment.isAligned ? '#059669' : '#0F172A'}
                  strokeWidth="2.4"
                />
                {/* Fine 10 - 0 - 10 ticks centered around plateZeroY */}
                {plateTicks.map((k) => {
                  const py = plateZeroY - k * 8.4;
                  const isEdge = Math.abs(k) === 10;
                  const isCenter = k === 0;
                  const isMid = Math.abs(k) === 5;
                  const len = isEdge || isCenter ? 36 : isMid ? 26 : 18;
                  return (
                    <g key={`ptick-${k}`}>
                      <line
                        x1="292"
                        y1={py}
                        x2={292 + len}
                        y2={py}
                        stroke={isCenter ? '#0F172A' : '#1E293B'}
                        strokeWidth={isCenter ? '2' : isEdge ? '1.5' : '0.9'}
                      />
                      {(isCenter || isEdge) && (
                        <text
                          x="338"
                          y={py + 4}
                          fill="#0F172A"
                          fontSize="12.5"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {Math.abs(k)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Thumbscrew Lock Knob */}
                <circle
                  cx="324"
                  cy={plateTopY + plateHeightPx - 32}
                  r="13"
                  fill="#475569"
                  stroke="#0F172A"
                  strokeWidth="1.4"
                />
                <circle cx="321" cy={plateTopY + plateHeightPx - 35} r="4.5" fill="#94A3B8" />
                <text
                  x="324"
                  y={plateTopY + plateHeightPx - 7}
                  textAnchor="middle"
                  fill="#1E293B"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ↕ GESER
                </text>
              </g>

              {/* Engraved MDH Nameplate (Right side of BUS neck frame) */}
              <g
                transform="translate(414, 412) rotate(90)"
                opacity={getDimOpacity('meniscus-nameplate')}
                onClick={() => onSelectComponent('meniscus-nameplate')}
                className="cursor-pointer"
              >
                <text
                  x="0"
                  y="-16"
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="13.5"
                  fontWeight="700"
                  letterSpacing="2"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ISI NOMINAL {nominalVolumeL} L
                </text>
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="13.5"
                  fontWeight="700"
                  letterSpacing="2"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  MERK MDH
                </text>
                <text
                  x="0"
                  y="22"
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="12"
                  fontWeight="600"
                  letterSpacing="1.6"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  NO. SERIE 01/06
                </text>
              </g>
            </g>

            {/* Right Instructional Panel: Parallax & Concave Meniscus Detail */}
            <g transform="translate(698, 92)">
              {/* Card 1: Paralaks & Arah Pandang Mata */}
              <rect
                x="0"
                y="0"
                width="462"
                height="332"
                rx="6"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              <text
                x="20"
                y="26"
                fill="#0F172A"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                PRINSIP ANTI-PARALAKS (POSISI MATA SEJAJAR)
              </text>
              <text
                x="20"
                y="45"
                fill="#475569"
                fontSize="11"
                fontFamily="Inter, sans-serif"
              >
                Mata harus tegak lurus sejajar dasar meniskus dan garis 0 pelat geser.
              </text>

              {/* Cross-section glass tube inside Card 1 */}
              <rect
                x="150"
                y="72"
                width="108"
                height="218"
                fill="#FFFFFF"
                stroke="#64748B"
                strokeWidth="1.4"
              />
              {/* Reference scale ticks on left of inset tube */}
              {[-2, -1, 0, 1, 2].map((step) => {
                const ty = 178 - step * 34;
                return (
                  <g key={`inset-t-${step}`}>
                    <line
                      x1="150"
                      y1={ty}
                      x2="168"
                      y2={ty}
                      stroke="#0F172A"
                      strokeWidth={step === 0 ? '2' : '1'}
                    />
                    {step === 0 && (
                      <text
                        x="142"
                        y={ty + 4}
                        textAnchor="end"
                        fill="#0369A1"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        Titik Sah
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Concave Water inside Inset Tube */}
              <path
                d="M 152 162 Q 204 194 256 162 L 256 288 L 152 288 Z"
                fill="#0EA5E9"
                fillOpacity="0.88"
              />
              <path
                d="M 152 162 Q 204 194 256 162"
                fill="none"
                stroke="#0369A1"
                strokeWidth="2.2"
              />
              {/* Bottom meniscus tangent dot */}
              <circle cx="204" cy="178" r="4" fill="#0F172A" />

              {/* Wrong upper wall callout */}
              <line
                x1="256"
                y1="162"
                x2="306"
                y2="146"
                stroke="#DC2626"
                strokeWidth="1.1"
                strokeDasharray="3 2"
              />
              <text
                x="312"
                y="142"
                fill="#B91C1C"
                fontSize="10"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                Bukan tepi atas
              </text>
              <text
                x="312"
                y="155"
                fill="#B91C1C"
                fontSize="9.5"
                fontFamily="Inter, sans-serif"
              >
                (efek adhesi kaca)
              </text>

              {/* Sightline Ray from Eye */}
              {(() => {
                const clampedEyeY = Math.max(96, Math.min(258, 178 - eyeOffsetMl * 1.1));
                const isLevel = Math.abs(eyeOffsetMl) < 1;
                const projY = 178 + (178 - clampedEyeY) * 0.45;
                return (
                  <g>
                    <line
                      x1="398"
                      y1={clampedEyeY}
                      x2="204"
                      y2="178"
                      stroke={isLevel ? '#047857' : '#D97706'}
                      strokeWidth="1.8"
                      strokeDasharray={isLevel ? undefined : '5 3'}
                    />
                    {!isLevel && (
                      <line
                        x1="204"
                        y1="178"
                        x2="150"
                        y2={projY}
                        stroke="#D97706"
                        strokeWidth="1.6"
                        strokeDasharray="4 3"
                      />
                    )}
                    {/* Eye icon */}
                    <g transform={`translate(402, ${clampedEyeY})`}>
                      <path
                        d="M -16 0 Q 0 -11 16 0 Q 0 11 -16 0 Z"
                        fill="#FFFFFF"
                        stroke={isLevel ? '#047857' : '#D97706'}
                        strokeWidth="1.8"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="4.5"
                        fill={isLevel ? '#047857' : '#D97706'}
                      />
                      <text
                        x="0"
                        y="22"
                        textAnchor="middle"
                        fill={isLevel ? '#047857' : '#B45309'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {isLevel ? '0° SEJAJAR' : 'PARALAKS'}
                      </text>
                    </g>
                  </g>
                );
              })()}

              {/* Parallax Note Footer */}
              <text
                x="20"
                y="314"
                fill={Math.abs(eyeOffsetMl) < 1 ? '#047857' : '#B45309'}
                fontSize="11"
                fontWeight="600"
                fontFamily="Inter, sans-serif"
              >
                {alignment.parallaxNote}
              </text>

              {/* Card 2: Live Readout & Formula Card */}
              <rect
                x="0"
                y="352"
                width="462"
                height="248"
                rx="6"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              <text
                x="20"
                y="378"
                fill="#0F172A"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                KONVERSI PEMBACAAN KE VOLUME AKTUAL (V_BUS)
              </text>
              <text
                x="20"
                y="400"
                fill="#475569"
                fontSize="11.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                V_BUS = V_nominal ± Pembacaan_Skala (mL)
              </text>

              {/* Live metrics table */}
              <g transform="translate(20, 420)">
                <rect x="0" y="0" width="202" height="66" rx="4" fill="#F8FAFC" stroke="#E2E8F0" />
                <text x="12" y="22" fill="#64748B" fontSize="10.5" fontFamily="Inter, sans-serif">
                  Pembacaan Meniskus
                </text>
                <text
                  x="12"
                  y="48"
                  fill={meniscusReadingMl >= 0 ? '#0369A1' : '#B45309'}
                  fontSize="20"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {volumeCalc.formattedReadingMl}
                </text>

                <rect x="218" y="0" width="204" height="66" rx="4" fill="#F0F9FF" stroke="#BAE6FD" />
                <text x="230" y="22" fill="#0369A1" fontSize="10.5" fontFamily="Inter, sans-serif">
                  Volume Aktual V_BUS
                </text>
                <text
                  x="230"
                  y="48"
                  fill="#0F172A"
                  fontSize="20"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {volumeCalc.formattedActualVolumeL}
                </text>
              </g>

              {/* Step-by-step substitution */}
              <text
                x="20"
                y="514"
                fill="#334155"
                fontSize="12"
                fontFamily="IBM Plex Mono, monospace"
              >
                = {volumeCalc.nominalVolumeMl.toLocaleString('id-ID')} mL{' '}
                {meniscusReadingMl >= 0 ? '+' : '−'}{' '}
                {Math.abs(meniscusReadingMl).toLocaleString('id-ID')} mL ={' '}
                {volumeCalc.formattedActualVolumeMl}
              </text>

              {/* Alignment badge inside card */}
              <rect
                x="20"
                y="534"
                width="422"
                height="46"
                rx="4"
                fill={alignment.isAligned ? '#ECFDF5' : '#FFFBEB'}
                stroke={alignment.isAligned ? '#A7F3D0' : '#FDE68A'}
              />
              <text
                x="34"
                y="554"
                fill={alignment.isAligned ? '#065F46' : '#92400E'}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                {alignment.alignmentLabel}
              </text>
              <text
                x="34"
                y="570"
                fill={alignment.isAligned ? '#047857' : '#B45309'}
                fontSize="10.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                Garis 0 pelat di {formatSignedMl(plateZeroReadingMl)} · Dasar meniskus di{' '}
                {formatSignedMl(meniscusReadingMl)}
              </text>
            </g>

            {/* Hidden live reference eye line metadata for screen readers */}
            <title>
              Pembacaan Meniskus BUS: {volumeCalc.formattedReadingMl}, Volume Aktual{' '}
              {volumeCalc.formattedActualVolumeL}
            </title>
            {/* Keep unused calculation vars clean */}
            <g opacity="0">
              <line x1={eyeCenterX} y1={eyeCenterY} x2={rayHitX} y2={projectedScaleY} />
            </g>
          </g>
        )}

        {/* Numbered Callout Pins 01–06 */}
        {showCallouts && (
          <g>
            {BUS_MENISCUS_COMPONENTS.map((comp) => {
              const isSelected = selectedId === comp.id;
              const isHighlighted = highlightedIds.includes(comp.id);
              const active = isSelected || isHighlighted;
              const { anchor, labelPos } = getOverlayCoords(
                comp,
                visualMode,
                activePresetId,
                alignment.meniscusBottomNeckPosMl,
                alignment.plateTopNeckPosMl,
                alignment.plateZeroReadingMl
              );
              // Adjust minimalist Y by the 26px neck frame transform
              const adjAnchor =
                visualMode === 'minimalist'
                  ? { x: anchor.x, y: anchor.y + 26 }
                  : anchor;
              const adjLabel =
                visualMode === 'minimalist'
                  ? { x: labelPos.x, y: labelPos.y + 26 }
                  : labelPos;

              const leaderPath = buildMeniscusLeaderPath(adjAnchor, adjLabel);

              return (
                <g
                  key={`callout-${comp.id}`}
                  onClick={() => onSelectComponent(comp.id)}
                  className="cursor-pointer"
                >
                  <path
                    d={leaderPath}
                    fill="none"
                    stroke={active ? '#0284C7' : '#475569'}
                    strokeWidth={active ? '1.8' : '1.15'}
                  />
                  <circle
                    cx={adjAnchor.x}
                    cy={adjAnchor.y}
                    r={active ? '4.5' : '3.2'}
                    fill={active ? '#0284C7' : '#0F172A'}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />

                  <rect
                    x={adjLabel.x - 86}
                    y={adjLabel.y - 16}
                    width="172"
                    height="32"
                    rx="4"
                    fill={active ? '#0F172A' : '#FFFFFF'}
                    stroke={active ? '#0F172A' : '#CBD5E1'}
                    strokeWidth="1.2"
                  />
                  <text
                    x={adjLabel.x - 74}
                    y={adjLabel.y + 4.5}
                    fill={active ? '#38BDF8' : '#0284C7'}
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {comp.code}
                  </text>
                  <text
                    x={adjLabel.x - 50}
                    y={adjLabel.y + 4.5}
                    fill={active ? '#FFFFFF' : '#0F172A'}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {comp.shortLabel}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
};
