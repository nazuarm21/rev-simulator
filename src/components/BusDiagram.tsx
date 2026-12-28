import React, { useRef, useState } from 'react';
import {
  BUS_COMPONENTS,
  BUS_VESSEL_CAPACITIES,
  type BusCapacityL,
} from '../data/busInstallationData';
import type { InstallationComponent } from '../data/installationData';
import type { BusHydraulicState } from '../utils/busMetrology';
import { clampValveOpening, getNextValvePresetOpening } from '../utils/metrology';
import type { VisualMode } from './InstallationDiagram';

interface BusDiagramProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  visualMode: VisualMode;
  showGrid: boolean;
  showCallouts: boolean;
  selectedId: string;
  highlightedIds: string[];
  pumpOn: boolean;
  ballValveOpen: boolean;
  drainValveOpen: boolean;
  valveOpeningPercent: number;
  vesselCapacityL: BusCapacityL;
  hydraulic: BusHydraulicState;
  onSelectComponent: (id: string) => void;
  onTogglePump: () => void;
  onToggleBallValve: () => void;
  onToggleDrainValve: () => void;
  onChangeValveOpening: (nextPercent: number) => void;
  onChangeVesselCapacity: (capacity: BusCapacityL) => void;
}

const BUS_REFERENCE_IMAGE_PATH = `${import.meta.env.BASE_URL}assets/aistudio/BUS_20261208112526__1__6357e024.png`;

function buildBusLeaderPath(comp: InstallationComponent): string {
  const { anchor, labelPos } = comp;
  if (comp.id === 'bus-power') {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'bus-pump') {
    return `M ${anchor.x} ${anchor.y - 18} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'bus-rotameter') {
    return `M ${anchor.x} ${anchor.y} L 656 ${anchor.y} L 656 ${labelPos.y + 30} L ${labelPos.x} ${labelPos.y + 30} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'bus-vessel') {
    return `M ${anchor.x} ${anchor.y} L ${anchor.x} ${labelPos.y + 30} L ${labelPos.x} ${labelPos.y + 30} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  if (comp.id === 'bus-drain-valve') {
    return `M ${anchor.x} ${anchor.y} L 968 ${anchor.y} L ${labelPos.x} ${labelPos.y - 16}`;
  }
  if (comp.id === 'bus-reservoir') {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y - 16}`;
  }
  if (Math.abs(anchor.x - labelPos.x) < 6) {
    return `M ${anchor.x} ${anchor.y} L ${labelPos.x} ${labelPos.y + 16}`;
  }
  const midY = labelPos.y + 34;
  return `M ${anchor.x} ${anchor.y} L ${anchor.x} ${midY} L ${labelPos.x} ${midY} L ${labelPos.x} ${labelPos.y + 16}`;
}

export const BusDiagram: React.FC<BusDiagramProps> = ({
  svgRef,
  visualMode,
  showGrid,
  showCallouts,
  selectedId,
  highlightedIds,
  pumpOn,
  ballValveOpen,
  drainValveOpen,
  valveOpeningPercent,
  vesselCapacityL,
  hydraulic,
  onSelectComponent,
  onTogglePump,
  onToggleBallValve,
  onToggleDrainValve,
  onChangeValveOpening,
  onChangeVesselCapacity,
}) => {
  const [imageError, setImageError] = useState(false);
  const [isDraggingValve, setIsDraggingValve] = useState(false);
  const valveDragRef = useRef<{
    active: boolean;
    startX: number;
    startPercent: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startPercent: valveOpeningPercent,
    moved: false,
  });

  const flowClass =
    hydraulic.flowRateLph >= 400
      ? 'flow-stream-fast'
      : hydraulic.flowRateLph >= 40
        ? 'flow-stream-medium'
        : hydraulic.flowRateLph > 0
          ? 'flow-stream-slow'
          : '';

  const stemLift = Math.round((valveOpeningPercent / 100) * 6);
  const floatY = 274 - Math.round((hydraulic.rotameterFloatPercent / 100) * 76);

  const vesselFillHeight = Math.round((hydraulic.vesselFillPercent / 100) * 116);
  const vesselWaterTopY = 342 - vesselFillHeight;
  const refVesselFillHeight = Math.round((hydraulic.vesselFillPercent / 100) * 124);
  const refVesselWaterTopY = 352 - refVesselFillHeight;

  const wheelAngleRad = (valveOpeningPercent / 100) * Math.PI * 4;
  const wheelSpokes = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]
    .map((phase) => {
      const theta = wheelAngleRad + phase;
      return {
        x: 696 + Math.sin(theta) * 14,
        front: Math.cos(theta) >= -0.15,
      };
    })
    .filter((s) => s.front);

  const handleValvePointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    valveDragRef.current = {
      active: true,
      startX: e.clientX,
      startPercent: valveOpeningPercent,
      moved: false,
    };
    setIsDraggingValve(true);
  };

  const handleValvePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!valveDragRef.current.active) return;
    const dx = e.clientX - valveDragRef.current.startX;
    if (Math.abs(dx) > 4) {
      valveDragRef.current.moved = true;
      onChangeValveOpening(
        clampValveOpening(valveDragRef.current.startPercent + dx * 0.75)
      );
    }
  };

  const handleValvePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!valveDragRef.current.active) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = valveDragRef.current.moved;
    valveDragRef.current.active = false;
    setIsDraggingValve(false);
    onSelectComponent('bus-rotameter');
    if (!didMove) {
      onChangeValveOpening(getNextValvePresetOpening(valveOpeningPercent));
    }
  };

  const handleValvePointerCancel = (e: React.PointerEvent<SVGGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    valveDragRef.current.active = false;
    setIsDraggingValve(false);
  };

  const getDimOpacity = (id: string) => {
    if (!selectedId) return 1;
    if (selectedId === id || highlightedIds.includes(id)) return 1;
    return 0.6;
  };

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white select-none"
      style={{ aspectRatio: '1200 / 848' }}
      data-testid="bus-diagram-stage"
    >
      {/* Reference Image Layer */}
      {visualMode === 'reference' && (
        <div className="absolute inset-0 bg-white">
          {!imageError ? (
            <img
              src={BUS_REFERENCE_IMAGE_PATH}
              alt="Gambar referensi instalasi pengujian meter air menggunakan Bejana Ukur Standar (BUS)"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center text-slate-600">
              <p className="text-sm font-medium text-slate-800">
                Gambar referensi BUS tidak tersedia
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Gunakan mode Ilustrasi Minimalis untuk melihat skema teknis BUS.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Main SVG Technical Plate (1200 x 848 aligned 1:1 with BUS image) */}
      <svg
        ref={svgRef}
        viewBox="0 0 1200 848"
        className="relative z-[1] h-full w-full"
        role="img"
        aria-label="Ilustrasi teknis instalasi pengujian meter air menggunakan Bejana Ukur Standar (BUS)"
      >
        <defs>
          <pattern id="bus-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.6" />
          </pattern>
          <pattern
            id="bus-concrete"
            width="10"
            height="10"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="10" stroke="#CBD5E1" strokeWidth="1.1" />
          </pattern>
          <marker
            id="bus-flow-arrow"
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
            <rect x="0" y="0" width="1200" height="848" fill="#FFFFFF" />
            {showGrid && <rect x="0" y="0" width="1200" height="848" fill="url(#bus-grid)" />}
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
            PELAT 02 · INSTALASI PENGUJIAN METER AIR DENGAN BEJANA UKUR STANDAR (BUS)
          </text>
          <text
            x="30"
            y="48"
            fill="#64748B"
            fontSize="11"
            fontWeight="500"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            Sistem Volumetrik Tertutup · Tangki Tekan &amp; Rotameter · Kapasitas 5 / 10 / 50 / 200 L
          </text>

          <g transform="translate(835, 24)">
            <rect x="0" y="4" width="14" height="6" rx="1" fill="#0284C7" />
            <text x="20" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Jalur Air
            </text>
            <rect x="86" y="4" width="14" height="6" rx="1" fill="#DC2626" />
            <text x="106" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Katup
            </text>
            <rect x="158" y="4" width="14" height="6" rx="1" fill="#0F172A" />
            <text x="178" y="10.5" fill="#475569" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
              Ukur &amp; BUS
            </text>
          </g>

          {visualMode === 'minimalist' && (
            <line x1="30" y1="66" x2="1170" y2="66" stroke="#E2E8F0" strokeWidth="1" />
          )}
        </g>

        {/* Minimalist Vector Apparatus Layer */}
        {visualMode === 'minimalist' && (
          <g>
            {/* Sub-bench foundation cavity */}
            <rect x="0" y="518" width="664" height="330" fill="#F8FAFC" />
            <line x1="0" y1="518" x2="664" y2="518" stroke="#94A3B8" strokeWidth="1" />

            {/* Ground Tank (10) */}
            <g
              style={{ opacity: getDimOpacity('bus-reservoir') }}
              onClick={() => onSelectComponent('bus-reservoir')}
              className="cursor-pointer"
            >
              <rect x="664" y="492" width="446" height="256" fill="#F1F5F9" stroke="#334155" strokeWidth="1.5" />
              {/* Tank Concrete Walls */}
              <rect x="638" y="492" width="26" height="260" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
              <rect x="638" y="492" width="26" height="260" fill="url(#bus-concrete)" opacity="0.55" />
              <rect x="1096" y="492" width="26" height="260" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
              <rect x="1096" y="492" width="26" height="260" fill="url(#bus-concrete)" opacity="0.55" />
              {/* Water Volume */}
              <rect x="664" y="556" width="432" height="174" fill="#E0F2FE" />
              <line x1="664" y1="556" x2="1096" y2="556" stroke="#0284C7" strokeWidth="2" />
              {/* Subtle water surface ticks */}
              <line x1="704" y1="572" x2="770" y2="572" stroke="#7DD3FC" strokeWidth="1.2" />
              <line x1="936" y1="576" x2="1008" y2="576" stroke="#7DD3FC" strokeWidth="1.2" />
            </g>

            {/* Bench Concrete Slab */}
            <g>
              <rect x="0" y="373" width="1200" height="145" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
              <rect x="0" y="373" width="1200" height="145" fill="url(#bus-concrete)" opacity="0.45" />
              <line x1="0" y1="492" x2="1200" y2="492" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* Bottom Suction Pipe (10) */}
            <g
              style={{ opacity: getDimOpacity('bus-reservoir') }}
              onClick={() => onSelectComponent('bus-reservoir')}
              className="cursor-pointer"
            >
              <rect x="95" y="446" width="22" height="162" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.5" />
              <path
                d="M 95 602 Q 95 623 116 623 L 130 623 L 130 601 L 117 601 Z"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <rect x="130" y="601" width="598" height="22" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.5" />
              {[224, 588, 720].map((fx) => (
                <rect key={fx} x={fx} y="597" width="8" height="30" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
              ))}
              <rect x="92" y="508" width="28" height="8" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
            </g>

            {/* Pump Concrete Pedestal */}
            <g style={{ opacity: getDimOpacity('bus-pump') }}>
              <rect x="34" y="388" width="176" height="62" rx="2" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.5" />
              <line x1="34" y1="404" x2="210" y2="404" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* Panel Sakelar & MCB Listrik (01) */}
            <g
              style={{ opacity: getDimOpacity('bus-power') }}
              onClick={() => {
                onSelectComponent('bus-power');
                onTogglePump();
              }}
              className="cursor-pointer"
            >
              {/* Conduit to pump */}
              <path
                d="M 54 238 L 54 348 Q 54 356 62 356 L 78 356"
                fill="none"
                stroke="#1E293B"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M 130 292 L 130 314 L 54 314"
                fill="none"
                stroke="#1E293B"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Left MCB Box */}
              <rect x="18" y="152" width="48" height="86" rx="2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.5" />
              <rect x="34" y="166" width="16" height="24" rx="1" fill="#334155" />
              <polygon points="42,202 35,216 41,216 38,228 49,212 43,212" fill="#EAB308" stroke="#0F172A" strokeWidth="0.8" />
              {/* 3-Lamp Control Panel */}
              <rect x="82" y="148" width="96" height="144" rx="3" fill="#F1F5F9" stroke="#0F172A" strokeWidth="1.6" />
              <rect x="90" y="156" width="80" height="128" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
              {/* Indicator lamps */}
              <circle cx="110" cy="176" r="7" fill={pumpOn ? '#CBD5E1' : '#DC2626'} stroke="#0F172A" strokeWidth="1.2" />
              <circle cx="130" cy="176" r="7" fill={pumpOn && hydraulic.blockedAt ? '#F59E0B' : '#E2E8F0'} stroke="#0F172A" strokeWidth="1.2" />
              <circle cx="150" cy="176" r="7" fill={pumpOn ? '#059669' : '#CBD5E1'} stroke="#0F172A" strokeWidth="1.2" />
              {/* Switch rocker */}
              <rect x="100" y="206" width="16" height="36" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.2" />
              <rect
                x="140"
                y="224"
                width="18"
                height="28"
                rx="2"
                fill={pumpOn ? '#059669' : '#DC2626'}
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              <text
                x="186"
                y="224"
                fill={pumpOn ? '#059669' : '#475569'}
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {pumpOn ? 'ON' : 'OFF'}
              </text>
            </g>

            {/* Pompa Air (02) */}
            <g
              style={{ opacity: getDimOpacity('bus-pump') }}
              onClick={() => onSelectComponent('bus-pump')}
              className="cursor-pointer"
            >
              <rect x="64" y="392" width="54" height="12" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              <rect x="144" y="392" width="44" height="12" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              <rect x="50" y="338" width="90" height="54" rx="5" fill="#0284C7" stroke="#0F172A" strokeWidth="1.5" />
              <rect x="82" y="328" width="38" height="10" rx="1.5" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.3" />
              {[348, 358, 368, 378].map((fy) => (
                <line key={fy} x1="64" y1={fy} x2="128" y2={fy} stroke="#0F172A" strokeWidth="1.1" />
              ))}
              <path
                d="M 140 340 L 178 340 L 194 352 L 224 352 L 224 380 L 194 380 L 178 392 L 140 392 Z"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <circle cx="164" cy="366" r="13" fill="#FFFFFF" fillOpacity="0.9" stroke="#0F172A" strokeWidth="1.2" />
              <path
                d="M 157 366 A 7 7 0 0 1 171 366"
                fill="none"
                stroke={pumpOn ? '#0284C7' : '#94A3B8'}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Tangki Tekan / Pressure Tank (03) */}
            <g
              style={{ opacity: getDimOpacity('bus-pressure-tank') }}
              onClick={() => onSelectComponent('bus-pressure-tank')}
              className="cursor-pointer"
            >
              {/* Rear Center Leg (subtle behind pipe) */}
              <polygon points="284,404 296,404 296,464 284,464" fill="#0369A1" stroke="#0F172A" strokeWidth="1.2" />
              {/* Bottom Discharge Pipe rising to main horizontal manifold */}
              <path
                d="M 291 406 L 291 466 L 380 466 L 380 342 L 404 342"
                fill="none"
                stroke="#0F172A"
                strokeWidth="22"
                strokeLinejoin="round"
              />
              <path
                d="M 291 406 L 291 466 L 380 466 L 380 342 L 404 342"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="19"
                strokeLinejoin="round"
              />
              {/* Front Tripod Support Legs */}
              <polygon points="242,400 256,400 242,468 230,468" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              <polygon points="324,400 338,400 350,468 338,468" fill="#0284C7" stroke="#0F172A" strokeWidth="1.4" />
              {/* Vessel Body */}
              <rect x="224" y="182" width="132" height="224" rx="54" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.6" />
              {/* Top Dome Cap */}
              <rect x="280" y="156" width="20" height="12" rx="3" fill="#0284C7" stroke="#0F172A" strokeWidth="1.3" />
              {/* Weld Seams */}
              <line x1="224" y1="264" x2="356" y2="264" stroke="#0F172A" strokeWidth="1.2" opacity="0.65" />
              <line x1="224" y1="354" x2="356" y2="354" stroke="#0F172A" strokeWidth="1.2" opacity="0.65" />
              {/* Pressure Gauge Window */}
              <rect x="256" y="294" width="68" height="22" rx="2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
              <text
                x="290"
                y="309"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.pressureBar.toFixed(1)} bar
              </text>
            </g>

            {/* Upper Horizontal Test Manifold + Overhead Delivery Pipe */}
            <g>
              {/* Horizontal manifold y=332..352 */}
              <rect x="382" y="332" width="318" height="20" fill="#BAE6FD" stroke="#0F172A" strokeWidth="1.5" />
              {/* Elbow up into Rotameter */}
              <path
                d="M 684 352 L 696 352 Q 706 352 706 340 L 706 312 L 686 312 L 686 332 L 684 332 Z"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Overhead pipe from Rotameter top to BUS */}
              <path
                d="M 686 198 L 686 154 Q 686 144 696 144 L 827 144 Q 837 144 837 154 L 837 204 L 819 204 L 819 162 L 704 162 L 704 198 Z"
                fill="#BAE6FD"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Flange Collars */}
              {[422, 536, 646].map((fx) => (
                <rect key={fx} x={fx} y="328" width="6" height="28" rx="1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
              ))}
              <rect x="681" y="182" width="30" height="8" rx="1" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
            </g>

            {/* Kran Pipa Utama (04) */}
            <g
              style={{ opacity: getDimOpacity('bus-ball-valve') }}
              onClick={() => {
                onSelectComponent('bus-ball-valve');
                onToggleBallValve();
              }}
              className="cursor-pointer"
            >
              <rect x="456" y="328" width="26" height="28" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
              <rect x="464" y="316" width="10" height="12" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.1" />
              {ballValveOpen ? (
                <rect x="448" y="310" width="42" height="7" rx="2" fill="#DC2626" stroke="#0F172A" strokeWidth="1.2" />
              ) : (
                <rect x="466" y="282" width="7" height="34" rx="2" fill="#DC2626" stroke="#0F172A" strokeWidth="1.2" />
              )}
            </g>

            {/* Meter Air Uji (05) */}
            <g
              style={{ opacity: getDimOpacity('bus-test-meter') }}
              onClick={() => onSelectComponent('bus-test-meter')}
              className="cursor-pointer"
            >
              <rect x="556" y="314" width="68" height="24" rx="2" fill="#0284C7" stroke="#0F172A" strokeWidth="1.5" />
              <ellipse cx="590" cy="314" rx="31" ry="6" fill="#FDE047" stroke="#0F172A" strokeWidth="1.4" />
              <path
                d="M 575 326 L 605 326 M 599 322.5 L 605 326 L 599 329.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Rotameter & Kran Pengatur Laju Alir (06) */}
            <g style={{ opacity: getDimOpacity('bus-rotameter') }}>
              {/* Glass Rotameter Tube */}
              <rect
                x="682"
                y="196"
                width="28"
                height="100"
                rx="2"
                fill="#ECFEFF"
                stroke="#0F172A"
                strokeWidth="1.5"
                onClick={() => onSelectComponent('bus-rotameter')}
                className="cursor-pointer"
              />
              {/* Calibration Graduation Marks */}
              {[210, 224, 238, 252, 266, 280].map((ty) => (
                <line key={ty} x1="684" y1={ty} x2="692" y2={ty} stroke="#475569" strokeWidth="1" />
              ))}
              {/* Moving Orange Float Bob */}
              <rect
                x="686"
                y={floatY}
                width="20"
                height="11"
                rx="2"
                fill="#EA580C"
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              {/* Interactive Handwheel */}
              <g
                style={{ touchAction: 'none' }}
                onPointerDown={handleValvePointerDown}
                onPointerMove={handleValvePointerMove}
                onPointerUp={handleValvePointerUp}
                onPointerCancel={handleValvePointerCancel}
                data-testid="bus-svg-gate-valve"
                className={isDraggingValve ? 'cursor-grabbing' : 'cursor-ew-resize'}
              >
                <rect x="668" y="290" width="56" height="36" fill="transparent" />
                <rect
                  x="690"
                  y={305 - stemLift}
                  width="12"
                  height={8 + stemLift}
                  fill="#94A3B8"
                  stroke="#0F172A"
                  strokeWidth="1.1"
                />
                <rect
                  x="676"
                  y={298 - stemLift}
                  width="40"
                  height="8"
                  rx="4"
                  fill={valveOpeningPercent === 0 ? '#DC2626' : '#EA580C'}
                  stroke="#0F172A"
                  strokeWidth="1.3"
                />
                {wheelSpokes.map((spoke, i) => (
                  <line
                    key={`bus-spoke-${i}`}
                    x1={spoke.x}
                    y1={298 - stemLift}
                    x2={spoke.x}
                    y2={306 - stemLift}
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                ))}
              </g>
              {/* Crisp Opening Readout placed clearly to the left of glass tube */}
              <text
                x="672"
                y="264"
                textAnchor="end"
                fill={valveOpeningPercent === 0 ? '#B91C1C' : '#334155'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.activeRegime ?? 'TUTUP'} · {valveOpeningPercent}%
              </text>
            </g>

            {/* Bejana Ukur Standar / BUS (07) */}
            <g
              style={{ opacity: getDimOpacity('bus-vessel') }}
              onClick={() => onSelectComponent('bus-vessel')}
              className="cursor-pointer"
            >
              {/* Support Frame Legs resting on bench top y=373..462 */}
              <rect x="752" y="392" width="150" height="8" fill="#64748B" stroke="#0F172A" strokeWidth="1.3" />
              <line x1="758" y1="400" x2="758" y2="462" stroke="#334155" strokeWidth="5" />
              <line x1="896" y1="400" x2="896" y2="462" stroke="#334155" strokeWidth="5" />
              {/* Conical Bottom Hopper */}
              <polygon
                points="772,346 882,346 838,408 816,408"
                fill="#E2E8F0"
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              {/* Main Cylindrical Calibrated Vessel */}
              <rect
                x="784"
                y="214"
                width="86"
                height="132"
                rx="2"
                fill="#F8FAFC"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              {/* Top Neck Collar */}
              <rect x="778" y="204" width="98" height="12" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.4" />
              {/* Sight Glass Column */}
              <rect x="818" y="224" width="18" height="120" rx="2" fill="#FFFFFF" stroke="#334155" strokeWidth="1.2" />
              {/* Live Water Level inside Vessel & Sight Glass */}
              {vesselFillHeight > 0 && (
                <g>
                  <rect
                    x="786"
                    y={vesselWaterTopY}
                    width="82"
                    height={vesselFillHeight + 2}
                    fill="#38BDF8"
                    fillOpacity="0.28"
                  />
                  <rect
                    x="819"
                    y={vesselWaterTopY}
                    width="16"
                    height={vesselFillHeight + 2}
                    fill="#0284C7"
                    fillOpacity="0.78"
                  />
                  <line
                    x1="786"
                    y1={vesselWaterTopY}
                    x2="868"
                    y2={vesselWaterTopY}
                    stroke="#0284C7"
                    strokeWidth="2"
                  />
                </g>
              )}
              {/* Graduated Scale Ticks */}
              {[238, 256, 274, 292, 310, 328].map((sy) => (
                <line key={sy} x1="794" y1={sy} x2="814" y2={sy} stroke="#334155" strokeWidth="1.1" />
              ))}
              {/* Live BUS Volume Badge beside vessel */}
              <rect x="880" y="264" width="84" height="32" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
              <text
                x="922"
                y="278"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.collectedVolumeL.toFixed(1)}/{vesselCapacityL} L
              </text>
              <text
                x="922"
                y="291"
                textAnchor="middle"
                fill="#0284C7"
                fontSize="9"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.vesselFillPercent.toFixed(0)}%
              </text>
            </g>

            {/* Kran Penguras BUS & Drain Pipe into Ground Tank (08) */}
            <g
              style={{ opacity: getDimOpacity('bus-drain-valve') }}
              onClick={() => {
                onSelectComponent('bus-drain-valve');
                onToggleDrainValve();
              }}
              className="cursor-pointer"
            >
              {/* Angled drain pipe down into Ground Tank */}
              <path
                d="M 827 408 L 827 434 L 856 490 L 856 686"
                fill="none"
                stroke="#0F172A"
                strokeWidth="16"
                strokeLinejoin="round"
              />
              <path
                d="M 827 408 L 827 434 L 856 490 L 856 686"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="13"
                strokeLinejoin="round"
              />
              {/* Valve body + lever */}
              <rect x="818" y="426" width="18" height="20" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.3" />
              {drainValveOpen ? (
                <rect x="824" y="438" width="6" height="28" rx="1.5" fill="#DC2626" stroke="#0F172A" strokeWidth="1.1" />
              ) : (
                <rect x="802" y="432" width="28" height="6" rx="1.5" fill="#DC2626" stroke="#0F172A" strokeWidth="1.1" />
              )}
              <text
                x="796"
                y="454"
                textAnchor="end"
                fill={drainValveOpen ? '#DC2626' : '#334155'}
                fontSize="9"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {drainValveOpen ? 'KURAS' : 'TUTUP'}
              </text>
            </g>

            {/* Panel Kontrol Kapasitas BUS (09) */}
            <g style={{ opacity: getDimOpacity('bus-control-panel') }}>
              <rect
                x="988"
                y="138"
                width="148"
                height="196"
                rx="3"
                fill="#F1F5F9"
                stroke="#0F172A"
                strokeWidth="1.6"
                onClick={() => onSelectComponent('bus-control-panel')}
                className="cursor-pointer"
              />
              <rect x="996" y="146" width="132" height="20" rx="1.5" fill="#0F172A" />
              <text
                x="1062"
                y="159.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                CONTROL PANEL
              </text>
              {/* Top status lamps */}
              <circle
                cx="1062"
                cy="182"
                r="7.5"
                fill={hydraulic.statusCode === 'FILLING' || hydraulic.statusCode === 'FULL' ? '#059669' : '#CBD5E1'}
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              <circle
                cx="1062"
                cy="204"
                r="7.5"
                fill={hydraulic.statusCode === 'BLOCKED' ? '#DC2626' : '#E2E8F0'}
                stroke="#0F172A"
                strokeWidth="1.2"
              />
              {/* 4 Capacity Selector Buttons: 5L, 10L, 50L, 200L */}
              {BUS_VESSEL_CAPACITIES.map((cap, idx) => {
                const bx = 1004 + idx * 30;
                const active = vesselCapacityL === cap;
                return (
                  <g
                    key={cap}
                    onClick={() => {
                      onSelectComponent('bus-control-panel');
                      onChangeVesselCapacity(cap);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={bx + 12}
                      cy="236"
                      r="7"
                      fill={active ? '#059669' : '#E2E8F0'}
                      stroke="#0F172A"
                      strokeWidth="1.1"
                    />
                    <rect
                      x={bx}
                      y="252"
                      width="24"
                      height="18"
                      rx="2"
                      fill={active ? '#0F172A' : '#FFFFFF'}
                      stroke="#0F172A"
                      strokeWidth="1.1"
                    />
                    <text
                      x={bx + 12}
                      y="264"
                      textAnchor="middle"
                      fill={active ? '#FFFFFF' : '#0F172A'}
                      fontSize="8"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {cap}L
                    </text>
                  </g>
                );
              })}
              {/* Isolator Box beside panel */}
              <rect x="1148" y="160" width="38" height="72" rx="2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
              <rect x="1160" y="182" width="14" height="24" rx="1" fill="#334155" />
            </g>
          </g>
        )}

        {/* Reference-mode Interactive Hit Targets & Live Indicator Overlays */}
        {visualMode === 'reference' && (
          <g>
            {/* Power Panel Hit Target */}
            <rect
              x="12"
              y="138"
              width="170"
              height="160"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => {
                onSelectComponent('bus-power');
                onTogglePump();
              }}
            />
            {/* Ball Valve Hit Target */}
            <rect
              x="434"
              y="308"
              width="76"
              height="52"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => {
                onSelectComponent('bus-ball-valve');
                onToggleBallValve();
              }}
            />
            {/* Rotameter Float & Interactive Handwheel Overlay */}
            <rect
              x="688"
              y={floatY}
              width="13"
              height="10"
              rx="2"
              fill="#EA580C"
              stroke="#0F172A"
              strokeWidth="1.2"
              className="pointer-events-none"
            />
            <g
              style={{ touchAction: 'none' }}
              onPointerDown={handleValvePointerDown}
              onPointerMove={handleValvePointerMove}
              onPointerUp={handleValvePointerUp}
              onPointerCancel={handleValvePointerCancel}
              data-testid="bus-svg-gate-valve"
              className={isDraggingValve ? 'cursor-grabbing' : 'cursor-ew-resize'}
            >
              <rect x="668" y="280" width="56" height="46" fill="transparent" />
              <text
                x="664"
                y="264"
                textAnchor="end"
                fill={valveOpeningPercent === 0 ? '#B91C1C' : '#0F172A'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hydraulic.activeRegime ?? 'TUTUP'} · {valveOpeningPercent}%
              </text>
            </g>

            {/* Sight Glass Live Water Gauge Overlay on Reference BUS */}
            {refVesselFillHeight > 0 && (
              <rect
                x="823"
                y={refVesselWaterTopY}
                width="8"
                height={refVesselFillHeight}
                fill="#0284C7"
                fillOpacity="0.82"
                className="pointer-events-none"
              />
            )}
            <rect x="896" y="264" width="76" height="30" rx="3" fill="#FFFFFF" fillOpacity="0.95" stroke="#CBD5E1" strokeWidth="1" />
            <text
              x="934"
              y="278"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {hydraulic.collectedVolumeL.toFixed(1)}/{vesselCapacityL} L
            </text>
            <text
              x="934"
              y="289"
              textAnchor="middle"
              fill="#0284C7"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {hydraulic.vesselFillPercent.toFixed(0)}%
            </text>

            {/* Drain Valve Hit Target */}
            <rect
              x="795"
              y="420"
              width="58"
              height="48"
              fill="transparent"
              className="cursor-pointer"
              onClick={() => {
                onSelectComponent('bus-drain-valve');
                onToggleDrainValve();
              }}
            />

            {/* Reference Control Panel Capacity Hotspots (5L, 10L, 50L, 200L) */}
            {BUS_VESSEL_CAPACITIES.map((cap, idx) => (
              <rect
                key={`ref-cap-${cap}`}
                x={1029 + idx * 21.5}
                y="242"
                width="19"
                height="48"
                fill="transparent"
                stroke={vesselCapacityL === cap ? '#059669' : 'transparent'}
                strokeWidth="1.5"
                rx="2"
                className="cursor-pointer"
                onClick={() => {
                  onSelectComponent('bus-control-panel');
                  onChangeVesselCapacity(cap);
                }}
              />
            ))}
          </g>
        )}

        {/* Hydraulic Flow Visualization Overlay (works in BOTH Minimalist & Reference modes) */}
        <g className="pointer-events-none">
          {/* Suction line from Ground Tank to Pump */}
          {hydraulic.suctionActive && (
            <path
              d={
                visualMode === 'reference'
                  ? 'M 720 610 L 106 610 L 106 446'
                  : 'M 720 612 L 106 612 L 106 446'
              }
              fill="none"
              stroke="#0284C7"
              strokeWidth="4"
              strokeLinecap="round"
              className={flowClass}
            />
          )}

          {/* Pressure Tank to Ball Valve */}
          {hydraulic.upstreamActive && (
            <path
              d={
                visualMode === 'reference'
                  ? 'M 291 428 L 291 468 L 380 468 L 380 342 L 466 342'
                  : 'M 291 406 L 291 466 L 380 466 L 380 342 L 466 342'
              }
              fill="none"
              stroke={hydraulic.blockedAt === 'ball-valve' ? '#DC2626' : '#0284C7'}
              strokeWidth="4"
              strokeLinejoin="round"
              className={hydraulic.blockedAt === 'ball-valve' ? '' : flowClass}
            />
          )}

          {/* Ball Valve to Rotameter Handwheel */}
          {hydraulic.midstreamActive && (
            <path
              d={
                visualMode === 'reference'
                  ? 'M 472 342 L 694 342 L 694 306'
                  : 'M 472 342 L 696 342 L 696 306'
              }
              fill="none"
              stroke={hydraulic.blockedAt === 'gate-valve' ? '#DC2626' : '#0284C7'}
              strokeWidth="4"
              strokeLinejoin="round"
              className={hydraulic.blockedAt === 'gate-valve' ? '' : flowClass}
            />
          )}

          {/* Blocked barrier sign at Ball Valve */}
          {hydraulic.blockedAt === 'ball-valve' && (
            <g transform="translate(469, 342)">
              <line x1="0" y1="-15" x2="0" y2="15" stroke="#DC2626" strokeWidth="3" />
              <rect x="-48" y="18" width="96" height="18" rx="2" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1" />
              <text
                x="0"
                y="30"
                textAnchor="middle"
                fill="#B91C1C"
                fontSize="9"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                TERTAHAN 2.4 bar
              </text>
            </g>
          )}

          {/* Blocked barrier sign at Rotameter Valve (0%) */}
          {hydraulic.blockedAt === 'gate-valve' && (
            <g transform="translate(696, 304)">
              <line x1="-15" y1="0" x2="15" y2="0" stroke="#DC2626" strokeWidth="3" />
              <rect x="-50" y="16" width="100" height="18" rx="2" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1" />
              <text
                x="0"
                y="28"
                textAnchor="middle"
                fill="#B91C1C"
                fontSize="9"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                TERTAHAN 2.4 bar
              </text>
            </g>
          )}

          {/* Delivery stream through Rotameter overhead into BUS */}
          {hydraulic.deliveryActive && (
            <g>
              <path
                d="M 696 296 L 696 154 L 827 154 L 827 210"
                fill="none"
                stroke="#0284C7"
                strokeWidth="4"
                strokeLinejoin="round"
                className={flowClass}
              />
              <line
                x1="744"
                y1="136"
                x2="788"
                y2="136"
                stroke="#0284C7"
                strokeWidth="1.6"
                markerEnd="url(#bus-flow-arrow)"
              />
            </g>
          )}

          {/* Drain stream down into Ground Tank */}
          {hydraulic.drainFlowActive && (
            <path
              d={
                visualMode === 'reference'
                  ? 'M 822 434 L 854 494 L 854 686'
                  : 'M 827 424 L 856 490 L 856 684'
              }
              fill="none"
              stroke="#0284C7"
              strokeWidth="4"
              strokeLinecap="round"
              className="flow-stream-medium"
            />
          )}
        </g>

        {/* Technical Leader Lines & Anchors */}
        {showCallouts && (
          <g>
            {BUS_COMPONENTS.map((comp) => {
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
                    d={buildBusLeaderPath(comp)}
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
          {BUS_COMPONENTS.map((comp) => (
            <g
              key={`export-bus-${comp.id}`}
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
          {BUS_COMPONENTS.map((comp) => {
            const isSelected = selectedId === comp.id;
            const isStageFocus = highlightedIds.includes(comp.id);
            const leftPct = (comp.labelPos.x / 1200) * 100;
            const topPct = (comp.labelPos.y / 848) * 100;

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

      {/* Accessible Interactive Bench Control for Rotameter / Flow Valve aligned on open concrete bench */}
      <div
        data-testid="bus-diagram-gate-valve-control"
        style={{ left: '48%', top: '50.5%' }}
        className="no-print pointer-events-auto absolute z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center rounded border border-slate-300 bg-white/95 shadow-xs"
        role="group"
        aria-label="Kontrol langsung bukaan Kran Rotameter BUS"
      >
        <button
          type="button"
          onClick={() => {
            onSelectComponent('bus-rotameter');
            onChangeValveOpening(clampValveOpening(valveOpeningPercent - 5));
          }}
          disabled={valveOpeningPercent <= 0}
          aria-label="Kecilkan bukaan kran rotameter"
          className="flex h-6 w-6 items-center justify-center border-r border-slate-200 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:w-7"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectComponent('bus-rotameter');
            onChangeValveOpening(getNextValvePresetOpening(valveOpeningPercent));
          }}
          aria-label={`Putar kran rotameter BUS, bukaan saat ini ${valveOpeningPercent} persen`}
          title="Klik untuk ganti preset Q₁ / Q₂ / Q₃ / Tutup atau geser roda kran"
          className="flex h-6 items-center gap-1 px-2 font-mono text-[10px] font-semibold tabular-nums text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:px-2.5 md:text-[11px]"
        >
          <span className="hidden text-slate-500 md:inline">Bukaan</span>
          <span>{valveOpeningPercent}%</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectComponent('bus-rotameter');
            onChangeValveOpening(clampValveOpening(valveOpeningPercent + 5));
          }}
          disabled={valveOpeningPercent >= 100}
          aria-label="Besarkan bukaan kran rotameter"
          className="flex h-6 w-6 items-center justify-center border-l border-slate-200 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-sky-600 md:h-7 md:w-7"
        >
          +
        </button>
      </div>
    </div>
  );
};
