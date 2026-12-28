import type { BusCapacityL } from './busInstallationData';
import type { InstallationComponent, SopStage } from './installationData';

export type BusMeniscusPresetId = 'plus-16' | 'minus-33-5';

export interface BusMeniscusPreset {
  id: BusMeniscusPresetId;
  label: string;
  readingMl: number;
  nominalVolumeL: BusCapacityL;
  imageFilename: string;
  summary: string;
}

export const BUS_MENISCUS_PRESETS: BusMeniscusPreset[] = [
  {
    id: 'plus-16',
    label: 'Contoh +16 mL',
    readingMl: 16,
    nominalVolumeL: 10,
    imageFilename: 'pembacaan_meniskus__16_ml_b5aba754.png',
    summary:
      'Garis 0 pelat geser berhenti di +16 mL (3 strip + 1 mL di atas titik 0) -> V_BUS = 10,016 L.',
  },
  {
    id: 'minus-33-5',
    label: 'Contoh −33,5 mL',
    readingMl: -33.5,
    nominalVolumeL: 10,
    imageFilename: 'pembacaan_meniskus_-33_5_ml_ba22a68e.png',
    summary:
      'Garis 0 pelat geser berhenti di −33,5 mL (antara −30 dan −35 mL di bawah 0) -> V_BUS = 9,9665 L.',
  },
];

export interface BusMeniscusSopStage extends SopStage {
  meniscusPreset: {
    readingMl: number;
    plateZeroMl: number;
    eyeOffsetMl: number;
    nominalVolumeL: BusCapacityL;
    presetId?: BusMeniscusPresetId;
  };
}

export const BUS_MENISCUS_COMPONENTS: InstallationComponent[] = [
  {
    id: 'meniscus-main-scale',
    code: '01',
    name: 'Skala Utama Leher BUS (±150 mL)',
    shortLabel: 'Skala Utama',
    category: 'Alat Ukur',
    anchor: { x: 266, y: 170 },
    labelPos: { x: 112, y: 150 },
    functionSummary:
      'Skala utama bergraduasi mililiter (mL) di sisi kiri kaca penglihatan leher BUS untuk menyatakan selisih volume terhadap kapasitas nominal.',
    fieldRole:
      'Rentang baca dari −150 mL (bawah) hingga +150 mL (atas). Jarak antar garis angka besar adalah 50 mL, garis sedang 25 mL, dan tiap garis terkecil bernilai 5 mL.',
    inspectionPoints: [
      'Pastikan angka 150, 100, 50, dan 0 pada skala kiri terbaca jelas tanpa goresan atau kerak air.',
      'Hitung setiap satu strip kecil di sebelah kanan angka sebagai ketelitian 5 mL.',
      'Baca tanda positif (+) bila garis indeks berada di atas 0, dan negatif (−) bila di bawah 0.',
    ],
  },
  {
    id: 'meniscus-nominal-zero',
    code: '02',
    name: 'Garis Titik Nol (Isi Nominal 10 L)',
    shortLabel: 'Titik Nol (0)',
    category: 'Alat Ukur',
    anchor: { x: 266, y: 400 },
    labelPos: { x: 112, y: 400 },
    functionSummary:
      'Garis datum tengah bertanda 0 yang merepresentasikan volume nominal tepat sebesar kapasitas tertera pada pelat bejana (misal 10 L = 10.000 mL).',
    fieldRole:
      'Menjadi titik acuan nol untuk menambah atau mengurangi hasil pembacaan mililiter (V_BUS = V_nominal ± pembacaan skala).',
    inspectionPoints: [
      'Titik 0 tidak selalu tepat sejajar dasar meniskus—garis 0 yang dibaca adalah posisi garis 0 pelat geser saat tepi atas pelat menyentuh dasar meniskus.',
      'Periksa hasil sertifikat kalibrasi BUS jika terdapat koreksi kalibrasi tambahan.',
    ],
  },
  {
    id: 'meniscus-curve',
    code: '03',
    name: 'Dasar Meniskus Cekung (Titik Baca Sah)',
    shortLabel: 'Meniskus Bawah',
    category: 'Alat Ukur',
    anchor: { x: 325, y: 318 },
    labelPos: { x: 525, y: 205 },
    functionSummary:
      'Lengkungan cekung permukaan air di dalam kaca ukur akibat gaya adhesi antara molekul air dan dinding kaca lebih besar daripada gaya kohesi air.',
    fieldRole:
      'Titik pembacaan yang sah secara metrologi adalah titik terendah (dasar lengkungan) di tengah kolom air, bukan tepi atas cairan yang memanjat dinding kaca.',
    inspectionPoints: [
      'Arahkan pandangan mata tegak lurus sejajar dasar lengkungan meniskus (bebas paralaks).',
      'Tunggu aliran air stabil dan gelembung udara di leher kaca hilang sebelum menetapkan posisi meniskus.',
      'Jangan membaca dari tepi atas lengkungan karena akan menghasilkan galat volume positif semu.',
    ],
  },
  {
    id: 'meniscus-sliding-plate',
    code: '04',
    name: 'Pelat Geser & Garis Indeks 0 (10–0–10)',
    shortLabel: 'Pelat Geser',
    category: 'Alat Ukur',
    anchor: { x: 325, y: 416 },
    labelPos: { x: 525, y: 356 },
    functionSummary:
      'Pelat logam bergerak dengan tepi atas lurus untuk menyinggung dasar meniskus dan skala bidik 10–0–10 untuk menyelaraskan posisi mata serta membaca skala utama.',
    fieldRole:
      'Tepi atas pelat ditempatkan tepat menyentuh dasar meniskus bawah; selanjutnya garis indeks 0 pada pelat menjadi penunjuk bacaan pada Skala Utama di sisi kiri.',
    inspectionPoints: [
      'Geser pelat naik-turun perlahan hingga tepi atas pelat bersinggungan tepat dengan titik terbawah lengkungan meniskus.',
      'Periksa garis 0 pada pelat geser terhadap skala utama kiri: misal +16 mL atau −33,5 mL.',
      'Gunakan garis bantu 10–0–10 untuk memastikan sudut pandang pengamat tidak miring ke atas atau ke bawah.',
    ],
  },
  {
    id: 'meniscus-lock-knob',
    code: '05',
    name: 'Sekrup Penahan / Pengunci Pelat Geser',
    shortLabel: 'Sekrup Pengunci',
    category: 'Katup & Sambungan',
    anchor: { x: 325, y: 500 },
    labelPos: { x: 525, y: 492 },
    functionSummary:
      'Tombol sekrup pengencang mekanis di bagian bawah pelat geser untuk mengunci posisi pelat agar tidak bergeser saat teknisi mencatat hasil bacaan.',
    fieldRole:
      'Menjaga pelat geser tetap stabil pada posisi meniskus selama pengamat menuliskan nilai mililiter ke lembar kerja kalibrasi.',
    inspectionPoints: [
      'Kendurkan sekrup secukupnya sebelum menggeser pelat, jangan memaksa geser saat terkunci.',
      'Kencangkan kembali secara halus setelah tepi atas pelat menyinggung dasar meniskus.',
    ],
  },
  {
    id: 'meniscus-nameplate',
    code: '06',
    name: 'Pelat Identitas Bejana (ISI NOMINAL 10 L · MERK MDH)',
    shortLabel: 'Pelat Identitas',
    category: 'Alat Ukur',
    anchor: { x: 410, y: 396 },
    labelPos: { x: 525, y: 604 },
    functionSummary:
      'Ukiran permanen pada pelat kanan kaca penglihatan yang memuat Isi Nominal (10 L), Merk (MDH), dan Nomor Seri bejana (NO. SERIE 01/06).',
    fieldRole:
      'Menjadi acuan nilai kapasitas dasar (V_nominal) saat mengonversi pembacaan skala mL menjadi volume aktual V_BUS dalam liter.',
    inspectionPoints: [
      'Pastikan nomor seri pada pelat bejana cocok dengan sertifikat kalibrasi/tera ulang BUS yang berlaku.',
      'Gunakan kapasitas nominal yang tertera (contoh 10 L = 10.000 mL) dalam rumus V_BUS = V_nominal + pembacaan mL.',
    ],
  },
];

export const BUS_MENISCUS_SOP_STAGES: BusMeniscusSopStage[] = [
  {
    id: 'meniscus-stage-1',
    stepNumber: 'Tahap 1',
    title: 'Posisikan Mata Sejajar Dasar Meniskus (Anti-Paralaks)',
    durationHint: 'Persiapan Baca',
    summary:
      'Tempatkan tinggi mata pengamat sejajar lurus dengan dasar lengkungan meniskus cekung air agar bebas dari kesalahan sudut pandang (paralaks).',
    actions: [
      'Tunggu permukaan air di leher kaca BUS benar-benar tenang dan bebas buih.',
      'Arahkan pandangan horizontal tepat lurus ke titik terendah lengkungan meniskus (meniskus bawah).',
      'Hindari melihat dari posisi terlalu tinggi (hasil terbaca lebih kecil) atau terlalu rendah (hasil terbaca lebih besar).',
    ],
    safetyNote:
      'Pastikan bejana berdiri datar (periksa waterpass) sebelum membaca meniskus karena kemiringan bejana langsung menggeser garis baca.',
    focusComponentIds: ['meniscus-curve', 'meniscus-main-scale'],
    preset: { pumpOn: false, ballValveOpen: false, regime: 'Q3' },
    meniscusPreset: {
      readingMl: 0,
      plateZeroMl: 0,
      eyeOffsetMl: 0,
      nominalVolumeL: 10,
    },
  },
  {
    id: 'meniscus-stage-2',
    stepNumber: 'Tahap 2',
    title: 'Sejajarkan Tepi Atas Pelat Geser & Kunci Sekrup',
    durationHint: 'Penyelarasan',
    summary:
      'Geser pelat logam hingga tepi atas pelat menyentuh tepat dasar lengkungan meniskus bawah, lalu kunci sekrup penahan.',
    actions: [
      'Kendurkan sekrup pengunci (05) dan geser pelat logam (04) sepanjang rel kaca penglihatan.',
      'Hentikan pelat tepat saat tepi horizontal atas pelat menyinggung dasar meniskus cekung (03).',
      'Kencangkan sekrup pengunci agar pelat tidak turun akibat getaran saat pembacaan dicatat.',
    ],
    safetyNote:
      'Jangan membenturkan tepi logam pelat dengan keras terhadap kaca leher BUS untuk mencegah retak atau goresan.',
    focusComponentIds: ['meniscus-sliding-plate', 'meniscus-lock-knob', 'meniscus-curve'],
    preset: { pumpOn: false, ballValveOpen: false, regime: 'Q3' },
    meniscusPreset: {
      readingMl: 16,
      plateZeroMl: -10,
      eyeOffsetMl: 0,
      nominalVolumeL: 10,
    },
  },
  {
    id: 'meniscus-stage-3',
    stepNumber: 'Tahap 3',
    title: 'Contoh Bacaan Positif: +16 mL (V_BUS = 10,016 L)',
    durationHint: 'Di Atas Titik 0',
    summary:
      'Simulasi langsung dari lampiran +16 mL: garis indeks 0 pelat geser berhenti 3 strip (15 mL) + 1 mL di atas garis 0 skala utama.',
    actions: [
      'Perhatikan tepi atas pelat geser yang menyentuh dasar lengkungan meniskus biru.',
      'Tarik garis horizontal dari tanda 0 pada pelat geser ke Skala Utama kiri: terbaca +16 mL di atas garis 0.',
      'Hitung volume aktual: V_BUS = 10.000 mL + 16 mL = 10.016 mL = 10,016 L.',
    ],
    safetyNote:
      'Pembacaan bertanda positif (+) wajib dijumlahkan terhadap isi nominal, jangan dikurangkan.',
    focusComponentIds: ['meniscus-main-scale', 'meniscus-nominal-zero', 'meniscus-sliding-plate'],
    preset: { pumpOn: false, ballValveOpen: false, regime: 'Q3' },
    meniscusPreset: {
      readingMl: 16,
      plateZeroMl: 16,
      eyeOffsetMl: 0,
      nominalVolumeL: 10,
      presetId: 'plus-16',
    },
  },
  {
    id: 'meniscus-stage-4',
    stepNumber: 'Tahap 4',
    title: 'Contoh Bacaan Negatif: −33,5 mL (V_BUS = 9,9665 L)',
    durationHint: 'Di Bawah Titik 0',
    summary:
      'Simulasi langsung dari lampiran −33,5 mL: garis indeks 0 pelat geser berhenti di bawah garis 0, tepat antara strip −30 mL dan −35 mL.',
    actions: [
      'Amati garis 0 pelat geser berada di bawah titik 0 skala utama (zona negatif).',
      'Hitung strip dari 0 ke bawah: −25 mL (garis sedang), lanjut −30 mL (1 strip), dan garis 0 pelat berhenti di −33,5 mL.',
      'Hitung volume aktual: V_BUS = 10.000 mL − 33,5 mL = 9.966,5 mL = 9,9665 L.',
    ],
    safetyNote:
      'Pastikan tanda minus (−) dicatat pada lembar kerja agar perhitungan galat meter uji tidak berbalik tanda.',
    focusComponentIds: ['meniscus-nominal-zero', 'meniscus-sliding-plate', 'meniscus-nameplate'],
    preset: { pumpOn: false, ballValveOpen: false, regime: 'Q3' },
    meniscusPreset: {
      readingMl: -33.5,
      plateZeroMl: -33.5,
      eyeOffsetMl: 0,
      nominalVolumeL: 10,
      presetId: 'minus-33-5',
    },
  },
];
