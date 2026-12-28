import type { InstallationComponent, SopStage } from './installationData';
import type { MeterTestPointId } from '../utils/meterFlowMetrology';

export interface MeterFlowSopStage extends SopStage {
  meterPreset: {
    targetPointId: MeterTestPointId;
    sampleDeltaVolumeL: number;
    sampleElapsedSeconds: number;
    focusCallout: string;
  };
}

export const METER_COMPONENTS: InstallationComponent[] = [
  {
    id: 'meter-odometer',
    code: '01',
    name: 'Register Angka Total (m³ & ×0,01)',
    shortLabel: 'Register m³',
    category: 'Alat Ukur',
    anchor: { x: 604, y: 300 },
    labelPos: { x: 604, y: 122 },
    functionSummary:
      'Enam roda angka odometer yang menampilkan volume kumulatif dalam m³: 4 digit hitam (satuan m³) dan 2 digit merah (kelipatan 0,1 m³ dan 0,01 m³).',
    fieldRole:
      'Digunakan untuk mencatat pembacaan volume awal (V₀) dan volume akhir (V₁) pada pengujian bervolume besar (≥ 50–100 L) serta verifikasi pembacaan total.',
    inspectionPoints: [
      'Baca 4 digit hitam sebagai bilangan bulat m³ dan 2 digit merah setelah tanda koma sebagai desimal.',
      'Pastikan angka pada roda tidak tersangkut di tengah transisi saat mencatat posisi V₀.',
      'Angka merah paling kanan (×0,01) setara dengan 10 Liter per satu perubahan angka.',
    ],
  },
  {
    id: 'meter-specs',
    code: '02',
    name: 'Pelat Spesifikasi Metrologi (Q₃, R, Q₂/Q₁)',
    shortLabel: 'Spesifikasi Q₃ & R',
    category: 'Alat Ukur',
    anchor: { x: 424, y: 472 },
    labelPos: { x: 184, y: 236 },
    functionSummary:
      'Data parameter metrologi meter air (Q₃ 1,6 m³/h, R 50 – H, Q₂/Q₁ = 1,6, ΔP ≤ 0,25 bar) yang menjadi dasar perhitungan 4 debit titik uji SNI/OIML.',
    fieldRole:
      'Teknisi membaca Q₃ dan rasio R terlebih dahulu untuk menghitung nilai debit titik uji Q₁ = Q₃/R, Q₂ = Q₁×1,6, dan Q₄ = 1,25×Q₃ sebelum menyetel kran.',
    inspectionPoints: [
      'Catat nilai Q₃ (m³/jam) serta rasio R (misal R 50 berarti Q₃/Q₁ = 50).',
      'Huruf H menandakan meter wajib dipasang pada posisi pipa mendatar (Horizontal).',
      'Periksa batas ΔP ≤ 0,25 bar sebagai batas kehilangan tekanan pada debit nominal.',
    ],
  },
  {
    id: 'meter-star',
    code: '03',
    name: 'Indikator Bintang Aliran (Flow Detector)',
    shortLabel: 'Bintang Aliran',
    category: 'Alat Ukur',
    anchor: { x: 600, y: 406 },
    labelPos: { x: 204, y: 632 },
    functionSummary:
      'Roda bintang berputar di tengah pelat dial yang langsung merespons aliran air sekecil apa pun yang menggerakkan turbin meter.',
    fieldRole:
      'Memastikan air sudah mengalir stabil sebelum stopwatch ditekan dan memastikan aliran berhenti total (0 L/jam) saat kran ditutup.',
    inspectionPoints: [
      'Amati putaran bintang saat kran utama ditutup penuh untuk memastikan tidak ada kebocoran jalur.',
      'Pada pengujian Q₁, putaran bintang tampak lambat namun harus berjalan kontinu tanpa tersendat.',
    ],
  },
  {
    id: 'meter-dial-001',
    code: '04',
    name: 'Jarum Penunjuk Skala ×0,001 m³ (1 L/strip)',
    shortLabel: 'Jarum ×0,001',
    category: 'Alat Ukur',
    anchor: { x: 719, y: 424 },
    labelPos: { x: 1002, y: 236 },
    functionSummary:
      'Sub-dial kanan dengan faktor pengali ×0,001 m³: setiap 1 garis skala bernilai 1 Liter dan 1 putaran penuh jarum merah bernilai 10 Liter.',
    fieldRole:
      'Acuan utama untuk menghitung debit titik uji Q₃ dan Q₄ dengan stopwatch: hitung waktu tempuh untuk 1 atau 2 putaran penuh (10–20 Liter).',
    inspectionPoints: [
      'Gunakan angka 0 pada sub-dial sebagai titik acuan start dan stop stopwatch yang seragam.',
      'Untuk Q₃ = 1.600 L/jam, 1 putaran penuh (10 L) harus ditempuh dalam 22,5 detik.',
    ],
  },
  {
    id: 'meter-dial-0001',
    code: '05',
    name: 'Jarum Penunjuk Skala ×0,0001 m³ (0,1 L/strip)',
    shortLabel: 'Jarum ×0,0001',
    category: 'Alat Ukur',
    anchor: { x: 643, y: 509 },
    labelPos: { x: 1002, y: 632 },
    functionSummary:
      'Sub-dial bawah beresolusi tinggi dengan pengali ×0,0001 m³: 1 garis skala = 0,1 Liter dan 1 putaran penuh jarum merah = 1 Liter.',
    fieldRole:
      'Sangat penting untuk menyetel dan mengukur debit titik uji rendah Q₁ dan Q₂ agar waktu pengukuran tetap praktis namun akurat.',
    inspectionPoints: [
      'Tekan start stopwatch tepat saat jarum merah melewati garis 0 ke arah kanan.',
      'Untuk Q₁ = 32 L/jam, 1 putaran penuh (1 L) ditempuh dalam 112,5 detik (atau 0,5 L dalam 56,25 detik).',
    ],
  },
  {
    id: 'meter-sni',
    code: '06',
    name: 'Penanda Standar SNI 2547:2008',
    shortLabel: 'Standar SNI',
    category: 'Alat Ukur',
    anchor: { x: 486, y: 556 },
    labelPos: { x: 404, y: 744 },
    functionSummary:
      'Logo sertifikasi standar nasional meter air minum SNI 2547:2008 beserta kode lembaga sertifikasi produk (LSPr-013-IDN).',
    fieldRole:
      'Menentukan acuan Batas Kesalahan yang Diizinkan (BKD): ±5% pada rentang Q₁ ≤ Q < Q₂ dan ±2% pada rentang Q₂ ≤ Q ≤ Q₄.',
    inspectionPoints: [
      'Verifikasi kesesuaian kelas akurasi dan batas suhu air kerja (biasanya T30 / air dingin).',
      'Gunakan batas BKD ±5% untuk Q₁ serta ±2% untuk Q₂ dan Q₃ saat mengevaluasi hasil uji.',
    ],
  },
  {
    id: 'meter-housing',
    code: '07',
    name: 'Rumah Meter & Bezel Pengaman',
    shortLabel: 'Bezel & Casing',
    category: 'Perpipaan & Sumber',
    anchor: { x: 742, y: 192 },
    labelPos: { x: 878, y: 122 },
    functionSummary:
      'Bodi luar meter berwarna biru dan ring bezel kuningan pelindung kaca register agar kedap air serta tahan tekanan jaringan.',
    fieldRole:
      'Melindungi mekanisme register kering/basah serta dilengkapi telinga pengunci segel metrologi setelah meter dinyatakan lulus tera.',
    inspectionPoints: [
      'Periksa kaca penutup dial bersih tanpa embun berlebih yang mengganggu pembacaan jarum.',
      'Pastikan ring segel utuh dan tidak ada rembesan air di sekeliling bezel.',
    ],
  },
  {
    id: 'meter-pipe',
    code: '08',
    name: 'Pipa Aliran Uji Horizontal',
    shortLabel: 'Pipa Uji Horizontal',
    category: 'Perpipaan & Sumber',
    anchor: { x: 186, y: 410 },
    labelPos: { x: 184, y: 492 },
    functionSummary:
      'Saluran pipa lurus di hulu dan hilir meter yang menjaga profil aliran seragam (tidak berolak) masuk ke ruang turbin meter.',
    fieldRole:
      'Wajib terpasang mendatar sesuai tanda H pada dial serta terisi penuh air bebas kantong udara sebelum perhitungan debit dimulai.',
    inspectionPoints: [
      'Pastikan arah panah bodi meter searah aliran pompa (dari kiri ke kanan).',
      'Lakukan pembilasan (flushing) pipa sampai gelembung udara keluar seluruhnya.',
    ],
  },
];

export const METER_FLOW_SOP_STAGES: MeterFlowSopStage[] = [
  {
    id: 'meter-stage-spec',
    stepNumber: 'Tahap 1',
    title: 'Identifikasi Pelat Nama & Hitung Q₁, Q₂, Q₃, Q₄',
    durationHint: '1–2 menit',
    summary:
      'Baca nilai Q₃, rasio R, dan Q₂/Q₁ pada pelat dial meter air untuk memperoleh 4 target debit titik uji standar sebelum mengalirkan air.',
    focusComponentIds: ['meter-specs', 'meter-sni'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    meterPreset: {
      targetPointId: 'Q3',
      sampleDeltaVolumeL: 10,
      sampleElapsedSeconds: 22.5,
      focusCallout: 'meter-specs',
    },
    actions: [
      'Catat nilai Q₃ (misal 1,6 m³/jam = 1.600 L/jam), rasio R (misal 50), dan rasio Q₂/Q₁ (1,6) dari pelat dial Meter Air (02).',
      'Hitung target debit: Q₁ = Q₃ / R = 32 L/jam, Q₂ = Q₁ × 1,6 = 51,2 L/jam, Q₃ = 1.600 L/jam, dan Q₄ = 1,25 × Q₃ = 2.000 L/jam.',
      'Tentukan volume pengamatan jarum agar waktu stopwatch cukup lama dan presisi (1 L untuk Q₁/Q₂; 10 L untuk Q₃).',
    ],
    safetyNote:
      'Kesalahan membaca angka R (misal R50 vs R80) akan membuat perhitungan titik uji Q₁ dan Q₂ meleset jauh dari standar SNI 2547:2008.',
  },
  {
    id: 'meter-stage-q1',
    stepNumber: 'Tahap 2',
    title: 'Hitung Debit Titik Uji Q₁ via Jarum ×0,0001',
    durationHint: '2–3 menit',
    summary:
      'Gunakan sub-dial ×0,0001 (1 putaran = 1 Liter) dan stopwatch untuk memverifikasi debit aktual Q = (ΔV / t) × 3.600 mendekati Q₁.',
    focusComponentIds: ['meter-dial-0001', 'meter-star'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q1',
    },
    meterPreset: {
      targetPointId: 'Q1',
      sampleDeltaVolumeL: 1,
      sampleElapsedSeconds: 112.5,
      focusCallout: 'meter-dial-0001',
    },
    actions: [
      'Putar kran pengatur perlahan hingga bintang aliran (03) berputar stabil dan jarum ×0,0001 (05) bergerak konstan.',
      'Tekan START stopwatch saat jarum ×0,0001 tepat melewati angka 0, lalu tekan STOP setelah 1 putaran penuh (ΔV = 1,0 L).',
      'Hitung debit terukur Q = (1,0 / t) × 3.600 L/jam (target t ≈ 112,5 detik untuk Q₁ = 32 L/jam) dan pastikan selisihnya ≤ ±5%.',
    ],
    safetyNote:
      'Pastikan kran pengatur tidak tersentuh atau bergetar selama stopwatch berjalan pada aliran kecil Q₁.',
  },
  {
    id: 'meter-stage-q2',
    stepNumber: 'Tahap 3',
    title: 'Hitung Debit Titik Uji Q₂ via Jarum ×0,0001',
    durationHint: '2 menit',
    summary:
      'Naikkan bukaan kran hingga titik transisi Q₂ dan ukur waktu tempuh 1–2 putaran jarum ×0,0001 menggunakan stopwatch.',
    focusComponentIds: ['meter-dial-0001', 'meter-specs'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q2',
    },
    meterPreset: {
      targetPointId: 'Q2',
      sampleDeltaVolumeL: 1,
      sampleElapsedSeconds: 70.3,
      focusCallout: 'meter-dial-0001',
    },
    actions: [
      'Buka kran pengatur sedikit lebih lebar dari posisi Q₁ untuk mencapai debit transisi Q₂ (51,2 L/jam pada meter R50).',
      'Ukur waktu t dengan stopwatch untuk ΔV = 1,0 Liter (1 putaran jarum ×0,0001, target ≈ 70,3 detik).',
      'Verifikasi hasil perhitungan Q_aktual berada dalam rentang ±5% dari nilai Q₂ sebelum mencatat pembacaan awal uji akurasi.',
    ],
    safetyNote:
      'Baca posisi jarum sub-dial secara tegak lurus dari depan kaca untuk menghindari kesalahan paralaks.',
  },
  {
    id: 'meter-stage-q3',
    stepNumber: 'Tahap 4',
    title: 'Hitung Debit Titik Uji Q₃ via Jarum ×0,001',
    durationHint: '1 menit',
    summary:
      'Pada aliran nominal Q₃ yang cepat, amati jarum ×0,001 (1 putaran = 10 Liter) agar durasi stopwatch cukup panjang dan akurat.',
    focusComponentIds: ['meter-dial-001', 'meter-odometer'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    meterPreset: {
      targetPointId: 'Q3',
      sampleDeltaVolumeL: 10,
      sampleElapsedSeconds: 22.5,
      focusCallout: 'meter-dial-001',
    },
    actions: [
      'Buka kran pengatur menuju posisi Q₃ nominal (1.600 L/jam) dan tunggu beberapa detik hingga aliran stabil.',
      'Amati jarum ×0,001 (04): tekan START di angka 0 lalu STOP tepat setelah 1 putaran penuh (ΔV = 10 L; target t = 22,5 detik).',
      'Pastikan debit aktual Q = (ΔV / t) × 3.600 sesuai target Q₃ sebelum melanjutkan penakaran volume ke BUS atau Master Meter.',
    ],
    safetyNote:
      'Jangan menggunakan jarum ×0,0001 pada debit Q₃ karena jarum berputar terlalu cepat (< 2,3 detik/putaran) sehingga rawan kesalahan reaksi tangan.',
  },
];
