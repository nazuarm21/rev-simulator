import type { FlowRegime, InstallationComponent, SopStage } from './installationData';

export type BusCapacityL = 5 | 10 | 50 | 200;

export const BUS_VESSEL_CAPACITIES: BusCapacityL[] = [5, 10, 50, 200];

export interface BusSopStage extends SopStage {
  busPreset: {
    pumpOn: boolean;
    ballValveOpen: boolean;
    drainValveOpen: boolean;
    vesselCapacityL: BusCapacityL;
    regime: FlowRegime;
  };
}

export const BUS_COMPONENTS: InstallationComponent[] = [
  {
    id: 'bus-power',
    code: '01',
    name: 'Panel Sakelar & MCB Listrik',
    shortLabel: 'Panel MCB',
    category: 'Kelistrikan & Penggerak',
    anchor: { x: 130, y: 155 },
    labelPos: { x: 112, y: 102 },
    functionSummary:
      'Sakelar isolasi utama dan kotak kontrol lampu indikator (merah, kuning, hijau) untuk mengaktifkan serta memutus catu daya pompa air secara aman.',
    fieldRole:
      'Terpasang di dinding kiri di atas pompa agar operator dapat memantau suplai daya 3 fase dan menekan tombol henti darurat bila terjadi luapan pada bejana.',
    inspectionPoints: [
      'Pastikan indikator tegangan menyala normal dan penutup kotak MCB tertutup rapat dari cipratan air.',
      'Matikan sakelar utama sebelum melakukan pembongkaran sambungan Meter Air Uji.',
      'Pastikan kabel pelindung menuju motor pompa terpasang kuat dan terarde dengan baik.',
    ],
  },
  {
    id: 'bus-pump',
    code: '02',
    name: 'Pompa Air & Dudukan Beton',
    shortLabel: 'Pompa Air',
    category: 'Kelistrikan & Penggerak',
    anchor: { x: 124, y: 344 },
    labelPos: { x: 124, y: 310 },
    functionSummary:
      'Menghisap air dari Ground Tank melalui pipa penghubung bawah lalu mengalirkannya menuju Tangki Tekan untuk suplai pengujian.',
    fieldRole:
      'Ditempatkan di atas blok beton peredam getar sehingga getaran mekanis motor tidak menjalar ke jalur Meter Air Uji maupun skala Bejana Ukur Standar.',
    inspectionPoints: [
      'Pastikan ruang hisap pompa sudah terisi air (priming) sebelum sakelar dinyalakan.',
      'Periksa kekencangan baut kaki pompa pada blok beton dan kebocoran pada seal poros.',
      'Amati kestabilan suara motor tanpa kavitasi atau gelembung udara masuk.',
    ],
  },
  {
    id: 'bus-pressure-tank',
    code: '03',
    name: 'Tangki Tekan (Pressure Tank)',
    shortLabel: 'Tangki Tekan',
    category: 'Perpipaan & Sumber',
    anchor: { x: 290, y: 168 },
    labelPos: { x: 292, y: 102 },
    functionSummary:
      'Bejana penyangga bertekanan yang meredam fluktuasi denyut pompa sehingga tekanan dan debit aliran menuju meter uji tetap konstan.',
    fieldRole:
      'Dipasang vertikal di antara sisi keluar pompa dan pipa uji utama. Menjaga kestabilan debit terutama saat pengujian titik aliran rendah Q₁ dan Q₂.',
    inspectionPoints: [
      'Periksa kestabilan tiga kaki penyangga tangki tekan di atas meja kerja.',
      'Pastikan tidak ada rembesan pada flens sambungan sisi masuk maupun sisi keluar bawah.',
      'Buang kantong udara berlebih saat proses flushing awal agar tekanan merata.',
    ],
  },
  {
    id: 'bus-ball-valve',
    code: '04',
    name: 'Kran Pipa Utama',
    shortLabel: 'Kran Pipa Utama',
    category: 'Katup & Sambungan',
    anchor: { x: 469, y: 325 },
    labelPos: { x: 452, y: 244 },
    functionSummary:
      'Katup buka-tutup cepat pada pipa mendatar utama untuk memutus atau mengalirkan tekanan air dari Tangki Tekan ke rangkaian pengujian.',
    fieldRole:
      'Tuas oranye-merah sejajar pipa berarti terbuka penuh, sedangkan tegak lurus pipa berarti jalur terisolasi rapat.',
    inspectionPoints: [
      'Buka kran utama secara perlahan saat memulai pengujian agar tidak menimbulkan hentakan tekanan.',
      'Pastikan kran terbuka penuh selama pengukuran volume agar penurunan tekanan hanya diatur oleh kran rotameter.',
    ],
  },
  {
    id: 'bus-test-meter',
    code: '05',
    name: 'Meter Air Uji (Unit yang Diuji)',
    shortLabel: 'Meter Air Uji',
    category: 'Alat Ukur',
    anchor: { x: 590, y: 318 },
    labelPos: { x: 582, y: 196 },
    functionSummary:
      'Meter air yang diuji akurasinya dengan membandingkan selisih penunjukan register meter terhadap volume aktual air tertampung di dalam BUS.',
    fieldRole:
      'Dipasang mendatar secara seri di hulu rotameter. Angka awal V₀ dan angka akhir V₁ dicatat tepat sebelum aliran dialihkan atau dihentikan.',
    inspectionPoints: [
      'Pastikan arah panah pada bodi meter menghadap ke kanan menuju pipa naik rotameter.',
      'Pastikan pipa di hulu dan hilir meter penuh berisi air bebas gelembung udara.',
      'Catat angka register awal V₀ secara tegak lurus untuk menghindari kesalahan paralaks.',
    ],
  },
  {
    id: 'bus-rotameter',
    code: '06',
    name: 'Rotameter & Kran Pengatur Laju Alir',
    shortLabel: 'Rotameter & Kran',
    category: 'Katup & Sambungan',
    anchor: { x: 696, y: 288 },
    labelPos: { x: 602, y: 102 },
    functionSummary:
      'Kombinasi katup pengatur presisi dan tabung gelas pengukur debit sesaat dengan pelampung (float) untuk menyetel laju alir target Q₁, Q₂, atau Q₃.',
    fieldRole:
      'Operator memutar roda katup hingga tinggi pelampung oranye di dalam tabung kaca rotameter stabil tepat pada garis laju alir yang diinginkan.',
    inspectionPoints: [
      'Setel bukaan kran hingga pelampung rotameter melayang tenang tanpa bergetar naik-turun.',
      'Baca ketinggian pelampung sejajar mata pada bagian tepi atas pelampung.',
      'Hindari membuka penuh secara mendadak agar pelampung tidak membentur pembatas atas.',
    ],
  },
  {
    id: 'bus-vessel',
    code: '07',
    name: 'Bejana Ukur Standar (BUS)',
    shortLabel: 'Bejana Ukur (BUS)',
    category: 'Alat Ukur',
    anchor: { x: 827, y: 214 },
    labelPos: { x: 846, y: 102 },
    functionSummary:
      'Wadah takar volumetrik terkalibrasi (5 L, 10 L, 50 L, atau 200 L) dengan skala gelas penduga di bagian leher untuk menentukan volume air sebenarnya (V_BUS).',
    fieldRole:
      'Menampung air yang telah melewati Meter Air Uji. Pembacaan meniskus permukaan air pada skala leher menjadi acuan standar perhitungan galat meter.',
    inspectionPoints: [
      'Pastikan Bejana Ukur Standar berdiri tegak rata air (waterpas) di atas rangka penopang.',
      'Basahi dinding dalam bejana lalu tiriskan sesuai waktu tetes standar sebelum pengukuran pertama.',
      'Baca skala gelas penduga tepat pada dasar meniskus cekung permukaan air.',
    ],
  },
  {
    id: 'bus-drain-valve',
    code: '08',
    name: 'Kran Penguras BUS',
    shortLabel: 'Kran Penguras',
    category: 'Katup & Sambungan',
    anchor: { x: 817, y: 440 },
    labelPos: { x: 968, y: 484 },
    functionSummary:
      'Katup pembuangan di bawah corong kerucut BUS untuk menutup dasar bejana saat pengisian dan menguras air kembali ke Ground Tank seusai pembacaan.',
    fieldRole:
      'Wajib tertutup rapat selama pengambilan data volume uji, lalu dibuka penuh setelah nilai skala BUS dicatat untuk menyiapkan siklus uji berikutnya.',
    inspectionPoints: [
      'Pastikan kran penguras tertutup penuh tanpa tetesan sebelum tombol mulai / aliran uji dijalankan.',
      'Lakukan pengurasan penuh beserta waktu penirisan standar antar titik uji.',
    ],
  },
  {
    id: 'bus-control-panel',
    code: '09',
    name: 'Panel Kontrol Kapasitas BUS',
    shortLabel: 'Panel Kontrol',
    category: 'Kelistrikan & Penggerak',
    anchor: { x: 1062, y: 148 },
    labelPos: { x: 1062, y: 102 },
    functionSummary:
      'Panel kontrol di sisi kanan untuk memilih kapasitas nominal pengujian Bejana Ukur Standar (5 L, 10 L, 50 L, atau 200 L) serta tombol START/OFF siklus uji.',
    fieldRole:
      'Memilih kapasitas bejana yang sesuai dengan laju alir pengujian (misal 5–10 L untuk Q₁/Q₂ dan 50–200 L untuk Q₃) agar resolusi pembacaan optimal.',
    inspectionPoints: [
      'Pilih kapasitas bejana agar waktu pengisian memenuhi durasi minimum standar pengujian.',
      'Verifikasi tombol START dan lampu indikator status jalur aktif sesuai kapasitas terpilih.',
    ],
  },
  {
    id: 'bus-reservoir',
    code: '10',
    name: 'Ground Tank & Pipa Penghubung Bawah',
    shortLabel: 'Ground Tank',
    category: 'Perpipaan & Sumber',
    anchor: { x: 874, y: 632 },
    labelPos: { x: 874, y: 786 },
    functionSummary:
      'Bak penampung air sirkulasi tertutup sekaligus saluran hisap bawah meja kerja yang menyuplai air bersih kembali ke sisi masuk Pompa Air.',
    fieldRole:
      'Menampung air kurasan dari BUS maupun menyediakan cadangan air stabil agar pompa tidak menghisap udara selama rangkaian pengujian.',
    inspectionPoints: [
      'Jaga ketinggian permukaan air Ground Tank selalu berada di atas ujung pipa hisap dan ujung pipa kuras.',
      'Pastikan air bak tetap bersih bebas sedimen agar katup dan turbin Meter Air Uji terlindungi.',
    ],
  },
];

export const BUS_SOP_STAGES: BusSopStage[] = [
  {
    id: 'bus-stage-prep',
    stepNumber: 'Tahap 1',
    title: 'Persiapan, Pengisian Jalur & Penirisan BUS',
    durationHint: '3–4 menit',
    summary:
      'Isi jalur pipa dan Tangki Tekan untuk membuang udara, basahi dinding dalam BUS, lalu kuras habis dan tutup Kran Penguras sebelum mulai menakar.',
    focusComponentIds: ['bus-power', 'bus-pump', 'bus-pressure-tank', 'bus-drain-valve'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    busPreset: {
      pumpOn: true,
      ballValveOpen: true,
      drainValveOpen: true,
      vesselCapacityL: 50,
      regime: 'Q3',
    },
    actions: [
      'Aktifkan Panel MCB (01) dan buka Kran Pipa Utama (04) hingga Tangki Tekan (03) serta jalur Meter Air Uji (05) bebas gelembung udara.',
      'Buka Kran Penguras BUS (08) agar air flushing langsung kembali ke Ground Tank (10), lalu tutup kran pengatur dan biarkan BUS meniris sesuai standar.',
      'Tutup rapat Kran Penguras BUS (08) dan catat penunjukan awal register Meter Air Uji (V₀).',
    ],
    safetyNote:
      'Pastikan Kran Pipa Utama (04) dalam posisi terbuka sebelum menjalankan pompa terlalu lama agar tekanan di Tangki Tekan tidak berlebih.',
  },
  {
    id: 'bus-stage-q1',
    stepNumber: 'Tahap 2',
    title: 'Pengujian Debit Minimum (Q₁) dengan BUS 5 L',
    durationHint: '8–10 menit',
    summary:
      'Menakar volume pada laju alir minimum Q₁ (32 L/jam) menggunakan Bejana Ukur Standar 5 Liter dengan batas kesalahan maksimum (BKD) ±5,0%.',
    focusComponentIds: ['bus-rotameter', 'bus-test-meter', 'bus-vessel', 'bus-control-panel'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q1',
    },
    busPreset: {
      pumpOn: true,
      ballValveOpen: true,
      drainValveOpen: false,
      vesselCapacityL: 5,
      regime: 'Q1',
    },
    actions: [
      'Pilih kapasitas 5 Liter pada Panel Kontrol BUS (09) dan pastikan Kran Penguras BUS (08) tertutup rapat.',
      'Putar kran pengatur pada Rotameter (06) perlahan hingga pelampung stabil pada posisi Q₁ (32 L/jam).',
      'Tampung aliran ke dalam BUS (07) hingga meniskus mencapai leher skala 5 L, hentikan aliran, lalu evaluasi selisih V_uji terhadap V_BUS pada batas ±5,0%.',
    ],
    safetyNote:
      'Jangan menggetarkan meja kerja atau kerangka penyangga BUS saat membaca tinggi meniskus pada skala leher.',
  },
  {
    id: 'bus-stage-q2',
    stepNumber: 'Tahap 3',
    title: 'Pengujian Debit Transisi (Q₂) dengan BUS 10 L',
    durationHint: '5–8 menit',
    summary:
      'Memverifikasi akurasi daerah transisi Q₂ (50 L/jam) menggunakan Bejana Ukur Standar 10 Liter dengan batas toleransi BKD ±2,0%.',
    focusComponentIds: ['bus-rotameter', 'bus-test-meter', 'bus-vessel'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q2',
    },
    busPreset: {
      pumpOn: true,
      ballValveOpen: true,
      drainValveOpen: false,
      vesselCapacityL: 10,
      regime: 'Q2',
    },
    actions: [
      'Kuras terlebih dahulu air uji sebelumnya lewat Kran Penguras BUS (08), lalu tutup kembali dan pilih kapasitas 10 Liter.',
      'Setel bukaan Kran Pengatur Laju Alir pada Rotameter (06) hingga debit menunjukkan Q₂ (50 L/jam).',
      'Catat volume awal dan akhir Meter Air Uji (05) serta pembacaan meniskus skala leher BUS (07), lalu hitung galat pada tab Hitung Error (±2,0%).',
    ],
    safetyNote:
      'Posisikan mata sejajar tinggi meniskus permukaan air di gelas penduga BUS agar bebas kesalahan paralaks.',
  },
  {
    id: 'bus-stage-q3',
    stepNumber: 'Tahap 4',
    title: 'Pengujian Debit Nominal (Q₃) & Pengurasan Akhir',
    durationHint: '3–5 menit',
    summary:
      'Menguji kapasitas kerja nominal Q₃ (2.500 L/jam) dengan BUS berkapasitas besar (50 L atau 200 L) pada toleransi ±2,0%, lalu menguras sistem.',
    focusComponentIds: ['bus-rotameter', 'bus-vessel', 'bus-drain-valve', 'bus-power'],
    preset: {
      pumpOn: true,
      ballValveOpen: true,
      regime: 'Q3',
    },
    busPreset: {
      pumpOn: true,
      ballValveOpen: true,
      drainValveOpen: false,
      vesselCapacityL: 50,
      regime: 'Q3',
    },
    actions: [
      'Pilih kapasitas 50 L atau 200 L pada Panel Kontrol BUS (09) dan buka penuh Kran Pengatur Rotameter (06) ke Q₃ (2.500 L/jam).',
      'Tampung hingga mencapai skala nominal leher bejana, tutup aliran, baca V_BUS dan V_uji, lalu verifikasi galat berada di dalam ±2,0%.',
      'Buka Kran Penguras BUS (08) hingga bejana kosong kembali ke Ground Tank (10), lalu matikan Panel MCB (01).',
    ],
    safetyNote:
      'Awasi ketinggian air di leher BUS saat aliran Q₃ agar penutupan aliran tepat waktu dan bejana tidak meluap.',
  },
];
