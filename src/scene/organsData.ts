export type OrganCategory =
  | 'Semua'
  | 'Jantung dan Darah'
  | 'Otak dan Indra'
  | 'Napas'
  | 'Cerna'
  | 'Pipis'
  | 'Tulang dan Sendi';

export type OrganId =
  | 'heart'
  | 'blood-vessel'
  | 'brain'
  | 'eye'
  | 'ear'
  | 'spine'
  | 'lungs'
  | 'larynx'
  | 'stomach'
  | 'liver'
  | 'pancreas'
  | 'intestines'
  | 'kidney'
  | 'bladder'
  | 'skull'
  | 'knee';

export interface OrganMeta {
  id: OrganId;
  index: string;
  name: string;
  latinName: string;
  category: Exclude<OrganCategory, 'Semua'>;
  accentHex: string;
  simName: string;
  simUnit: string;
  simMin: number;
  simMax: number;
  simDefault: number;
  simStep: number;
  simLabel: string;
  description: string;
  simulationNote: string;
  keyFactLabel: string;
  keyFactValue: string;
  secondaryFactLabel: string;
  secondaryFactValue: string;
  defaultCamPos: [number, number, number];
  defaultTarget: [number, number, number];
}

export const ORGAN_CATEGORIES: OrganCategory[] = [
  'Semua',
  'Jantung dan Darah',
  'Otak dan Indra',
  'Napas',
  'Cerna',
  'Pipis',
  'Tulang dan Sendi',
];

export const ORGANS_LIST: OrganMeta[] = [
  {
    id: 'heart',
    index: '01',
    name: 'Jantung',
    latinName: 'Cor',
    category: 'Jantung dan Darah',
    accentHex: '#7db8e8',
    simName: 'Detak Jantung',
    simUnit: 'BPM',
    simMin: 45,
    simMax: 150,
    simDefault: 72,
    simStep: 1,
    simLabel: 'Kecepatan Detak',
    description:
      'Pompa utama di dada yang bekerja tanpa henti. Tugasnya mendorong darah bersih berisi oksigen ke seluruh badan, lalu mengirim darah kotor ke paru-paru untuk dibersihkan.',
    simulationNote:
      'Bagian atas memompa lebih dulu lalu diikuti bagian bawah. Gerak ini mendorong aliran darah merah dan biru keluar masuk jantung.',
    keyFactLabel: 'Detak Normal',
    keyFactValue: '60 sampai 100/mnt',
    secondaryFactLabel: 'Jumlah Ruang',
    secondaryFactValue: '4 ruang',
    defaultCamPos: [0.95, 0.55, 7.6],
    defaultTarget: [0.05, 0.12, 0],
  },
  {
    id: 'blood-vessel',
    index: '02',
    name: 'Pembuluh Darah dan Katup',
    latinName: 'Vasa sanguinea',
    category: 'Jantung dan Darah',
    accentHex: '#7db8e8',
    simName: 'Aliran Darah',
    simUnit: 'BPM',
    simMin: 40,
    simMax: 140,
    simDefault: 68,
    simStep: 1,
    simLabel: 'Kecepatan Nadi',
    description:
      'Dua jenis selang darah di tubuh kita. Yang kiri membawa darah keluar dari jantung sehingga dindingnya tebal dan kuat, sedangkan yang kanan punya pintu kecil supaya darah balik tidak jatuh ke bawah.',
    simulationNote:
      'Pembuluh kiri ikut mengembang setiap kali ada denyut, sementara pintu kecil di pembuluh kanan membuka dan menutup satu arah.',
    keyFactLabel: 'Lapisan Dinding',
    keyFactValue: '3 lapis',
    secondaryFactLabel: 'Arah Pintu',
    secondaryFactValue: '1 arah saja',
    defaultCamPos: [2.4, 1.4, 6.2],
    defaultTarget: [0, 0, 0],
  },
  {
    id: 'brain',
    index: '03',
    name: 'Otak',
    latinName: 'Encephalon',
    category: 'Otak dan Indra',
    accentHex: '#8bc1ed',
    simName: 'Kerja Sinyal',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Kecepatan Sinyal',
    description:
      'Pusat perintah seluruh tubuh. Otak mengatur cara kita berpikir, merasa, mengingat, bergerak, dan menjaga keseimbangan badan setiap saat.',
    simulationNote:
      'Aliran kecil di permukaan menggambarkan pesan cepat yang dikirim bolak-balik antara otak besar, otak kecil, dan batang otak.',
    keyFactLabel: 'Berat Normal',
    keyFactValue: 'sekitar 1,3 kg',
    secondaryFactLabel: 'Bagian Utama',
    secondaryFactValue: '3 bagian',
    defaultCamPos: [3.6, 1.8, 5.4],
    defaultTarget: [0, 0.1, 0],
  },
  {
    id: 'eye',
    index: '04',
    name: 'Bola Mata',
    latinName: 'Oculus',
    category: 'Otak dan Indra',
    accentHex: '#6cb0e8',
    simName: 'Gerak Pupil',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 2.5,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Kecepatan Fokus',
    description:
      'Alat penglihatan yang menangkap cahaya dari luar lalu mengirim gambarnya ke otak lewat saraf di belakang mata. Otot di samping membantu mata melirik ke segala arah.',
    simulationNote:
      'Lubang hitam di tengah (pupil) mengecil dan membesar seperti kamera untuk mengatur banyaknya cahaya yang masuk.',
    keyFactLabel: 'Otot Penggerak',
    keyFactValue: '4 arah utama',
    secondaryFactLabel: 'Pengatur Fokus',
    secondaryFactValue: 'Lensa bening',
    defaultCamPos: [2.6, 0.9, 5.6],
    defaultTarget: [0.05, 0.05, 0],
  },
  {
    id: 'ear',
    index: '05',
    name: 'Telinga Dalam',
    latinName: 'Auris',
    category: 'Otak dan Indra',
    accentHex: '#80bae8',
    simName: 'Getaran Suara',
    simUnit: 'Hz',
    simMin: 0.3,
    simMax: 3.0,
    simDefault: 1.2,
    simStep: 0.1,
    simLabel: 'Cepat Getaran',
    description:
      'Bagian dalam telinga yang membantu kita mendengar suara sekaligus menjaga badan tetap seimbang saat berdiri atau berjalan.',
    simulationNote:
      'Suara yang masuk menggetarkan selaput gendang telinga lalu menggerakkan 3 tulang kecil sampai ke rumah siput.',
    keyFactLabel: 'Tulang Kecil',
    keyFactValue: '3 buah',
    secondaryFactLabel: 'Alat Seimbang',
    secondaryFactValue: '3 lingkaran',
    defaultCamPos: [0.8, 1.35, 6.4],
    defaultTarget: [0.0, 0.15, 0],
  },
  {
    id: 'spine',
    index: '06',
    name: 'Tulang Belakang',
    latinName: 'Medulla spinalis',
    category: 'Otak dan Indra',
    accentHex: '#8bc1ed',
    simName: 'Pesan Saraf',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Kecepatan Pesan',
    description:
      'Deretan ruas tulang yang melindungi jalur saraf utama dari otak turun ke seluruh tubuh. Bantal biru di antara tulang mencegah tulang saling bergesekan.',
    simulationNote:
      'Dua jalur pesan bergerak naik dan turun: satu membawa rasa dari kulit ke otak, satunya membawa perintah gerak dari otak ke otot.',
    keyFactLabel: 'Cabang Saraf',
    keyFactValue: '31 pasang',
    secondaryFactLabel: 'Bantalan Tulang',
    secondaryFactValue: 'Lentur',
    defaultCamPos: [2.8, 1.2, 6.2],
    defaultTarget: [0, 0, 0],
  },
  {
    id: 'lungs',
    index: '07',
    name: 'Paru-Paru',
    latinName: 'Pulmones',
    category: 'Napas',
    accentHex: '#7db8e8',
    simName: 'Tarik Napas',
    simUnit: 'x/mnt',
    simMin: 8,
    simMax: 36,
    simDefault: 16,
    simStep: 1,
    simLabel: 'Cepat Napas',
    description:
      'Dua kantong lunak seperti spons di dada yang mengambil udara segar saat kita tarik napas dan membuang udara sisa saat kita embus napas.',
    simulationNote:
      'Saat otot di bawah turun, paru-paru mengembang penuh udara lalu kembali mengecil saat udara keluar.',
    keyFactLabel: 'Napas Normal',
    keyFactValue: '12 sampai 20/mnt',
    secondaryFactLabel: 'Bagian Paru',
    secondaryFactValue: 'Kanan 3, Kiri 2',
    defaultCamPos: [0.45, 0.55, 7.6],
    defaultTarget: [0, -0.05, 0],
  },
  {
    id: 'larynx',
    index: '08',
    name: 'Kotak Suara',
    latinName: 'Larynx',
    category: 'Napas',
    accentHex: '#8bc1ed',
    simName: 'Getar Pita Suara',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Getar',
    description:
      'Rumah kecil di leher tempat suara kita dibuat. Di dalamnya ada dua pita putih yang bergetar saat dilewati udara dari paru-paru.',
    simulationNote:
      'Dua pita merapat dan bergetar ketika kita bicara, lalu membuka lebar saat kita hanya bernapas biasa.',
    keyFactLabel: 'Pita Suara',
    keyFactValue: '2 lembar',
    secondaryFactLabel: 'Penutup Atas',
    secondaryFactValue: 'Katup tenggorokan',
    defaultCamPos: [0.8, 1.9, 5.4],
    defaultTarget: [0, 0.1, 0],
  },
  {
    id: 'stomach',
    index: '09',
    name: 'Lambung',
    latinName: 'Gaster',
    category: 'Cerna',
    accentHex: '#7db8e8',
    simName: 'Remas Makanan',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.1,
    simStep: 0.1,
    simLabel: 'Cepat Remas',
    description:
      'Kantong berbentuk huruf J tempat makanan diaduk dan dilumatkan memakai cairan asam supaya jadi bubur halus sebelum lanjut ke usus.',
    simulationNote:
      'Dinding lambung meremas berulang kali dari atas ke bawah untuk mengaduk makanan sampai lembut.',
    keyFactLabel: 'Isi Normal',
    keyFactValue: '1 sampai 1,5 L',
    secondaryFactLabel: 'Lama Olah',
    secondaryFactValue: '2 sampai 4 jam',
    defaultCamPos: [0.65, 0.45, 6.8],
    defaultTarget: [0.1, 0.1, 0],
  },
  {
    id: 'liver',
    index: '10',
    name: 'Hati dan Empedu',
    latinName: 'Hepar',
    category: 'Cerna',
    accentHex: '#7db8e8',
    simName: 'Aliran Empedu',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Alir',
    description:
      'Organ paling besar di dalam perut yang menyaring zat tidak baik dari makanan dan obat. Kantong hijau di bawahnya menyimpan cairan pemecah lemak.',
    simulationNote:
      'Cairan hijau dialirkan perlahan dari hati menuju kantong kecil lalu turun ke saluran pencernaan saat kita makan lemak.',
    keyFactLabel: 'Berat Normal',
    keyFactValue: 'sekitar 1,5 kg',
    secondaryFactLabel: 'Tugas Utama',
    secondaryFactValue: 'Saring racun',
    defaultCamPos: [0.95, 0.55, 6.8],
    defaultTarget: [0, 0.05, 0],
  },
  {
    id: 'pancreas',
    index: '11',
    name: 'Pankreas',
    latinName: 'Pancreas',
    category: 'Cerna',
    accentHex: '#8bc1ed',
    simName: 'Kirim Cairan Cerna',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.1,
    simStep: 0.1,
    simLabel: 'Cepat Keluar',
    description:
      'Organ pipih di belakang lambung yang menghasilkan cairan pemecah makanan serta zat pengatur gula darah di tubuh kita.',
    simulationNote:
      'Cairan pankreas mengalir lewat saluran tengah masuk ke lengkungan usus tempat makanan sedang diolah.',
    keyFactLabel: 'Panjang',
    keyFactValue: '15 sampai 20 cm',
    secondaryFactLabel: 'Tugas Gula',
    secondaryFactValue: 'Jaga gula darah',
    defaultCamPos: [0.6, 0.85, 6.5],
    defaultTarget: [0.1, 0, 0],
  },
  {
    id: 'intestines',
    index: '12',
    name: 'Usus Halus dan Besar',
    latinName: 'Intestinum',
    category: 'Cerna',
    accentHex: '#7db8e8',
    simName: 'Gerak Dorong',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Cerna',
    description:
      'Bagian dalam yang berliku menyerap sari makanan agar badan bertenaga. Bingkai luar yang lebih besar menyerap air dan membuang sisanya.',
    simulationNote:
      'Otot usus terus mendorong isi makanan pelan-pelan menyusuri seluruh jalur dari awal sampai akhir.',
    keyFactLabel: 'Usus Halus',
    keyFactValue: '6 sampai 7 meter',
    secondaryFactLabel: 'Usus Besar',
    secondaryFactValue: 'sekitar 1,5 meter',
    defaultCamPos: [0.55, 0.45, 7.6],
    defaultTarget: [0, 0.05, 0],
  },
  {
    id: 'kidney',
    index: '13',
    name: 'Ginjal',
    latinName: 'Ren',
    category: 'Pipis',
    accentHex: '#7db8e8',
    simName: 'Saring Air',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.2,
    simStep: 0.1,
    simLabel: 'Cepat Saring',
    description:
      'Sepasang organ mirip kacang di punggung bawah yang menyaring darah setiap menit. Air kotor dan sisa zat dibuang menjadi pipis lewat dua selang panjang.',
    simulationNote:
      'Air sisa hasil saringan menetes turun perlahan melewati kedua selang kanan dan kiri menuju kantong pipis.',
    keyFactLabel: 'Jumlah Organ',
    keyFactValue: '2 buah',
    secondaryFactLabel: 'Posisi',
    secondaryFactValue: 'Kanan lebih turun',
    defaultCamPos: [0.45, 0.55, 7.2],
    defaultTarget: [0, -0.1, 0],
  },
  {
    id: 'bladder',
    index: '14',
    name: 'Kandung Kemih',
    latinName: 'Vesica urinaria',
    category: 'Pipis',
    accentHex: '#8bc1ed',
    simName: 'Isi dan Kosongkan',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Siklus',
    description:
      'Kantong lentur di perut bawah yang menampung air pipis kiriman dari ginjal sampai waktunya kita pergi ke toilet.',
    simulationNote:
      'Kantong perlahan mengembang saat terisi air lalu mengempis kembali ketika cairan keluar ke bawah.',
    keyFactLabel: 'Daya Tampung',
    keyFactValue: '300 sampai 500 mL',
    secondaryFactLabel: 'Sifat Dinding',
    secondaryFactValue: 'Lentur',
    defaultCamPos: [0.95, 1.0, 6.2],
    defaultTarget: [0, -0.05, 0],
  },
  {
    id: 'skull',
    index: '15',
    name: 'Tengkorak dan Rahang',
    latinName: 'Cranium',
    category: 'Tulang dan Sendi',
    accentHex: '#9ac8ee',
    simName: 'Gerak Mengunyah',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 3.0,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Rahang',
    description:
      'Rangka tulang keras yang menjaga otak, mata, dan hidung supaya aman dari benturan. Bagian bawah bisa bergerak naik turun untuk bicara dan mengunyah.',
    simulationNote:
      'Tulang rahang bawah membuka dan menutup berulang kali seperti saat kita makan atau berbicara.',
    keyFactLabel: 'Jumlah Tulang',
    keyFactValue: '22 tulang',
    secondaryFactLabel: 'Bagian Bergerak',
    secondaryFactValue: 'Rahang bawah',
    defaultCamPos: [1.65, 0.55, 6.2],
    defaultTarget: [0, -0.08, 0],
  },
  {
    id: 'knee',
    index: '16',
    name: 'Sendi Lutut',
    latinName: 'Articulatio genus',
    category: 'Tulang dan Sendi',
    accentHex: '#9ac8ee',
    simName: 'Tekuk dan Lurus',
    simUnit: 'x',
    simMin: 0.2,
    simMax: 2.5,
    simDefault: 1.0,
    simStep: 0.1,
    simLabel: 'Cepat Tekuk',
    description:
      'Sambungan besar antara tulang paha dan tulang betis supaya kaki bisa ditekuk saat berjalan, duduk, atau berlari. Di dalamnya ada bantal biru dan tali pengikat kuat.',
    simulationNote:
      'Tulang bawah menekuk dan melurus bergantian sementara tempurung depan ikut bergeser halus di posisinya.',
    keyFactLabel: 'Pengikat Utama',
    keyFactValue: '2 tali silang',
    secondaryFactLabel: 'Bantalan',
    secondaryFactValue: '2 bantalan lunak',
    defaultCamPos: [3.2, 0.65, 5.8],
    defaultTarget: [0, 0, 0],
  },
];

export function getOrganMeta(id: OrganId): OrganMeta {
  return ORGANS_LIST.find((o) => o.id === id) ?? ORGANS_LIST[0];
}
