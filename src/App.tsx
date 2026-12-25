import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Eye,
  EyeOff,
  Info,
  MousePointerClick,
  RotateCcw,
} from 'lucide-react';
import { AtlasDock } from './components/AtlasDock';
import { IPhoneHomeDesktop } from './components/IPhoneHomeDesktop';
import {
  OrganCalloutOverlay,
  type OrganCalloutHandle,
} from './components/OrganCalloutOverlay';
import { OrganInfoPanel } from './components/OrganInfoPanel';
import { OrganSelectorDrawer } from './components/OrganSelectorDrawer';
import { PartInfoCard } from './components/PartInfoCard';
import { ORGAN_ICON_SURFACE, ORGAN_SHORT_LABEL } from './components/organIcons';
import { OrganRealisticIcon } from './components/OrganRealisticIcon';
import { AtlasEngine } from './scene/AtlasEngine';
import { HeartbeatAudio } from './scene/heartbeatAudio';
import { getOrganParts, type OrganPartInfo } from './scene/organPartsData';
import { getOrganMeta, ORGANS_LIST, type OrganId } from './scene/organsData';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AtlasEngine | null>(null);
  const audioRef = useRef<HeartbeatAudio | null>(null);
  const calloutRef = useRef<OrganCalloutHandle | null>(null);
  const ecgSampleRef = useRef<number>(0);

  const [screen, setScreen] = useState<'home' | 'viewer'>('home');
  const [organId, setOrganId] = useState<OrganId>('heart');
  const [playing, setPlaying] = useState(true);
  const [simValue, setSimValue] = useState<number>(() => getOrganMeta('heart').simDefault);
  const [transparency, setTransparency] = useState(0);
  const [showFlow, setShowFlow] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showCoronary, setShowCoronary] = useState(true);
  const [soundOn, setSoundOn] = useState(false);

  const [selectorOpen, setSelectorOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true,
  );
  const [dockExpanded, setDockExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : false,
  );
  const [hudHidden, setHudHidden] = useState(false);
  const [selectedPart, setSelectedPart] = useState<OrganPartInfo | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeOrgan = getOrganMeta(organId);
  const organParts = useMemo(() => getOrganParts(organId), [organId]);
  const selectedPartIndex = selectedPart
    ? Math.max(0, organParts.findIndex((p) => p.id === selectedPart.id))
    : 0;
  const simDisplay =
    activeOrgan.simStep < 1 ? simValue.toFixed(1) : String(Math.round(simValue));

  // Mount Three.js engine only when viewing an organ so the iPhone desktop stays ultra-smooth
  useEffect(() => {
    if (screen !== 'viewer') return;
    const container = containerRef.current;
    if (!container) return;

    const audio = new HeartbeatAudio();
    audioRef.current = audio;

    const meta = getOrganMeta(organId);
    const engine = new AtlasEngine(container, organId, {
      onSelectHeartPart: () => {
        // Heart clicks also trigger onSelectOrganPart for unified arrow callouts
      },
      onSelectOrganPart: (part) => {
        setSelectedPart(part);
        if (part) {
          audio.playSelectTick();
          if (window.innerWidth < 640) setDockExpanded(false);
        }
      },
      onProjectPins: (pins, width, height) => {
        calloutRef.current?.updatePins(pins, width, height);
      },
      onBeatPhase: (beat) => {
        if (beat === 'lub') audio.playLub();
        else audio.playDub();
      },
      onEcgSample: (val) => {
        ecgSampleRef.current = val;
      },
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    engine.setSimValue(meta.simDefault);
    engine.setTransparency(organId === 'bladder' ? 0.25 : 0);
    engine.setShowFlow(true);
    engine.setShowCoronary(showCoronary);
    engine.setPlaying(playing);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
    // Mount cleanly on screen transition; organ switches reuse loadOrgan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const handleOpenFromHome = useCallback((nextId: OrganId) => {
    const meta = getOrganMeta(nextId);
    setOrganId(nextId);
    setSimValue(meta.simDefault);
    setTransparency(nextId === 'bladder' ? 0.25 : 0);
    setShowFlow(true);
    setPlaying(true);
    setSelectedPart(null);
    setHudHidden(false);
    setContextLost(false);
    setScreen('viewer');
  }, []);

  const handleSelectOrgan = useCallback((nextId: OrganId) => {
    const meta = getOrganMeta(nextId);
    setOrganId(nextId);
    setSimValue(meta.simDefault);
    setTransparency(nextId === 'bladder' ? 0.25 : 0);
    setShowFlow(true);
    setSelectedPart(null);
    engineRef.current?.loadOrgan(nextId);
    engineRef.current?.setTransparency(nextId === 'bladder' ? 0.25 : 0);
    engineRef.current?.setShowFlow(true);
  }, []);

  const handlePrevOrgan = useCallback(() => {
    const idx = ORGANS_LIST.findIndex((o) => o.id === organId);
    const prevIdx = (idx - 1 + ORGANS_LIST.length) % ORGANS_LIST.length;
    handleSelectOrgan(ORGANS_LIST[prevIdx].id);
  }, [organId, handleSelectOrgan]);

  const handleNextOrgan = useCallback(() => {
    const idx = ORGANS_LIST.findIndex((o) => o.id === organId);
    const nextIdx = (idx + 1) % ORGANS_LIST.length;
    handleSelectOrgan(ORGANS_LIST[nextIdx].id);
  }, [organId, handleSelectOrgan]);

  const handleSelectPart = useCallback((part: OrganPartInfo) => {
    setSelectedPart(part);
    if (window.innerWidth < 640) setDockExpanded(false);
    engineRef.current?.selectOrganPart(part);
  }, []);

  const handleClosePart = useCallback(() => {
    setSelectedPart(null);
    engineRef.current?.selectOrganPart(null);
  }, []);

  const handlePrevPart = useCallback(() => {
    if (!organParts.length) return;
    const prev = organParts[(selectedPartIndex - 1 + organParts.length) % organParts.length];
    handleSelectPart(prev);
  }, [organParts, selectedPartIndex, handleSelectPart]);

  const handleNextPart = useCallback(() => {
    if (!organParts.length) return;
    const next = organParts[(selectedPartIndex + 1) % organParts.length];
    handleSelectPart(next);
  }, [organParts, selectedPartIndex, handleSelectPart]);

  const handleTogglePlay = useCallback(() => {
    setPlaying((prev) => {
      const next = !prev;
      engineRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const handleChangeSimValue = useCallback((val: number) => {
    setSimValue(val);
    engineRef.current?.setSimValue(val);
  }, []);

  const handleChangeTransparency = useCallback((val: number) => {
    setTransparency(val);
    engineRef.current?.setTransparency(val);
  }, []);

  const handleToggleFlow = useCallback(() => {
    setShowFlow((prev) => {
      const next = !prev;
      engineRef.current?.setShowFlow(next);
      return next;
    });
  }, []);

  const handleToggleLabels = useCallback(() => {
    setShowLabels((prev) => !prev);
  }, []);

  const handleToggleCoronary = useCallback(() => {
    setShowCoronary((prev) => {
      const next = !prev;
      engineRef.current?.setShowCoronary(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = audioRef.current?.toggle() ?? false;
    setSoundOn(next);
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCamera();
  }, []);

  useEffect(() => {
    if (screen !== 'viewer') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetCamera();
      } else if (e.key === 'h' || e.key === 'H') {
        setHudHidden((v) => !v);
      } else if (e.key === 'l' || e.key === 'L') {
        setShowLabels((v) => !v);
      } else if (e.key === 'o' || e.key === 'O') {
        setSelectorOpen((v) => !v);
      } else if (e.key === 'ArrowLeft') {
        handlePrevOrgan();
      } else if (e.key === 'ArrowRight') {
        handleNextOrgan();
      } else if (e.key === 'Escape') {
        setSelectorOpen(false);
        handleClosePart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleTogglePlay, handleResetCamera, handlePrevOrgan, handleNextOrgan, handleClosePart]);

  if (screen === 'home') {
    return <IPhoneHomeDesktop onOpenOrgan={handleOpenFromHome} />;
  }

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#18304b] select-none">
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        aria-label={`Tampilan 3D ${activeOrgan.name}`}
      />

      {/* Live 3D-to-2D arrow callouts and pill labels */}
      {!hudHidden && (
        <OrganCalloutOverlay
          ref={calloutRef}
          parts={organParts}
          showAll={showLabels}
          selectedPartId={selectedPart?.id ?? null}
          onSelectPart={handleSelectPart}
        />
      )}

      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#12263d]/95 px-6 text-center">
          <p className="font-display text-lg font-semibold text-white">
            Tampilan 3D berhenti sebentar
          </p>
          <p className="mt-2 max-w-sm text-xs text-sky-100/80">
            Muat ulang halaman kalau gambar belum muncul lagi.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 font-display text-xs font-semibold text-[#12304f] hover:bg-sky-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
        </div>
      )}

      {!hudHidden && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 sm:pt-4">
          {/* Left: iOS Back to Home Desktop button */}
          <div className="pointer-events-auto flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => {
                setSelectorOpen(false);
                setSelectedPart(null);
                setScreen('home');
              }}
              aria-label="Kembali ke beranda"
              className="flex h-9 items-center gap-0.5 rounded-full border border-white/22 bg-[#16304d]/92 pr-3 pl-2 font-display text-[12px] font-semibold text-white shadow-[0_8px_20px_rgba(6,18,32,0.3)] transition hover:bg-[#1d3e62] active:scale-95"
            >
              <ChevronLeft className="h-4 w-4 text-sky-200" />
              <span className="hidden sm:inline">Beranda</span>
            </button>
          </div>

          {/* Center: iPhone Dynamic Island Capsule */}
          <button
            type="button"
            onClick={() => setSelectorOpen(true)}
            aria-label={`Organ aktif ${activeOrgan.name}, ketuk untuk ganti`}
            className="pointer-events-auto flex min-w-0 max-w-[205px] items-center gap-2 rounded-full border border-white/22 bg-[#0d1f33]/94 py-1 pr-2.5 pl-1 text-left shadow-[0_12px_28px_rgba(4,12,24,0.46)] transition hover:border-white/35 active:scale-95 sm:max-w-[340px] sm:gap-2.5 sm:py-1.5 sm:pr-3.5 sm:pl-1.5"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[9px] border border-white/28 bg-gradient-to-br ${ORGAN_ICON_SURFACE[activeOrgan.id]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] sm:h-8 sm:w-8 sm:rounded-[11px]`}
            >
              <OrganRealisticIcon id={activeOrgan.id} alt={activeOrgan.name} className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[12px] font-semibold leading-tight text-white sm:text-[13px]">
                <span className="sm:hidden">{ORGAN_SHORT_LABEL[activeOrgan.id]}</span>
                <span className="hidden sm:inline">{activeOrgan.name}</span>
              </span>
              <span className="hidden truncate font-sans text-[10px] font-medium text-sky-200/80 sm:block">
                {activeOrgan.simName}
              </span>
            </span>
            <span className="hidden shrink-0 rounded-full bg-white/14 px-2 py-0.5 font-sans text-[10.5px] font-semibold text-sky-100 tabular-nums sm:inline sm:text-[11px]">
              {simDisplay} {activeOrgan.simUnit}
            </span>
          </button>

          {/* Right: iOS action buttons including Panah label toggle */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleLabels}
              aria-label={showLabels ? 'Sembunyikan semua tanda panah' : 'Tampilkan semua tanda panah'}
              title="Tampilkan panah bagian organ"
              className={`flex h-9 items-center gap-1 rounded-full border px-2.5 font-display text-[12px] font-semibold shadow-[0_8px_20px_rgba(6,18,32,0.3)] transition active:scale-95 sm:px-3 ${
                showLabels
                  ? 'border-white/40 bg-white text-[#12304f]'
                  : 'border-white/22 bg-[#16304d]/92 text-white hover:bg-[#1d3e62]'
              }`}
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Panah</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedPart(null);
                setInfoOpen((v) => {
                  const next = !v;
                  if (next && window.innerWidth < 640) setDockExpanded(false);
                  return next;
                });
              }}
              aria-label="Lihat penjelasan organ"
              title="Info organ"
              className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(6,18,32,0.3)] transition active:scale-90 ${
                infoOpen
                  ? 'border-white/35 bg-white text-[#12304f]'
                  : 'border-white/22 bg-[#16304d]/92 text-sky-100 hover:bg-[#1d3e62] hover:text-white'
              }`}
            >
              <Info className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setHudHidden(true)}
              title="Sembunyikan tombol (H)"
              aria-label="Sembunyikan tombol"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/22 bg-[#16304d]/92 text-sky-100 shadow-[0_8px_20px_rgba(6,18,32,0.3)] transition hover:bg-[#1d3e62] hover:text-white active:scale-90 sm:flex"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>
      )}

      {hudHidden && (
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          aria-label="Tampilkan tombol"
          className="fixed top-[max(12px,env(safe-area-inset-top))] right-3 z-30 flex h-9 items-center gap-1.5 rounded-full border border-white/22 bg-[#16304d]/92 px-3.5 font-display text-[12px] font-semibold text-white shadow-[0_8px_20px_rgba(6,18,32,0.3)] transition hover:bg-[#1d3e62] active:scale-95 sm:top-4 sm:right-6"
        >
          <Eye className="h-3.5 w-3.5 text-sky-200" />
          Tampilkan
        </button>
      )}

      {/* Desktop / Tablet: top-right floating info & part cards */}
      {!hudHidden && selectedPart && (
        <div className="pointer-events-none fixed top-[74px] right-6 z-20 hidden sm:flex sm:justify-end">
          <PartInfoCard
            part={selectedPart}
            index={selectedPartIndex}
            total={organParts.length}
            onPrev={handlePrevPart}
            onNext={handleNextPart}
            onClose={handleClosePart}
          />
        </div>
      )}

      {!hudHidden && !selectedPart && infoOpen && (
        <div className="pointer-events-none fixed top-[74px] right-6 z-10 hidden sm:flex sm:justify-end">
          <OrganInfoPanel organ={activeOrgan} onClose={() => setInfoOpen(false)} />
        </div>
      )}

      {!hudHidden && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 px-3 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-3.5">
          {/* Mobile: compact info / part card sits neatly BELOW the 3D organ and RIGHT ABOVE the dock */}
          {selectedPart && (
            <div className="w-full max-w-[440px] sm:hidden">
              <PartInfoCard
                part={selectedPart}
                index={selectedPartIndex}
                total={organParts.length}
                onPrev={handlePrevPart}
                onNext={handleNextPart}
                onClose={handleClosePart}
              />
            </div>
          )}

          {!selectedPart && infoOpen && (
            <div className="w-full max-w-[440px] sm:hidden">
              <OrganInfoPanel organ={activeOrgan} onClose={() => setInfoOpen(false)} />
            </div>
          )}

          <AtlasDock
            organ={activeOrgan}
            totalOrgans={ORGANS_LIST.length}
            expanded={dockExpanded}
            onToggleExpand={() => setDockExpanded((v) => !v)}
            playing={playing}
            onTogglePlay={handleTogglePlay}
            simValue={simValue}
            onChangeSimValue={handleChangeSimValue}
            transparency={transparency}
            onChangeTransparency={handleChangeTransparency}
            showFlow={showFlow}
            onToggleFlow={handleToggleFlow}
            showLabels={showLabels}
            onToggleLabels={handleToggleLabels}
            showCoronary={showCoronary}
            onToggleCoronary={handleToggleCoronary}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
            onResetCamera={handleResetCamera}
            onOpenSelector={() => setSelectorOpen(true)}
            onPrevOrgan={handlePrevOrgan}
            onNextOrgan={handleNextOrgan}
            ecgSampleRef={ecgSampleRef}
          />
        </div>
      )}

      <OrganSelectorDrawer
        open={selectorOpen}
        activeOrganId={organId}
        onSelect={handleSelectOrgan}
        onClose={() => setSelectorOpen(false)}
      />
    </main>
  );
}
