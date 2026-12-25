export type AnatomyPartId =
  | 'left-ventricle'
  | 'right-ventricle'
  | 'left-atrium'
  | 'right-atrium'
  | 'aorta'
  | 'pulmonary-artery'
  | 'superior-vena-cava'
  | 'inferior-vena-cava'
  | 'pulmonary-veins'
  | 'coronary-arteries';

export type CameraViewId = 'depan' | 'belakang' | 'atas' | 'koroner' | 'aorta';

export type BloodType = 'oxygenated' | 'deoxygenated' | 'mixed';

export interface AnatomyPartInfo {
  id: AnatomyPartId;
  code: string;
  name: string;
  latinName: string;
  category: 'Ruang Jantung' | 'Pembuluh Besar' | 'Pembuluh Jantung';
  bloodType: BloodType;
  bloodLabel: string;
  metricLabel: string;
  metricValue: string;
  summary: string;
  role: string;
  focusPos: [number, number, number];
  focusTarget: [number, number, number];
}

export interface CameraViewDef {
  id: CameraViewId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface KardiaState {
  playing: boolean;
  bpm: number;
  transparency: number;
  showBloodFlow: boolean;
  showCoronary: boolean;
  activeView: CameraViewId;
  selectedPartId: AnatomyPartId | null;
}

export const ANATOMY_PARTS: AnatomyPartInfo[] = [
  {
    id: 'left-ventricle',
    code: '01',
    name: 'Bilik Kiri',
    latinName: 'Ventriculus sinister',
    category: 'Ruang Jantung',
    bloodType: 'oxygenated',
    bloodLabel: 'Darah bersih',
    metricLabel: 'Dinding Otot',
    metricValue: 'Paling tebal',
    summary:
      'Ruang pemompa paling kuat di jantung. Dindingnya paling tebal karena harus mendorong darah bersih ke seluruh badan dari kepala sampai kaki.',
    role: 'Menerima darah dari ruang atas kiri lalu memompanya keluar lewat pembuluh utama.',
    focusPos: [3.6, -0.5, 3.8],
    focusTarget: [0.45, -0.55, 0.25],
  },
  {
    id: 'right-ventricle',
    code: '02',
    name: 'Bilik Kanan',
    latinName: 'Ventriculus dexter',
    category: 'Ruang Jantung',
    bloodType: 'deoxygenated',
    bloodLabel: 'Darah kotor',
    metricLabel: 'Tujuan',
    metricValue: 'Paru-paru',
    summary:
      'Ruang bawah depan yang lebih tipis karena jarak memompanya dekat saja, hanya ke paru-paru di sebelahnya.',
    role: 'Mendorong darah bekas pakai dari tubuh menuju paru-paru supaya mendapat oksigen baru.',
    focusPos: [-2.4, -0.35, 4.4],
    focusTarget: [-0.35, -0.4, 0.45],
  },
  {
    id: 'left-atrium',
    code: '03',
    name: 'Serambi Kiri',
    latinName: 'Atrium sinistrum',
    category: 'Ruang Jantung',
    bloodType: 'oxygenated',
    bloodLabel: 'Darah bersih',
    metricLabel: 'Asal Darah',
    metricValue: 'Dari paru-paru',
    summary:
      'Ruang penampung atas belakang untuk darah segar yang baru pulang dari paru-paru kiri dan kanan.',
    role: 'Menampung darah bersih sejenak lalu menurunkannya ke bilik kiri.',
    focusPos: [3.1, 1.35, -3.5],
    focusTarget: [0.68, 0.72, -0.48],
  },
  {
    id: 'right-atrium',
    code: '04',
    name: 'Serambi Kanan',
    latinName: 'Atrium dextrum',
    category: 'Ruang Jantung',
    bloodType: 'deoxygenated',
    bloodLabel: 'Darah kotor',
    metricLabel: 'Asal Darah',
    metricValue: 'Dari seluruh tubuh',
    summary:
      'Ruang atas kanan tempat darah dari seluruh tubuh kembali pulang ke jantung untuk dibersihkan.',
    role: 'Di ruang ini juga ada titik pengatur irama alami yang bikin jantung tetap berdetak teratur.',
    focusPos: [-3.8, 0.9, 2.7],
    focusTarget: [-0.88, 0.55, 0.12],
  },
  {
    id: 'aorta',
    code: '05',
    name: 'Pembuluh Utama Atas',
    latinName: 'Aorta',
    category: 'Pembuluh Besar',
    bloodType: 'oxygenated',
    bloodLabel: 'Darah bersih',
    metricLabel: 'Ukuran',
    metricValue: 'sekitar 2,8 cm',
    summary:
      'Pipa darah paling besar di badan. Bentuknya melengkung di atas jantung dengan cabang yang naik ke kepala dan tangan.',
    role: 'Membagi darah bersih dari jantung ke semua bagian tubuh.',
    focusPos: [2.2, 2.65, 3.8],
    focusTarget: [0.22, 1.78, -0.15],
  },
  {
    id: 'pulmonary-artery',
    code: '06',
    name: 'Saluran ke Paru',
    latinName: 'Truncus pulmonalis',
    category: 'Pembuluh Besar',
    bloodType: 'deoxygenated',
    bloodLabel: 'Darah kotor',
    metricLabel: 'Cabang',
    metricValue: '2 paru',
    summary:
      'Saluran besar yang keluar di depan jantung lalu bercabang ke paru kiri dan paru kanan.',
    role: 'Mengantar darah bekas pakai ke paru-paru agar kembali segar.',
    focusPos: [0.6, 1.75, 4.4],
    focusTarget: [0.1, 0.95, 0.4],
  },
  {
    id: 'superior-vena-cava',
    code: '07',
    name: 'Saluran Balik Atas',
    latinName: 'Vena cava superior',
    category: 'Pembuluh Besar',
    bloodType: 'deoxygenated',
    bloodLabel: 'Darah kotor',
    metricLabel: 'Dari Area',
    metricValue: 'Kepala dan tangan',
    summary:
      'Pembuluh besar yang membawa darah pulang dari kepala, leher, dada, dan kedua tangan menuju jantung.',
    role: 'Memastikan darah dari tubuh bagian atas selalu kembali lancar ke jantung.',
    focusPos: [-3.4, 2.25, 3.0],
    focusTarget: [-0.95, 1.65, -0.12],
  },
  {
    id: 'inferior-vena-cava',
    code: '08',
    name: 'Saluran Balik Bawah',
    latinName: 'Vena cava inferior',
    category: 'Pembuluh Besar',
    bloodType: 'deoxygenated',
    bloodLabel: 'Darah kotor',
    metricLabel: 'Dari Area',
    metricValue: 'Perut dan kaki',
    summary:
      'Pembuluh besar yang naik dari perut dan kaki masuk ke sisi kanan belakang jantung.',
    role: 'Mengembalikan sebagian besar darah tubuh bagian bawah agar ikut dibersihkan.',
    focusPos: [-3.2, -1.65, -2.5],
    focusTarget: [-0.84, -1.05, -0.45],
  },
  {
    id: 'pulmonary-veins',
    code: '09',
    name: 'Saluran dari Paru',
    latinName: 'Venae pulmonales',
    category: 'Pembuluh Besar',
    bloodType: 'oxygenated',
    bloodLabel: 'Darah bersih',
    metricLabel: 'Jumlah',
    metricValue: '4 saluran',
    summary:
      'Empat saluran di belakang jantung yang mengantar darah segar dari paru-paru kembali ke jantung.',
    role: 'Memasok darah baru beroksigen agar siap dikirim ke seluruh badan.',
    focusPos: [2.8, 1.25, -4.4],
    focusTarget: [0.65, 0.72, -0.68],
  },
  {
    id: 'coronary-arteries',
    code: '10',
    name: 'Pembuluh Makan Jantung',
    latinName: 'Arteriae coronariae',
    category: 'Pembuluh Jantung',
    bloodType: 'mixed',
    bloodLabel: 'Nutrisi otot jantung',
    metricLabel: 'Letak',
    metricValue: 'Permukaan jantung',
    summary:
      'Pembuluh halus yang menempel di luar dinding jantung untuk memberi makan otot jantung sendiri.',
    role: 'Supaya otot jantung selalu kuat dan tidak pernah lelah berdetak seumur hidup.',
    focusPos: [1.65, -0.35, 3.35],
    focusTarget: [0.15, -0.42, 0.72],
  },
];

export const CAMERA_VIEWS: CameraViewDef[] = [
  { id: 'depan', label: 'Depan', position: [0.95, 0.55, 7.6], target: [0.05, 0.12, 0] },
  { id: 'belakang', label: 'Belakang', position: [-0.85, 0.75, -7.8], target: [0.05, 0.15, -0.2] },
  { id: 'atas', label: 'Atas', position: [0.45, 7.6, 2.3], target: [0.0, 0.65, -0.1] },
  { id: 'koroner', label: 'Koroner', position: [1.8, -0.25, 4.1], target: [0.15, -0.35, 0.65] },
  { id: 'aorta', label: 'Aorta', position: [2.4, 2.4, 4.4], target: [0.18, 1.55, -0.1] },
];

export function getAnatomyPart(id: AnatomyPartId | null): AnatomyPartInfo | null {
  if (!id) return null;
  return ANATOMY_PARTS.find((p) => p.id === id) ?? null;
}

export function getCameraView(id: CameraViewId): CameraViewDef {
  return CAMERA_VIEWS.find((v) => v.id === id) ?? CAMERA_VIEWS[0];
}
