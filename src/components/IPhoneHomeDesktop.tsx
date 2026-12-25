import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  ORGAN_CATEGORIES,
  ORGANS_LIST,
  getOrganMeta,
  type OrganCategory,
  type OrganId,
} from '../scene/organsData';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  HEALTH_TIPS,
  MEDICAL_NORMAL_NUMBERS,
  QUICK_FAQS,
  type BlogArticle,
} from './healthContent';
import { ORGAN_ICON_SURFACE, ORGAN_SHORT_LABEL } from './organIcons';
import { OrganRealisticIcon } from './OrganRealisticIcon';
import { MochiMascot3D } from './MochiMascot3D';
import dockOrganImg from '../assets/images/dock_icon_organ_1798200339704.jpg';
import dockInfoImg from '../assets/images/dock_icon_info_1798200337631.jpg';
import dockBlogImg from '../assets/images/dock_icon_blog_1798200340948.jpg';

const MOCHI_TIPS = [
  'Halo! Aku Mochi. Ketuk aku ya kalau mau tahu fakta seru badanmu!',
  'Jantungmu berdetak sekitar 100 ribu kali setiap hari tanpa libur.',
  'Paru-paru kanan punya 3 bagian, sedangkan kiri 2 supaya jantung muat.',
  'Otak cuma 2 persen dari berat badan, tapi pakai banyak energi untuk berpikir.',
  'Jangan lupa minum air putih supaya ginjalmu senang menyaring darah.',
  'Ketuk organ mana saja, nanti muncul tanda panah yang menjelaskan bagiannya!',
];

type HomeTab = 'organ' | 'info' | 'blog';

interface IPhoneHomeDesktopProps {
  onOpenOrgan: (id: OrganId) => void;
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatClock(now: Date) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDate(now: Date) {
  return `${HARI[now.getDay()]}, ${now.getDate()} ${BULAN[now.getMonth()]}`;
}

export function IPhoneHomeDesktop({ onOpenOrgan }: IPhoneHomeDesktopProps) {
  const [now, setNow] = useState(() => new Date());
  const [tab, setTab] = useState<HomeTab>('organ');
  const [category, setCategory] = useState<OrganCategory>('Semua');
  const [query, setQuery] = useState('');
  const [blogCategory, setBlogCategory] =
    useState<(typeof BLOG_CATEGORIES)[number]>('Semua');
  const [readingArticle, setReadingArticle] = useState<BlogArticle | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(QUICK_FAQS[0].id);
  const [mochiTipIdx, setMochiTipIdx] = useState(0);

  const handleTapMochi = () => {
    setMochiTipIdx((prev) => (prev + 1) % MOCHI_TIPS.length);
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const visibleOrgans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORGANS_LIST.filter((o) => {
      const catOk = category === 'Semua' || o.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        ORGAN_SHORT_LABEL[o.id].toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const visibleArticles = useMemo(() => {
    if (blogCategory === 'Semua') return BLOG_ARTICLES;
    return BLOG_ARTICLES.filter((a) => a.category === blogCategory);
  }, [blogCategory]);

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-white select-none"
      style={{
        background:
          'radial-gradient(125% 95% at 16% 8%, #4780b6 0%, #22466d 42%, #11243b 82%, #0c1b2c 100%)',
      }}
    >
      {/* Clean iPhone-style top bar */}
      <header className="flex shrink-0 items-center justify-between px-5 pt-[max(12px,env(safe-area-inset-top))] pb-2 text-[13px] font-semibold tracking-tight text-white/95 sm:px-8">
        <span className="font-sans tabular-nums">{formatClock(now)}</span>
        <span className="font-display text-[13px] font-semibold text-white">
          Atlas Tubuh
        </span>
        <span className="font-sans text-[12px] font-medium text-sky-100/80">
          {tab === 'organ' ? 'Jelajah 3D' : tab === 'info' ? 'Info Medis' : 'Blog'}
        </span>
      </header>

      {/* Main scrollable content with generous bottom space so tab bar never overlaps */}
      <main className="no-scrollbar flex-1 overflow-y-auto px-4 pb-36 sm:px-8 sm:pb-40">
        <div className="mx-auto max-w-4xl pt-2 sm:pt-4">
          <AnimatePresence mode="wait">
          {tab === 'organ' && (
            <motion.div
              key="tab-organ"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Hero Widget row: Interactive 3D Mochi Mascot + Featured Heart */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                <div className="relative grid grid-cols-[1fr_132px] items-center gap-2 overflow-hidden rounded-[28px] border border-white/22 bg-white/14 p-4 pr-2 backdrop-blur-xl sm:grid-cols-[1fr_168px] sm:p-5 sm:pr-3">
                  <div className="min-w-0">
                    <p className="font-sans text-[11.5px] font-medium text-sky-100/85">
                      {formatDate(now)}
                    </p>
                    <p className="font-display mt-0.5 text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-[38px]">
                      {formatClock(now)}
                    </p>

                    <AnimatePresence mode="wait">
                      <motion.button
                        key={mochiTipIdx}
                        type="button"
                        onClick={handleTapMochi}
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className="mt-2.5 block w-full rounded-[16px] border border-white/22 bg-white/14 px-3 py-2 text-left font-sans text-[12px] leading-snug text-white transition hover:bg-white/20"
                      >
                        {MOCHI_TIPS[mochiTipIdx]}
                      </motion.button>
                    </AnimatePresence>
                    <p className="mt-1.5 font-sans text-[10.5px] text-sky-100/75">
                      Ketuk Mochi untuk fakta baru
                    </p>
                  </div>

                  <MochiMascot3D
                    onTap={handleTapMochi}
                    className="h-[158px] w-[136px] sm:h-[184px] sm:w-[172px]"
                  />
                </div>

                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  onClick={() => onOpenOrgan('heart')}
                  className="group flex flex-col justify-between rounded-[28px] border border-white/24 bg-white/16 p-5 text-left backdrop-blur-xl transition hover:bg-white/22"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] border border-white/30 bg-gradient-to-br ${ORGAN_ICON_SURFACE.heart} shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_10px_20px_rgba(6,18,32,0.3)] transition-transform duration-150 group-hover:scale-105`}
                    >
                      <OrganRealisticIcon id="heart" alt="Jantung 3D" className="h-11 w-11" />
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-display text-[12px] font-semibold text-[#12304f] transition group-hover:bg-sky-50">
                      Buka 3D
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="mt-5">
                    <p className="font-display text-xl font-semibold leading-tight text-white">
                      Jantung Berdetak Langsung
                    </p>
                    <p className="mt-1 font-sans text-[12.5px] text-sky-100/85">
                      Putar 360 derajat, lihat aliran darah, dan dengarkan suara detaknya
                    </p>
                  </div>
                </motion.button>
              </div>

              {/* Search & Category Pills */}
              <div className="mt-5">
                <label className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-sky-100/75" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama organ atau fungsinya..."
                    className="w-full rounded-full border border-white/18 bg-white/12 py-2.5 pr-4 pl-10 font-sans text-[13px] text-white placeholder-sky-100/65 backdrop-blur-xl outline-none transition focus:border-sky-200/50 focus:bg-white/18"
                  />
                </label>

                <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
                  {ORGAN_CATEGORIES.map((cat) => {
                    const active = cat === category;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 font-sans text-[12px] font-medium transition active:scale-95 ${
                          active
                            ? 'bg-white text-[#12304f] shadow-sm'
                            : 'border border-white/16 bg-white/10 text-sky-50/90 hover:bg-white/18'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* iPhone Home Screen Squircle Organ Icon Grid with custom 3D-style assets */}
              {visibleOrgans.length === 0 ? (
                <p className="py-14 text-center font-sans text-[13px] text-sky-100/75">
                  Organ tidak ditemukan. Coba ketik kata lain.
                </p>
              ) : (
                <div className="mt-5 grid grid-cols-4 gap-x-3 gap-y-5 sm:gap-x-6 sm:gap-y-6">
                  {visibleOrgans.map((organ, idx) => (
                    <motion.button
                      key={organ.id}
                      type="button"
                      initial={{ opacity: 0, scale: 0.88, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        delay: Math.min(idx * 0.02, 0.24),
                        type: 'spring',
                        stiffness: 420,
                        damping: 26,
                      }}
                      whileHover={{ scale: 1.07, y: -3 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => onOpenOrgan(organ.id)}
                      className="group flex flex-col items-center gap-1.5 text-center outline-none"
                    >
                      <span
                        className={`flex h-[62px] w-[62px] items-center justify-center overflow-hidden rounded-[19px] border border-white/30 bg-gradient-to-br ${ORGAN_ICON_SURFACE[organ.id]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_10px_22px_rgba(6,18,32,0.3)] sm:h-[72px] sm:w-[72px] sm:rounded-[22px]`}
                      >
                        <OrganRealisticIcon
                          id={organ.id}
                          alt={organ.name}
                          className="h-[52px] w-[52px] sm:h-[62px] sm:w-[62px]"
                        />
                      </span>
                      <span className="max-w-[78px] truncate font-display text-[11px] font-medium text-white/95 sm:text-[12px]">
                        {ORGAN_SHORT_LABEL[organ.id]}
                      </span>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {tab === 'info' && (
            <motion.div
              key="tab-info"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Header Banner */}
              <section className="rounded-[28px] border border-white/22 bg-white/14 p-5 backdrop-blur-xl sm:p-6">
                <div className="flex items-center gap-2.5 text-sky-100">
                  <Stethoscope className="h-5 w-5" />
                  <span className="font-display text-[12px] font-semibold">
                    Panduan Ringan Sehari-hari
                  </span>
                </div>
                <h1 className="font-display mt-2 text-2xl font-semibold leading-tight text-white sm:text-[28px]">
                  Info Medis yang Mudah Dipahami
                </h1>
                <p className="mt-1.5 max-w-2xl font-sans text-[13px] leading-relaxed text-sky-50/85">
                  Rangkuman angka normal tubuh, kebiasaan sederhana menjaga organ, dan jawaban cepat pertanyaan seputar badan kita dalam bahasa sehari-hari.
                </p>
              </section>

              {/* Normal Body Numbers */}
              <section>
                <h2 className="font-display mb-3 text-[16px] font-semibold text-white">
                  Angka Normal Tubuh Kita
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {MEDICAL_NORMAL_NUMBERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenOrgan(item.organId)}
                      className="group flex flex-col justify-between rounded-[22px] border border-white/18 bg-white/12 p-4 text-left backdrop-blur-md transition hover:border-white/32 hover:bg-white/18 active:scale-[0.98]"
                    >
                      <div>
                        <p className="font-sans text-[11.5px] font-medium text-sky-100/80">
                          {item.label}
                        </p>
                        <p className="font-display mt-1 text-xl font-semibold text-white">
                          {item.value}
                        </p>
                        <p className="mt-1.5 font-sans text-[12px] leading-relaxed text-sky-50/80">
                          {item.note}
                        </p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 font-display text-[11.5px] font-semibold text-sky-200 group-hover:text-white">
                        Lihat {ORGAN_SHORT_LABEL[item.organId]} 3D
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Daily Healthy Tips */}
              <section>
                <h2 className="font-display mb-3 text-[16px] font-semibold text-white">
                  Kebiasaan Baik untuk Organ Tubuh
                </h2>
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {HEALTH_TIPS.map((tip) => (
                    <article
                      key={tip.id}
                      className="flex flex-col justify-between rounded-[24px] border border-white/18 bg-white/12 p-4 backdrop-blur-md sm:p-5"
                    >
                      <div>
                        <span className="inline-block rounded-full bg-white/14 px-2.5 py-0.5 font-sans text-[11px] font-medium text-sky-100">
                          {tip.category}
                        </span>
                        <h3 className="font-display mt-2.5 text-[16px] font-semibold text-white">
                          {tip.title}
                        </h3>
                        <p className="mt-1 font-sans text-[12.5px] leading-relaxed text-sky-50/82">
                          {tip.summary}
                        </p>
                        <ul className="mt-3 space-y-2">
                          {tip.steps.map((step) => (
                            <li
                              key={step}
                              className="flex items-start gap-2 font-sans text-[12.5px] leading-snug text-white/92"
                            >
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-200" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenOrgan(tip.organId)}
                        className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-display text-[12px] font-semibold text-[#12304f] transition hover:bg-sky-50 active:scale-95"
                      >
                        Buka {getOrganMeta(tip.organId).name} 3D
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  ))}
                </div>
              </section>

              {/* Quick FAQ */}
              <section>
                <h2 className="font-display mb-3 flex items-center gap-2 text-[16px] font-semibold text-white">
                  <HelpCircle className="h-4 w-4 text-sky-200" />
                  Tanya Jawab Singkat
                </h2>
                <div className="space-y-2.5">
                  {QUICK_FAQS.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className="rounded-[20px] border border-white/18 bg-white/12 px-4 py-3 backdrop-blur-md"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                          className="flex w-full items-center justify-between gap-3 text-left"
                        >
                          <span className="font-display text-[13.5px] font-semibold text-white">
                            {faq.question}
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 text-sky-200 transition-transform ${
                              isOpen ? 'rotate-90' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="mt-2.5 border-t border-white/12 pt-2.5">
                            <p className="font-sans text-[12.5px] leading-relaxed text-sky-50/90">
                              {faq.answer}
                            </p>
                            <button
                              type="button"
                              onClick={() => onOpenOrgan(faq.organId)}
                              className="mt-2 inline-flex items-center gap-1 font-display text-[11.5px] font-semibold text-sky-200 hover:text-white"
                            >
                              Cek langsung di {ORGAN_SHORT_LABEL[faq.organId]} 3D
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {tab === 'blog' && (
            <motion.div
              key="tab-blog"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-5"
            >
              {/* Blog Header */}
              <section className="rounded-[28px] border border-white/22 bg-white/14 p-5 backdrop-blur-xl sm:p-6">
                <div className="flex items-center gap-2 text-sky-100">
                  <BookOpen className="h-5 w-5" />
                  <span className="font-display text-[12px] font-semibold">
                    Bacaan Santai Tubuh Manusia
                  </span>
                </div>
                <h1 className="font-display mt-2 text-2xl font-semibold leading-tight text-white sm:text-[28px]">
                  Blog Kesehatan & Cerita Organ
                </h1>
                <p className="mt-1.5 max-w-2xl font-sans text-[13px] leading-relaxed text-sky-50/85">
                  Artikel pendek yang gampang dibaca kapan saja untuk mengenal cara kerja badan kita sendiri.
                </p>

                <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
                  {BLOG_CATEGORIES.map((cat) => {
                    const active = blogCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBlogCategory(cat)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 font-sans text-[12px] font-medium transition active:scale-95 ${
                          active
                            ? 'bg-white text-[#12304f] shadow-sm'
                            : 'border border-white/18 bg-white/10 text-sky-50/90 hover:bg-white/18'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Blog Cards Grid */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {visibleArticles.map((article) => (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => setReadingArticle(article)}
                    className="group flex flex-col justify-between rounded-[24px] border border-white/18 bg-white/12 p-5 text-left backdrop-blur-md transition hover:border-white/34 hover:bg-white/18 active:scale-[0.985]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-white/14 px-2.5 py-0.5 font-sans text-[11px] font-medium text-sky-100">
                          {article.category}
                        </span>
                        <span className="inline-flex items-center gap-1 font-sans text-[11px] text-sky-100/75">
                          <Clock className="h-3 w-3" />
                          {article.readTime}
                        </span>
                      </div>
                      <h2 className="font-display mt-3 text-[17px] font-semibold leading-snug text-white">
                        {article.title}
                      </h2>
                      <p className="mt-1.5 font-sans text-[12.5px] leading-relaxed text-sky-50/82">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3">
                      <span className="font-sans text-[11.5px] text-sky-200/85">
                        {article.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 font-display text-[12px] font-semibold text-white">
                        Baca artikel
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </main>

      {/* iPhone Home Screen Squircle Dock with photorealistic 3D app icons */}
      <nav
        aria-label="Navigasi utama"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-4 pb-[max(10px,env(safe-area-inset-bottom))]"
      >
        <div className="pointer-events-auto flex items-center gap-5 rounded-[28px] border border-white/24 bg-[#122a45]/92 px-5 py-2.5 shadow-[0_14px_34px_rgba(4,12,24,0.48)] backdrop-blur-2xl sm:gap-7 sm:px-7">
          {(
            [
              { id: 'organ', label: 'Organ', src: dockOrganImg, alt: 'Menu Organ 3D' },
              { id: 'info', label: 'Info Medis', src: dockInfoImg, alt: 'Menu Info Medis' },
              { id: 'blog', label: 'Blog', src: dockBlogImg, alt: 'Menu Blog Kesehatan' },
            ] as const
          ).map(({ id, label, src, alt }) => {
            const active = tab === id;
            return (
              <motion.button
                key={id}
                type="button"
                whileHover={{ scale: 1.07, y: -2 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                onClick={() => setTab(id)}
                className="group relative flex flex-col items-center gap-1 outline-none"
              >
                <span className="relative h-12 w-12 sm:h-[54px] sm:w-[54px]">
                  <span
                    className={`block h-full w-full overflow-hidden rounded-[16px] sm:rounded-[18px] ${
                      active
                        ? 'shadow-[0_10px_22px_rgba(6,18,32,0.42)]'
                        : 'border border-white/22 opacity-88 shadow-[0_6px_14px_rgba(6,18,32,0.28)] group-hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={alt}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="h-full w-full scale-[1.12] object-cover"
                    />
                  </span>
                  {active && (
                    <motion.span
                      layoutId="dock-active-ring"
                      transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                      className="pointer-events-none absolute -inset-[2.5px] rounded-[18px] border-2 border-white sm:rounded-[20px]"
                    />
                  )}
                </span>
                <span
                  className={`font-display text-[10.5px] leading-none transition sm:text-[11px] ${
                    active
                      ? 'font-semibold text-white'
                      : 'font-medium text-sky-100/80 group-hover:text-white'
                  }`}
                >
                  {label}
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-2 h-1 w-28 rounded-full bg-white/40" aria-hidden="true" />
      </nav>

      {/* Full Responsive Blog Article Reader Sheet */}
      {readingArticle && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#091524]/72 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={readingArticle.title}
          onClick={() => setReadingArticle(null)}
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[30px] border border-white/24 bg-[#142e4b] text-white shadow-2xl sm:rounded-[30px]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/14 px-5 py-4 sm:px-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-sky-200/85">
                  <span className="rounded-full bg-white/14 px-2.5 py-0.5 font-medium text-white">
                    {readingArticle.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {readingArticle.readTime}
                  </span>
                </div>
                <h2 className="font-display mt-2 text-lg font-semibold leading-snug text-white sm:text-xl">
                  {readingArticle.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                aria-label="Tutup artikel"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/14 text-sky-100 transition hover:bg-white/24 hover:text-white active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              {readingArticle.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="font-sans text-[14px] leading-relaxed text-sky-50/92"
                >
                  {p}
                </p>
              ))}

              <div className="rounded-[18px] border border-white/16 bg-white/10 p-4">
                <p className="font-display text-[12px] font-semibold text-sky-200">
                  Inti Sederhananya
                </p>
                <p className="mt-1 font-sans text-[13px] leading-relaxed text-white">
                  {readingArticle.takeaway}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/14 px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  const target = readingArticle.organId;
                  setReadingArticle(null);
                  onOpenOrgan(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-display text-[12.5px] font-semibold text-[#12304f] transition hover:bg-sky-50 active:scale-95"
              >
                Lihat {getOrganMeta(readingArticle.organId).name} 3D
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="rounded-full border border-white/20 bg-white/10 px-4 py-2 font-display text-[12.5px] font-semibold text-white transition hover:bg-white/18 active:scale-95"
              >
                Tutup
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
