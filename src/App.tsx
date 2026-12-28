import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Grid3X3, Layers, Printer, Tag } from 'lucide-react';
import { BusDiagram } from './components/BusDiagram';
import { BusMeniscusDiagram } from './components/BusMeniscusDiagram';
import { BusMeniscusToolbar } from './components/BusMeniscusToolbar';
import { BusSimulationToolbar } from './components/BusSimulationToolbar';
import {
  InstallationDiagram,
  type VisualMode,
} from './components/InstallationDiagram';
import { InstructionDeck, type DeckTab } from './components/InstructionDeck';
import { MeterFlowCalculatorPanel } from './components/MeterFlowCalculatorPanel';
import { MeterFlowToolbar } from './components/MeterFlowToolbar';
import { SimulationToolbar } from './components/SimulationToolbar';
import { WaterMeterDiagram } from './components/WaterMeterDiagram';
import {
  BUS_COMPONENTS,
  BUS_SOP_STAGES,
  type BusCapacityL,
  type BusSopStage,
} from './data/busInstallationData';
import {
  BUS_MENISCUS_COMPONENTS,
  BUS_MENISCUS_PRESETS,
  BUS_MENISCUS_SOP_STAGES,
  type BusMeniscusPresetId,
  type BusMeniscusSopStage,
} from './data/busMeniscusData';
import {
  INSTALLATION_COMPONENTS,
  SOP_STAGES,
  type FlowRegime,
  type SopStage,
} from './data/installationData';
import {
  METER_COMPONENTS,
  METER_FLOW_SOP_STAGES,
  type MeterFlowSopStage,
} from './data/meterFlowData';
import {
  calculateBusMeniscusVolume,
  clampMeniscusReadingMl,
  clampPlateZeroMl,
} from './utils/busMeniscusMetrology';
import {
  computeBusHydraulicState,
  stepBusVesselVolume,
} from './utils/busMetrology';
import {
  downloadDiagramPng,
  downloadDiagramSvg,
} from './utils/exportIllustration';
import {
  METER_SPEC_PRESETS,
  calculateTestFlowPoints,
  type MeterTestPointId,
} from './utils/meterFlowMetrology';
import {
  REGIME_OPENING_PERCENT,
  clampValveOpening,
  computeHydraulicState,
} from './utils/metrology';

type TestMethod = 'meter-flow' | 'bus' | 'master-meter';
type BusSubView = 'installation' | 'meniscus';

export default function App() {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [testMethod, setTestMethod] = useState<TestMethod>('meter-flow');
  const [visualMode, setVisualMode] = useState<VisualMode>('minimalist');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showCallouts, setShowCallouts] = useState<boolean>(true);

  const [selectedComponentId, setSelectedComponentId] = useState<string>('meter-specs');
  const [activeTab, setActiveTab] = useState<DeckTab>('calculator');
  const [activeStageId, setActiveStageId] = useState<string | null>(null);

  // Master Meter hydraulic state
  const [pumpOn, setPumpOn] = useState<boolean>(true);
  const [ballValveOpen, setBallValveOpen] = useState<boolean>(true);
  const [valveOpeningPercent, setValveOpeningPercent] = useState<number>(
    REGIME_OPENING_PERCENT.Q3
  );

  // BUS (Bejana Ukur Standar) hydraulic + meniscus state
  const [busSubView, setBusSubView] = useState<BusSubView>('installation');
  const [busPumpOn, setBusPumpOn] = useState<boolean>(true);
  const [busBallValveOpen, setBusBallValveOpen] = useState<boolean>(true);
  const [busDrainValveOpen, setBusDrainValveOpen] = useState<boolean>(false);
  const [busValveOpeningPercent, setBusValveOpeningPercent] = useState<number>(
    REGIME_OPENING_PERCENT.Q3
  );
  const [busVesselCapacityL, setBusVesselCapacityL] = useState<BusCapacityL>(50);
  const [busCollectedVolumeL, setBusCollectedVolumeL] = useState<number>(15.0);

  // BUS Meniscus Reading state
  const [meniscusNominalL, setMeniscusNominalL] = useState<BusCapacityL>(10);
  const [meniscusReadingMl, setMeniscusReadingMl] = useState<number>(16);
  const [plateZeroReadingMl, setPlateZeroReadingMl] = useState<number>(16);
  const [eyeOffsetMl, setEyeOffsetMl] = useState<number>(0);
  const [meniscusPresetId, setMeniscusPresetId] =
    useState<BusMeniscusPresetId>('plus-16');

  // Water Meter Test Flow Points & Stopwatch state
  const [meterPresetId, setMeterPresetId] = useState<string>(METER_SPEC_PRESETS[0].id);
  const [meterQ3Input, setMeterQ3Input] = useState<string>('1.6');
  const [meterRatioRInput, setMeterRatioRInput] = useState<string>('50');
  const [meterQ2Q1Input, setMeterQ2Q1Input] = useState<string>('1.6');
  const [activeTargetPoint, setActiveTargetPoint] = useState<MeterTestPointId>('Q3');
  const [simulatedFlowLph, setSimulatedFlowLph] = useState<number>(1600);
  const [meterTotalLiters, setMeterTotalLiters] = useState<number>(37722.6);
  const [stopwatchRunning, setStopwatchRunning] = useState<boolean>(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [stopwatchDeltaLiters, setStopwatchDeltaLiters] = useState<number>(0);
  const [meterDeltaVolumeInput, setMeterDeltaVolumeInput] = useState<string>('10');
  const [meterElapsedSecondsInput, setMeterElapsedSecondsInput] = useState<string>('22.5');

  // Shared Error Calculator inputs (for BUS & Master Meter)
  const [testedVolumeInput, setTestedVolumeInput] = useState<string>('50.4');
  const [masterVolumeInput, setMasterVolumeInput] = useState<string>('50.0');
  const [calcRegime, setCalcRegime] = useState<FlowRegime>('Q3');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const selectedMeterPreset = useMemo(
    () => METER_SPEC_PRESETS.find((p) => p.id === meterPresetId) ?? METER_SPEC_PRESETS[0],
    [meterPresetId]
  );

  const parsedQ3 = Number.parseFloat(meterQ3Input);
  const parsedRatioR = Number.parseFloat(meterRatioRInput);
  const parsedQ2Q1 = Number.parseFloat(meterQ2Q1Input);

  const calculatedMeterPoints = useMemo(
    () =>
      calculateTestFlowPoints({
        q3M3h: Number.isNaN(parsedQ3) ? 0 : parsedQ3,
        ratioR: Number.isNaN(parsedRatioR) ? 0 : parsedRatioR,
        q2q1Ratio: Number.isNaN(parsedQ2Q1) ? 0 : parsedQ2Q1,
      }),
    [parsedQ3, parsedRatioR, parsedQ2Q1]
  );

  const masterHydraulic = useMemo(
    () =>
      computeHydraulicState({
        pumpOn,
        ballValveOpen,
        valveOpeningPercent,
      }),
    [pumpOn, ballValveOpen, valveOpeningPercent]
  );

  const busHydraulic = useMemo(
    () =>
      computeBusHydraulicState({
        pumpOn: busPumpOn,
        ballValveOpen: busBallValveOpen,
        valveOpeningPercent: busValveOpeningPercent,
        drainValveOpen: busDrainValveOpen,
        vesselCapacityL: busVesselCapacityL,
        collectedVolumeL: busCollectedVolumeL,
      }),
    [
      busPumpOn,
      busBallValveOpen,
      busValveOpeningPercent,
      busDrainValveOpen,
      busVesselCapacityL,
      busCollectedVolumeL,
    ]
  );

  const meniscusVolumeCalc = useMemo(
    () =>
      calculateBusMeniscusVolume({
        nominalVolumeL: meniscusNominalL,
        readingMl: meniscusReadingMl,
      }),
    [meniscusNominalL, meniscusReadingMl]
  );

  // Advance BUS water level only while actively filling or draining
  const shouldTickBusVolume =
    testMethod === 'bus' &&
    busSubView === 'installation' &&
    (busHydraulic.statusCode === 'FILLING' ||
      (busDrainValveOpen && busCollectedVolumeL > 0));

  useEffect(() => {
    if (!shouldTickBusVolume) return;
    const intervalMs = 150;
    const timeScale = busHydraulic.flowRateLph < 150 ? 45 : 8;
    const timer = window.setInterval(() => {
      setBusCollectedVolumeL((prev) =>
        stepBusVesselVolume({
          currentVolumeL: prev,
          vesselCapacityL: busVesselCapacityL,
          flowRateLph: busHydraulic.flowRateLph,
          flowActive: busHydraulic.deliveryActive,
          drainValveOpen: busDrainValveOpen,
          dtSeconds: intervalMs / 1000,
          timeScale,
        })
      );
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    shouldTickBusVolume,
    busVesselCapacityL,
    busHydraulic.flowRateLph,
    busHydraulic.deliveryActive,
    busDrainValveOpen,
  ]);

  // Advance Water Meter Stopwatch & Dials only when stopwatch is running
  useEffect(() => {
    if (testMethod !== 'meter-flow' || !stopwatchRunning) return;
    const intervalMs = 100;
    const dtSec = intervalMs / 1000;
    const dLiters = (simulatedFlowLph / 3600) * dtSec;

    const timer = window.setInterval(() => {
      setStopwatchSeconds((prev) => Math.round((prev + dtSec) * 10) / 10);
      if (dLiters > 0) {
        setStopwatchDeltaLiters((prev) => prev + dLiters);
        setMeterTotalLiters((prev) => prev + dLiters);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [testMethod, stopwatchRunning, simulatedFlowLph]);

  const activeComponents =
    testMethod === 'meter-flow'
      ? METER_COMPONENTS
      : testMethod === 'bus'
        ? busSubView === 'meniscus'
          ? BUS_MENISCUS_COMPONENTS
          : BUS_COMPONENTS
        : INSTALLATION_COMPONENTS;

  const activeSopStages =
    testMethod === 'meter-flow'
      ? METER_FLOW_SOP_STAGES
      : testMethod === 'bus'
        ? busSubView === 'meniscus'
          ? BUS_MENISCUS_SOP_STAGES
          : BUS_SOP_STAGES
        : SOP_STAGES;

  const activeStage = useMemo(
    () => activeSopStages.find((s) => s.id === activeStageId) ?? null,
    [activeSopStages, activeStageId]
  );

  const highlightedIds = activeStage ? activeStage.focusComponentIds : [];

  const handleChangeMethod = (nextMethod: TestMethod) => {
    if (nextMethod === testMethod) return;
    setStopwatchRunning(false);
    setTestMethod(nextMethod);
    setActiveStageId(null);
    if (nextMethod === 'meter-flow') {
      setSelectedComponentId('meter-specs');
      setActiveTab('calculator');
    } else if (nextMethod === 'bus') {
      setSelectedComponentId(
        busSubView === 'meniscus' ? 'meniscus-curve' : 'bus-vessel'
      );
      setActiveTab('components');
      if (busSubView === 'meniscus') {
        setMasterVolumeInput(
          Number(meniscusVolumeCalc.actualVolumeL.toFixed(4)).toString()
        );
        setTestedVolumeInput((meniscusNominalL * 1.005).toFixed(3));
      } else {
        setTestedVolumeInput('50.4');
        setMasterVolumeInput('50.0');
      }
      setCalcRegime('Q3');
    } else {
      setSelectedComponentId('test-meter');
      setActiveTab('components');
      setTestedVolumeInput('100.8');
      setMasterVolumeInput('100.0');
      setCalcRegime('Q3');
    }
  };

  const handleChangeBusSubView = (nextView: BusSubView) => {
    if (nextView === busSubView) return;
    setBusSubView(nextView);
    setActiveStageId(null);
    if (nextView === 'meniscus') {
      setSelectedComponentId('meniscus-curve');
      setMasterVolumeInput(
        Number(meniscusVolumeCalc.actualVolumeL.toFixed(4)).toString()
      );
      setTestedVolumeInput((meniscusNominalL * 1.005).toFixed(3));
    } else {
      setSelectedComponentId('bus-vessel');
      setMasterVolumeInput(busVesselCapacityL.toFixed(1));
      setTestedVolumeInput((busVesselCapacityL * 1.008).toFixed(2));
    }
  };

  const handleSelectMeniscusPreset = (presetId: BusMeniscusPresetId) => {
    const preset = BUS_MENISCUS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setMeniscusPresetId(preset.id);
    setMeniscusNominalL(preset.nominalVolumeL);
    setMeniscusReadingMl(preset.readingMl);
    setPlateZeroReadingMl(preset.readingMl);
    setEyeOffsetMl(0);
  };

  const handleSendMeniscusVolumeToCalculator = (actualVolumeL: number) => {
    setMasterVolumeInput(Number(actualVolumeL.toFixed(4)).toString());
    const currentTested = Number.parseFloat(testedVolumeInput);
    if (
      Number.isNaN(currentTested) ||
      currentTested > meniscusNominalL * 1.5 ||
      currentTested < meniscusNominalL * 0.5
    ) {
      setTestedVolumeInput(meniscusNominalL.toFixed(2));
    }
    setActiveTab('calculator');
  };

  const handleSelectComponent = (id: string) => {
    setSelectedComponentId(id);
    setActiveTab('components');
  };

  const handleChangeBusCapacity = (cap: BusCapacityL) => {
    setBusVesselCapacityL(cap);
    setBusCollectedVolumeL((prev) => Math.min(prev, cap));
  };

  const handleSelectMeterPreset = (presetId: string) => {
    const preset = METER_SPEC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setMeterPresetId(preset.id);
    setMeterQ3Input(String(preset.q3M3h));
    setMeterRatioRInput(String(preset.ratioR));
    setMeterQ2Q1Input(String(preset.q2q1Ratio));

    const nextCalc = calculateTestFlowPoints({
      q3M3h: preset.q3M3h,
      ratioR: preset.ratioR,
      q2q1Ratio: preset.q2q1Ratio,
    });
    const pt = nextCalc.points[activeTargetPoint];
    setSimulatedFlowLph(pt.flowLph);
    setMeterDeltaVolumeInput(String(pt.recommendedVolumeL));
    setMeterElapsedSecondsInput(String(pt.targetDurationSeconds));
  };

  const handleSelectMeterTargetPoint = (pointId: MeterTestPointId) => {
    setActiveTargetPoint(pointId);
    if (calculatedMeterPoints.valid) {
      const pt = calculatedMeterPoints.points[pointId];
      setSimulatedFlowLph(pt.flowLph);
      setMeterDeltaVolumeInput(String(pt.recommendedVolumeL));
      setMeterElapsedSecondsInput(String(pt.targetDurationSeconds));
    }
  };

  const handleSendStopwatchToCalculator = () => {
    if (stopwatchSeconds <= 0 || stopwatchDeltaLiters <= 0) return;
    setMeterDeltaVolumeInput(stopwatchDeltaLiters.toFixed(2));
    setMeterElapsedSecondsInput(stopwatchSeconds.toFixed(1));
    setActiveTab('calculator');
  };

  const handleApplySopStage = (stage: SopStage) => {
    setActiveStageId(stage.id);
    if (testMethod === 'meter-flow' && 'meterPreset' in stage) {
      const mStage = stage as MeterFlowSopStage;
      const ptId = mStage.meterPreset.targetPointId;
      setActiveTargetPoint(ptId);
      setStopwatchRunning(false);
      setStopwatchSeconds(0);
      setStopwatchDeltaLiters(0);
      if (calculatedMeterPoints.valid) {
        const pt = calculatedMeterPoints.points[ptId];
        setSimulatedFlowLph(pt.flowLph);
        setMeterDeltaVolumeInput(String(pt.recommendedVolumeL));
        setMeterElapsedSecondsInput(String(pt.targetDurationSeconds));
      } else {
        setMeterDeltaVolumeInput(String(mStage.meterPreset.sampleDeltaVolumeL));
        setMeterElapsedSecondsInput(String(mStage.meterPreset.sampleElapsedSeconds));
      }
      setSelectedComponentId(mStage.meterPreset.focusCallout);
      return;
    }

    if (testMethod === 'bus' && 'meniscusPreset' in stage) {
      const menStage = stage as BusMeniscusSopStage;
      setMeniscusNominalL(menStage.meniscusPreset.nominalVolumeL);
      setMeniscusReadingMl(menStage.meniscusPreset.readingMl);
      setPlateZeroReadingMl(menStage.meniscusPreset.plateZeroMl);
      setEyeOffsetMl(menStage.meniscusPreset.eyeOffsetMl);
      if (menStage.meniscusPreset.presetId) {
        setMeniscusPresetId(menStage.meniscusPreset.presetId);
      }
      if (menStage.focusComponentIds.length > 0) {
        setSelectedComponentId(menStage.focusComponentIds[0]);
      }
      return;
    }

    if (testMethod === 'bus' && 'busPreset' in stage) {
      const busStage = stage as BusSopStage;
      setBusPumpOn(busStage.busPreset.pumpOn);
      setBusBallValveOpen(busStage.busPreset.ballValveOpen);
      setBusDrainValveOpen(busStage.busPreset.drainValveOpen);
      setBusVesselCapacityL(busStage.busPreset.vesselCapacityL);
      setBusValveOpeningPercent(REGIME_OPENING_PERCENT[busStage.busPreset.regime]);
      setBusCollectedVolumeL(0);
      setCalcRegime(busStage.busPreset.regime);
      setMasterVolumeInput(busStage.busPreset.vesselCapacityL.toFixed(1));
      setTestedVolumeInput((busStage.busPreset.vesselCapacityL * 1.008).toFixed(2));
    } else {
      setPumpOn(stage.preset.pumpOn);
      setBallValveOpen(stage.preset.ballValveOpen);
      setValveOpeningPercent(REGIME_OPENING_PERCENT[stage.preset.regime]);
      setCalcRegime(stage.preset.regime);
    }
    if (stage.focusComponentIds.length > 0) {
      setSelectedComponentId(stage.focusComponentIds[0]);
    }
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const filename =
      testMethod === 'meter-flow'
        ? 'ilustrasi-hitung-debit-titik-uji-meter-air.svg'
        : testMethod === 'bus'
          ? busSubView === 'meniscus'
            ? 'ilustrasi-cara-pembacaan-meniskus-bus.svg'
            : 'ilustrasi-pengujian-meter-air-bejana-ukur-standar.svg'
          : 'ilustrasi-pengujian-meter-air-master-meter.svg';
    downloadDiagramSvg(svgRef.current, filename);
    setExportStatus('File SVG pelat ilustrasi berhasil diunduh.');
    window.setTimeout(() => setExportStatus(null), 3500);
  };

  const handleDownloadPng = async () => {
    if (!svgRef.current) return;
    const filename =
      testMethod === 'meter-flow'
        ? 'ilustrasi-hitung-debit-titik-uji-meter-air.png'
        : testMethod === 'bus'
          ? busSubView === 'meniscus'
            ? 'ilustrasi-cara-pembacaan-meniskus-bus.png'
            : 'ilustrasi-pengujian-meter-air-bejana-ukur-standar.png'
          : 'ilustrasi-pengujian-meter-air-master-meter.png';
    try {
      await downloadDiagramPng(svgRef.current, filename);
      setExportStatus('File PNG resolusi tinggi berhasil diunduh.');
    } catch {
      setExportStatus('Ekspor PNG gagal. Gunakan tombol Unduh Ilustrasi (SVG).');
    }
    window.setTimeout(() => setExportStatus(null), 3500);
  };

  const handleHeaderNav = (tab: DeckTab | 'diagram') => {
    if (tab === 'diagram') {
      document.getElementById('stage-diagram')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#stage-diagram"
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Modul Metrologi Air
          </a>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Navigasi modul pelatihan"
          >
            <button
              type="button"
              onClick={() => handleHeaderNav('diagram')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Diagram Uji
            </button>
            <button
              type="button"
              onClick={() => handleHeaderNav('components')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Komponen
            </button>
            <button
              type="button"
              onClick={() => handleHeaderNav('sop')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Prosedur SOP
            </button>
            <button
              type="button"
              onClick={() => handleHeaderNav('calculator')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {testMethod === 'meter-flow' ? 'Kalkulator Debit' : 'Kalkulator Galat'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Ilustrasi</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] px-4 py-4 sm:px-6 lg:px-8">
        {/* Editorial Module Heading & Method Switcher */}
        <section className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Pelatihan Teknisi Lapangan</span>
              <span aria-hidden="true">·</span>
              <span>
                {testMethod === 'meter-flow'
                  ? 'Penentuan Q₁, Q₂, Q₃, Q₄ & Stopwatch'
                  : testMethod === 'bus'
                    ? busSubView === 'meniscus'
                      ? 'Cara Pembacaan Meniskus & Pelat Geser'
                      : 'Metode Volumetrik Tertutup'
                    : 'Instalasi Sirkulasi Tertutup'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeComponents.length} Komponen Utama</span>
            </div>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {testMethod === 'meter-flow'
                ? 'Menghitung Debit Titik Uji Menggunakan Meter Air'
                : testMethod === 'bus'
                  ? busSubView === 'meniscus'
                    ? 'Cara Pembacaan Bejana Ukur Standar (BUS) & Meniskus'
                    : 'Instalasi Pengujian Meter Air dengan Bejana Ukur Standar (BUS)'
                  : 'Instalasi Pengujian Meter Air dengan Master Meter'}
            </h1>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3">
            {exportStatus && (
              <div role="status" className="text-xs font-medium text-sky-800">
                {exportStatus}
              </div>
            )}

            <div
              className="flex flex-wrap items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Pilih modul pelatihan meter air"
            >
              <button
                type="button"
                onClick={() => handleChangeMethod('meter-flow')}
                aria-pressed={testMethod === 'meter-flow'}
                className={`min-h-8 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                  testMethod === 'meter-flow'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Debit Titik Uji
              </button>
              <button
                type="button"
                onClick={() => handleChangeMethod('bus')}
                aria-pressed={testMethod === 'bus'}
                className={`min-h-8 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                  testMethod === 'bus'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bejana Ukur Standar (BUS)
              </button>
              <button
                type="button"
                onClick={() => handleChangeMethod('master-meter')}
                aria-pressed={testMethod === 'master-meter'}
                className={`min-h-8 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                  testMethod === 'master-meter'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Master Meter
              </button>
            </div>
          </div>
        </section>

        {/* Two-Zone Educational Workbench */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Zone: Interactive Visual Stage + Simulation Toolbar */}
          <section id="stage-diagram" className="space-y-3 lg:col-span-8">
            {/* Sub-navigation inside BUS module */}
            {testMethod === 'bus' && (
              <div
                className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2"
                role="navigation"
                aria-label="Sub-materi Bejana Ukur Standar (BUS)"
              >
                <span className="text-xs font-semibold text-slate-600">
                  Materi Bejana Ukur Standar (BUS):
                </span>
                <div
                  className="flex flex-wrap items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
                  role="group"
                  aria-label="Pilih topik materi BUS"
                >
                  <button
                    type="button"
                    onClick={() => handleChangeBusSubView('installation')}
                    aria-pressed={busSubView === 'installation'}
                    className={`min-h-8 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                      busSubView === 'installation'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1. Skema Instalasi BUS
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeBusSubView('meniscus')}
                    aria-pressed={busSubView === 'meniscus'}
                    className={`min-h-8 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                      busSubView === 'meniscus'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    2. Cara Pembacaan Meniskus BUS
                  </button>
                </div>
              </div>
            )}

            {/* Stage Toolbar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              {/* Visual Mode Segmented Control */}
              <div
                className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
                role="group"
                aria-label="Mode tampilan ilustrasi"
              >
                <button
                  type="button"
                  onClick={() => setVisualMode('minimalist')}
                  aria-pressed={visualMode === 'minimalist'}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    visualMode === 'minimalist'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ilustrasi Minimalis</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode('reference')}
                  aria-pressed={visualMode === 'reference'}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    visualMode === 'reference'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Referensi Asli</span>
                </button>
              </div>

              {/* Drafting Utilities */}
              <div className="flex flex-wrap items-center gap-2">
                {visualMode === 'minimalist' && (
                  <button
                    type="button"
                    onClick={() => setShowGrid((prev) => !prev)}
                    aria-pressed={showGrid}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                      showGrid
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Grid Teknis</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCallouts((prev) => !prev)}
                  aria-pressed={showCallouts}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 ${
                    showCallouts
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Label 01–{String(activeComponents.length).padStart(2, '0')}</span>
                </button>

                {visualMode === 'minimalist' && (
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ekspor PNG</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cetak Pelat</span>
                </button>
              </div>
            </div>

            {/* Interactive Technical Plate */}
            {testMethod === 'meter-flow' ? (
              <WaterMeterDiagram
                svgRef={svgRef}
                visualMode={visualMode}
                showGrid={showGrid}
                showCallouts={showCallouts}
                selectedId={selectedComponentId}
                highlightedIds={highlightedIds}
                spec={selectedMeterPreset}
                q3M3h={Number.isNaN(parsedQ3) || parsedQ3 <= 0 ? selectedMeterPreset.q3M3h : parsedQ3}
                ratioR={
                  Number.isNaN(parsedRatioR) || parsedRatioR <= 0
                    ? selectedMeterPreset.ratioR
                    : parsedRatioR
                }
                q2q1Ratio={
                  Number.isNaN(parsedQ2Q1) || parsedQ2Q1 <= 1
                    ? selectedMeterPreset.q2q1Ratio
                    : parsedQ2Q1
                }
                meterTotalLiters={meterTotalLiters}
                simulatedFlowLph={simulatedFlowLph}
                stopwatchRunning={stopwatchRunning}
                stopwatchSeconds={stopwatchSeconds}
                stopwatchDeltaLiters={stopwatchDeltaLiters}
                activeTargetPoint={activeTargetPoint}
                onSelectComponent={handleSelectComponent}
              />
            ) : testMethod === 'bus' ? (
              busSubView === 'meniscus' ? (
                <BusMeniscusDiagram
                  svgRef={svgRef}
                  visualMode={visualMode}
                  showGrid={showGrid}
                  showCallouts={showCallouts}
                  selectedId={selectedComponentId}
                  highlightedIds={highlightedIds}
                  nominalVolumeL={meniscusNominalL}
                  meniscusReadingMl={meniscusReadingMl}
                  plateZeroReadingMl={plateZeroReadingMl}
                  eyeOffsetMl={eyeOffsetMl}
                  activePresetId={meniscusPresetId}
                  onSelectComponent={handleSelectComponent}
                  onChangePlateZeroMl={(nextMl) =>
                    setPlateZeroReadingMl(clampPlateZeroMl(nextMl))
                  }
                  onSelectPreset={handleSelectMeniscusPreset}
                />
              ) : (
                <BusDiagram
                  svgRef={svgRef}
                  visualMode={visualMode}
                  showGrid={showGrid}
                  showCallouts={showCallouts}
                  selectedId={selectedComponentId}
                  highlightedIds={highlightedIds}
                  pumpOn={busPumpOn}
                  ballValveOpen={busBallValveOpen}
                  drainValveOpen={busDrainValveOpen}
                  valveOpeningPercent={busValveOpeningPercent}
                  vesselCapacityL={busVesselCapacityL}
                  hydraulic={busHydraulic}
                  onSelectComponent={handleSelectComponent}
                  onTogglePump={() => setBusPumpOn((prev) => !prev)}
                  onToggleBallValve={() => setBusBallValveOpen((prev) => !prev)}
                  onToggleDrainValve={() => setBusDrainValveOpen((prev) => !prev)}
                  onChangeValveOpening={(next) =>
                    setBusValveOpeningPercent(clampValveOpening(next))
                  }
                  onChangeVesselCapacity={handleChangeBusCapacity}
                />
              )
            ) : (
              <InstallationDiagram
                svgRef={svgRef}
                visualMode={visualMode}
                showGrid={showGrid}
                showCallouts={showCallouts}
                selectedId={selectedComponentId}
                highlightedIds={highlightedIds}
                pumpOn={pumpOn}
                ballValveOpen={ballValveOpen}
                valveOpeningPercent={valveOpeningPercent}
                hydraulic={masterHydraulic}
                onSelectComponent={handleSelectComponent}
                onTogglePump={() => setPumpOn((prev) => !prev)}
                onToggleBallValve={() => setBallValveOpen((prev) => !prev)}
                onChangeValveOpening={(next) =>
                  setValveOpeningPercent(clampValveOpening(next))
                }
              />
            )}

            {/* Simulation Toolbar */}
            <div className="no-print">
              {testMethod === 'meter-flow' ? (
                <MeterFlowToolbar
                  calculatedPoints={calculatedMeterPoints}
                  activeTargetPoint={activeTargetPoint}
                  simulatedFlowLph={simulatedFlowLph}
                  stopwatchRunning={stopwatchRunning}
                  stopwatchSeconds={stopwatchSeconds}
                  stopwatchDeltaLiters={stopwatchDeltaLiters}
                  onSelectTargetPoint={handleSelectMeterTargetPoint}
                  onChangeSimulatedFlowLph={(lph) => setSimulatedFlowLph(Math.max(0, lph))}
                  onToggleStopwatch={() => setStopwatchRunning((prev) => !prev)}
                  onResetStopwatch={() => {
                    setStopwatchRunning(false);
                    setStopwatchSeconds(0);
                    setStopwatchDeltaLiters(0);
                    setMeterTotalLiters(37722.6);
                  }}
                  onSendStopwatchToCalculator={handleSendStopwatchToCalculator}
                />
              ) : testMethod === 'bus' ? (
                busSubView === 'meniscus' ? (
                  <BusMeniscusToolbar
                    nominalVolumeL={meniscusNominalL}
                    meniscusReadingMl={meniscusReadingMl}
                    plateZeroReadingMl={plateZeroReadingMl}
                    eyeOffsetMl={eyeOffsetMl}
                    activePresetId={meniscusPresetId}
                    onChangeNominalVolumeL={setMeniscusNominalL}
                    onChangeMeniscusReadingMl={(nextMl) =>
                      setMeniscusReadingMl(clampMeniscusReadingMl(nextMl))
                    }
                    onChangePlateZeroReadingMl={(nextMl) =>
                      setPlateZeroReadingMl(clampPlateZeroMl(nextMl))
                    }
                    onChangeEyeOffsetMl={setEyeOffsetMl}
                    onSelectPreset={handleSelectMeniscusPreset}
                    onAlignPlateToMeniscus={() =>
                      setPlateZeroReadingMl(meniscusReadingMl)
                    }
                    onSendVolumeToCalculator={handleSendMeniscusVolumeToCalculator}
                  />
                ) : (
                  <BusSimulationToolbar
                    pumpOn={busPumpOn}
                    ballValveOpen={busBallValveOpen}
                    drainValveOpen={busDrainValveOpen}
                    valveOpeningPercent={busValveOpeningPercent}
                    vesselCapacityL={busVesselCapacityL}
                    hydraulic={busHydraulic}
                    onTogglePump={() => setBusPumpOn((prev) => !prev)}
                    onToggleBallValve={() => setBusBallValveOpen((prev) => !prev)}
                    onToggleDrainValve={() => setBusDrainValveOpen((prev) => !prev)}
                    onChangeValveOpening={(next) =>
                      setBusValveOpeningPercent(clampValveOpening(next))
                    }
                    onChangeVesselCapacity={handleChangeBusCapacity}
                    onFillToTarget={() => {
                      setBusDrainValveOpen(false);
                      setBusCollectedVolumeL(busVesselCapacityL);
                      setMasterVolumeInput(busVesselCapacityL.toFixed(1));
                    }}
                    onResetVessel={() => {
                      setBusDrainValveOpen(false);
                      setBusCollectedVolumeL(0);
                    }}
                  />
                )
              ) : (
                <SimulationToolbar
                  pumpOn={pumpOn}
                  ballValveOpen={ballValveOpen}
                  valveOpeningPercent={valveOpeningPercent}
                  hydraulic={masterHydraulic}
                  onTogglePump={() => setPumpOn((prev) => !prev)}
                  onToggleBallValve={() => setBallValveOpen((prev) => !prev)}
                  onChangeValveOpening={(next) =>
                    setValveOpeningPercent(clampValveOpening(next))
                  }
                />
              )}
            </div>
          </section>

          {/* Right Zone: Instructional Component / SOP / Calculator Deck */}
          <div className="no-print lg:col-span-4">
            <InstructionDeck
              components={activeComponents}
              sopStages={activeSopStages}
              activeTab={activeTab}
              selectedComponentId={selectedComponentId}
              activeStageId={activeStageId}
              testedVolumeInput={testedVolumeInput}
              masterVolumeInput={masterVolumeInput}
              calcRegime={calcRegime}
              calculatorTabLabel={
                testMethod === 'meter-flow' ? 'Hitung Debit' : 'Hitung Error'
              }
              customCalculatorContent={
                testMethod === 'meter-flow' ? (
                  <MeterFlowCalculatorPanel
                    selectedPresetId={meterPresetId}
                    q3Input={meterQ3Input}
                    ratioRInput={meterRatioRInput}
                    q2q1Input={meterQ2Q1Input}
                    calculatedPoints={calculatedMeterPoints}
                    activeTargetPoint={activeTargetPoint}
                    deltaVolumeInput={meterDeltaVolumeInput}
                    elapsedSecondsInput={meterElapsedSecondsInput}
                    stopwatchSeconds={stopwatchSeconds}
                    stopwatchDeltaLiters={stopwatchDeltaLiters}
                    onSelectPreset={handleSelectMeterPreset}
                    onChangeQ3Input={setMeterQ3Input}
                    onChangeRatioRInput={setMeterRatioRInput}
                    onChangeQ2Q1Input={setMeterQ2Q1Input}
                    onSelectTargetPoint={handleSelectMeterTargetPoint}
                    onChangeDeltaVolumeInput={setMeterDeltaVolumeInput}
                    onChangeElapsedSecondsInput={setMeterElapsedSecondsInput}
                    onUseStopwatchReading={handleSendStopwatchToCalculator}
                  />
                ) : undefined
              }
              referenceVolumeLabel={
                testMethod === 'bus'
                  ? 'Volume Bejana Ukur Standar / V_BUS (Liter)'
                  : 'Volume Master Meter Referensi (Liter)'
              }
              formulaExpression={
                testMethod === 'bus'
                  ? 'E = ((V_uji − V_BUS) / V_BUS) × 100%'
                  : 'E = ((V_uji − V_master) / V_master) × 100%'
              }
              quickReferenceVolumeL={
                testMethod === 'bus'
                  ? busSubView === 'meniscus'
                    ? meniscusVolumeCalc.actualVolumeL
                    : busCollectedVolumeL > 0
                      ? busCollectedVolumeL
                      : null
                  : null
              }
              onUseQuickReferenceVolume={
                testMethod === 'bus'
                  ? (vol) =>
                      setMasterVolumeInput(
                        busSubView === 'meniscus'
                          ? Number(vol.toFixed(4)).toString()
                          : vol.toFixed(1)
                      )
                  : undefined
              }
              onChangeTab={setActiveTab}
              onSelectComponent={handleSelectComponent}
              onApplySopStage={handleApplySopStage}
              onChangeTestedVolume={setTestedVolumeInput}
              onChangeMasterVolume={setMasterVolumeInput}
              onChangeCalcRegime={setCalcRegime}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
