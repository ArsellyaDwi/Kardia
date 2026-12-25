import type { OrganId } from '../scene/organsData';

export interface MedicalStatItem {
  id: string;
  label: string;
  value: string;
  note: string;
  organId: OrganId;
}

export interface HealthTipItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  steps: string[];
  organId: OrganId;
}

export interface QuickFaqItem {
  id: string;
  question: string;
  answer: string;
  organId: OrganId;
}

export interface BlogArticle {
  id: string;
  title: string;
  category: 'Jantung dan Napas' | 'Pencernaan' | 'Otak dan Tidur' | 'Tulang dan Sendi';
  readTime: string;
  dateLabel: string;
  excerpt: string;
  paragraphs: string[];
  takeaway: string;
  organId: OrganId;
}

export const MEDICAL_NORMAL_NUMBERS: MedicalStatItem[] = [
  {
    id: 'hr',
    label: 'Detak Jantung Istirahat',
    value: '60 sampai 100 / mnt',
    note: 'Saat santai atau tidur biasanya lebih pelan dan teratur.',
    organId: 'heart',
  },
  {
    id: 'breath',
    label: 'Tarikan Napas Dewasa',
    value: '12 sampai 20 / mnt',
    note: 'Napas lebih dalam dan tenang membantu tubuh terasa rileks.',
    organId: 'lungs',
  },
  {
    id: 'water',
    label: 'Kebutuhan Air Harian',
    value: 'sekitar 8 gelas',
    note: 'Membantu ginjal menyaring sisa kotoran dan menjaga fokus.',
    organId: 'kidney',
  },
  {
    id: 'digestion',
    label: 'Lama Cerna di Lambung',
    value: '2 sampai 4 jam',
    note: 'Makanan berminyak biasanya butuh waktu lebih lama diolah.',
    organId: 'stomach',
  },
  {
    id: 'intestine-len',
    label: 'Panjang Usus Halus',
    value: '6 sampai 7 meter',
    note: 'Melipat rapi di perut supaya muat menyerap sari makanan.',
    organId: 'intestines',
  },
  {
    id: 'bladder-cap',
    label: 'Daya Tampung Kemih',
    value: '300 sampai 500 mL',
    note: 'Sebaiknya segera ke toilet saat terasa penuh, jangan ditahan.',
    organId: 'bladder',
  },
];

export const HEALTH_TIPS: HealthTipItem[] = [
  {
    id: 'tip-heart',
    title: 'Jaga Jantung Tetap Ringan Bekerja',
    category: 'Jantung dan Darah',
    summary: 'Kebiasaan sederhana setiap hari bikin otot jantung makin kuat sampai tua.',
    steps: [
      'Jalan santai atau gerak aktif minimal 20 sampai 30 menit sehari.',
      'Kurangi makanan terlalu asin dan gorengan berlebihan.',
      'Berdiri dan regangkan badan tiap 1 jam kalau sering duduk lama.',
    ],
    organId: 'heart',
  },
  {
    id: 'tip-gut',
    title: 'Bantu Usus dan Lambung Bekerja Nyaman',
    category: 'Pencernaan',
    summary: 'Perut yang nyaman bikin energi harian stabil dan badan terasa ringan.',
    steps: [
      'Kunyah makanan pelan supaya lambung tidak kerja terlalu keras.',
      'Makan sayur, buah, dan cukup air supaya usus besar lancar.',
      'Hindari langsung tidur tepat setelah makan malam.',
    ],
    organId: 'intestines',
  },
  {
    id: 'tip-brain',
    title: 'Rawat Fokus dan Daya Ingat Otak',
    category: 'Otak dan Indra',
    summary: 'Otak butuh istirahat penuh untuk merapikan memori seharian.',
    steps: [
      'Usahakan tidur cukup 7 sampai 8 jam di jam yang teratur.',
      'Jauhkan layar terang sekitar 30 menit sebelum tidur.',
      'Istirahatkan mata 20 detik setiap menatap layar 20 menit.',
    ],
    organId: 'brain',
  },
  {
    id: 'tip-spine',
    title: 'Lindungi Tulang Belakang dan Lutut',
    category: 'Tulang dan Sendi',
    summary: 'Postur duduk yang pas mencegah nyeri punggung bawah dan sendi.',
    steps: [
      'Posisikan layar sejajar mata agar leher tidak menunduk terus.',
      'Gunakan sandaran punggung bawah saat duduk bekerja.',
      'Lakukan pemanasan ringan sebelum lari atau naik tangga cepat.',
    ],
    organId: 'spine',
  },
];

export const QUICK_FAQS: QuickFaqItem[] = [
  {
    id: 'faq-1',
    question: 'Kenapa pipis bisa jadi kuning tua?',
    answer:
      'Biasanya tanda tubuh kurang minum air. Saat kita minum cukup, ginjal lebih mudah mengencerkan kotoran sehingga warna pipis kembali kuning muda bening.',
    organId: 'kidney',
  },
  {
    id: 'faq-2',
    question: 'Kenapa perut bunyi saat lapar?',
    answer:
      'Otot lambung dan usus tetap bergerak mendorong udara dan cairan meski belum ada makanan masuk. Suara itulah yang sering kita dengar sebagai bunyi keroncongan.',
    organId: 'stomach',
  },
  {
    id: 'faq-3',
    question: 'Kenapa paru kiri lebih kecil dari paru kanan?',
    answer:
      'Karena di sisi kiri dada ada jantung yang ikut menempati ruang. Bentuk paru kiri jadi sedikit ramping dan punya lekukan khusus untuk memberi tempat.',
    organId: 'lungs',
  },
  {
    id: 'faq-4',
    question: 'Apa gunanya bantalan biru di tulang belakang?',
    answer:
      'Bantalan kenyal itu bekerja seperti peredam kejut saat kita berjalan, berlari, atau melompat sehingga antar ruas tulang tidak saling bergesekan.',
    organId: 'spine',
  },
];

export const BLOG_CATEGORIES = [
  'Semua',
  'Jantung dan Napas',
  'Pencernaan',
  'Otak dan Tidur',
  'Tulang dan Sendi',
] as const;

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'blog-intestines',
    title: 'Perjalanan Makanan di Dalam Usus Halus dan Besar',
    category: 'Pencernaan',
    readTime: '3 mnt baca',
    dateLabel: 'Panduan Perut',
    excerpt:
      'Bagaimana makanan berubah menjadi tenaga lewat pipa berliku sepanjang lebih dari 7 meter di dalam perut kita.',
    paragraphs: [
      'Setelah makanan diaduk lembut di lambung, bubur makanan masuk sedikit demi sedikit ke usus halus. Di bagian berliku inilah hampir semua sari makanan seperti karbohidrat, protein, vitamin, dan lemak diserap masuk ke dalam darah.',
      'Uniknya, permukaan dalam usus halus penuh lipatan kecil sehingga luas penyerapannya sangat besar meski ruang perut kita terbatas. Otot dinding usus terus mendorong isi makanan maju dengan gerakan bergelombang tanpa kita sadari.',
      'Begitu sampai di usus besar yang bentuknya membingkai perut seperti huruf U terbalik, sisa makanan yang sudah kehilangan banyak sari mulai diperas airnya. Air tersebut kembali dipakai tubuh, lalu sisanya dipadatkan menuju ujung akhir sampai waktunya ke toilet.',
    ],
    takeaway: 'Perbanyak air putih dan serat dari sayur agar dorongan otot usus selalu lancar.',
    organId: 'intestines',
  },
  {
    id: 'blog-heart',
    title: 'Kenapa Jantung Tidak Pernah Lelah Berdetak?',
    category: 'Jantung dan Napas',
    readTime: '3 mnt baca',
    dateLabel: 'Info Jantung',
    excerpt:
      'Rahasia otot khusus jantung yang bisa memompa puluhan ribu kali sehari sepanjang hidup tanpa istirahat panjang.',
    paragraphs: [
      'Otot jantung berbeda dari otot tangan atau kaki. Di dalam selnya terdapat cadangan energi jauh lebih banyak serta jaringan pembuluh halus yang menempel langsung di luar dinding jantung untuk menyuplai darah segar nonstop.',
      'Setiap kali jantung berdetak, ada jeda sangat singkat di antara detak satu dan berikutnya. Jeda sepersekian detik itulah waktu bagi otot jantung untuk sedikit mengendur dan terisi darah kembali.',
      'Saat kita rutin bergerak aktif seperti jalan cepat atau bersepeda ringan, otot jantung jadi makin kuat sehingga saat duduk santai ia cukup berdetak lebih tenang untuk memompa jumlah darah yang sama.',
    ],
    takeaway: 'Cukup 25 menit jalan santai setiap hari untuk membantu jantung bekerja lebih efisien.',
    organId: 'heart',
  },
  {
    id: 'blog-brain',
    title: 'Apa yang Dilakukan Otak Saat Kita Sedang Tidur?',
    category: 'Otak dan Tidur',
    readTime: '4 mnt baca',
    dateLabel: 'Info Otak',
    excerpt:
      'Walau tubuh diam di kasur, otak justru sibuk bersih-bersih dan merapikan ingatan penting dari seharian penuh.',
    paragraphs: [
      'Banyak orang mengira otak ikut mati saat tidur. Padahal ketika kita terlelap nyenyak, otak sedang menyortir hal-hal yang baru kita pelajari agar tersimpan rapi dan membuang informasi yang tidak perlu.',
      'Selain itu, cairan pelindung otak mengalir lebih lancar saat tidur untuk membantu membersihkan sisa metabolisme yang menumpuk selama kita berpikir dan beraktivitas sejak pagi.',
      'Itulah mengapa kurang tidur sering membuat kepala terasa berat, gampang lupa, dan sulit mengambil keputusan sederhana keesokan harinya.',
    ],
    takeaway: 'Tidur cukup 7 sampai 8 jam adalah perawatan termurah untuk menjaga otak tetap tajam.',
    organId: 'brain',
  },
  {
    id: 'blog-lungs',
    title: 'Cara Tarik Napas Tenang untuk Redakan Lelah',
    category: 'Jantung dan Napas',
    readTime: '2 mnt baca',
    dateLabel: 'Info Napas',
    excerpt:
      'Mengenal kerja diafragma dan paru-paru agar udara segar bisa masuk lebih maksimal saat stres.',
    paragraphs: [
      'Saat terburu-buru atau tegang, kita cenderung bernapas pendek hanya di dada bagian atas. Akibatnya udara segar yang masuk ke bagian bawah paru-paru jadi lebih sedikit.',
      'Coba tarik napas pelan lewat hidung selama 4 hitungan sambil membiarkan perut mengembang lembut. Gerakan itu tandanya otot diafragma di bawah paru turun dan memberi ruang ekstra untuk udara.',
      'Embuskan perlahan selama 6 hitungan. Mengulang cara ini 5 kali saja sudah memberi sinyal tenang ke otak dan membantu detak jantung turun lebih nyaman.',
    ],
    takeaway: 'Tarik napas pelan dengan perut mengembang saat mulai merasa tegang atau penat.',
    organId: 'lungs',
  },
  {
    id: 'blog-kidney',
    title: 'Tanda Sederhana Ginjal Kekurangan Air Putih',
    category: 'Pencernaan',
    readTime: '3 mnt baca',
    dateLabel: 'Info Ginjal',
    excerpt:
      'Ginjal menyaring darah sepanjang waktu. Begini cara mudah membaca sinyal tubuh agar selalu cukup minum.',
    paragraphs: [
      'Sepasang ginjal kecil di punggung bawah menyaring darah berulang kali setiap hari untuk membuang sisa zat berlebih menjadi air pipis. Jika tubuh kekurangan air, cairan saringan ini menjadi lebih pekat.',
      'Tanda paling gampang diamati adalah warna pipis. Kuning muda jernih menandakan tubuh cukup cairan, sedangkan kuning pekat disertai bau tajam berarti sudah waktunya minum air putih lagi.',
      'Minum sedikit tapi sering sepanjang hari jauh lebih nyaman bagi ginjal dibandingkan langsung menenggak banyak air sekaligus saat sudah sangat haus.',
    ],
    takeaway: 'Simpan botol air di dekat tempat belajar atau kerja supaya mudah diingat.',
    organId: 'kidney',
  },
  {
    id: 'blog-knee',
    title: 'Kenapa Lutut dan Punggung Mudah Pegal Saat Duduk?',
    category: 'Tulang dan Sendi',
    readTime: '3 mnt baca',
    dateLabel: 'Info Sendi',
    excerpt:
      'Sendi dan bantalan tulang belakang butuh gerakan kecil supaya pelumas alaminya tetap mengalir lancar.',
    paragraphs: [
      'Di dalam sendi lutut dan sela tulang belakang terdapat bantalan lunak serta cairan pelicin alami. Cairan ini justru paling lancar tersebar ketika sendi sesekali bergerak menekuk dan melurus.',
      'Kalau kita duduk terlalu lama dalam satu posisi kaku, otot sekitar punggung bawah menegang dan beban tubuh bertumpu terus di titik tulang yang sama.',
      'Berdiri sebentar, berjalan mengambil minum, atau memutar bahu selama satu menit tiap satu jam sudah sangat membantu sendi tetap lentur dan bebas pegal.',
    ],
    takeaway: 'Pasang jeda gerak singkat setiap 60 menit saat sedang lama di depan meja.',
    organId: 'knee',
  },
];
