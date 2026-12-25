import type { MutableRefObject } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Gauge,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { OrganMeta } from '../scene/organsData';
import { EcgMonitor } from './EcgMonitor';
import { ORGAN_ICON_SURFACE, ORGAN_SHORT_LABEL } from './organIcons';
import { OrganRealisticIcon } from './OrganRealisticIcon';

interface AtlasDockProps {
  organ: OrganMeta;
  totalOrgans: number;
  expanded: boolean;
  onToggleExpand: () => void;
  playing: boolean;
  onTogglePlay: () => void;
  simValue: number;
  onChangeSimValue: (v: number) => void;
  transparency: number;
  onChangeTransparency: (v: number) => void;
  showFlow: boolean;
  onToggleFlow: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  showCoronary: boolean;
  onToggleCoronary: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onResetCamera: () => void;
  onOpenSelector: () => void;
  onPrevOrgan: () => void;
  onNextOrgan: () => void;
  ecgSampleRef: MutableRefObject<number>;
}

export function AtlasDock({
  organ,
  totalOrgans,
  expanded,
  onToggleExpand,
  playing,
  onTogglePlay,
  simValue,
  onChangeSimValue,
  transparency,
  onChangeTransparency,
  showFlow,
  onToggleFlow,
  showLabels,
  onToggleLabels,
  showCoronary,
  onToggleCoronary,
  soundOn,
  onToggleSound,
  onResetCamera,
  onOpenSelector,
  onPrevOrgan,
  onNextOrgan,
  ecgSampleRef,
}: AtlasDockProps) {
  const isHeart = organ.id === 'heart';
  const simDisplay =
    organ.simStep < 1 ? simValue.toFixed(1) : String(Math.round(simValue));
  const simPercent = Math.max(
    0,
    Math.min(100, ((simValue - organ.simMin) / Math.max(0.0001, organ.simMax - organ.simMin)) * 100),
  );
  const insidePercent = Math.max(0, Math.min(100, (transparency / 0.85) * 100));

  return (
    <div className="pointer-events-auto flex w-full max-w-[660px] flex-col items-center">
      <div className="w-full rounded-[30px] border border-white/22 bg-[#16304d]/92 text-white shadow-[0_20px_50px_rgba(6,18,32,0.48)]">
        {/* Main iPhone game-dock bar */}
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            {/* Play / Pause primary tactile button */}
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={playing ? 'Jeda gerakan' : 'Mulai gerakan'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md transition active:scale-90 ${
                playing
                  ? 'bg-white text-[#12304f] hover:bg-sky-50'
                  : 'bg-[#6eb3ea] text-[#092038] hover:bg-[#84c2f2]'
              }`}
            >
              {playing ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-current" />
              )}
            </button>

            {/* Previous organ button */}
            <button
              type="button"
              onClick={onPrevOrgan}
              title="Organ sebelumnya"
              aria-label="Organ sebelumnya"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/18 bg-white/10 text-sky-100 transition hover:bg-white/20 hover:text-white active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Current organ stage switcher pill */}
            <button
              type="button"
              onClick={onOpenSelector}
              className="group flex min-w-0 items-center gap-2 rounded-[16px] border border-white/18 bg-white/10 py-1 pr-3 pl-1 text-left transition hover:bg-white/18 active:scale-[0.97]"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border border-white/28 bg-gradient-to-br ${ORGAN_ICON_SURFACE[organ.id]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_4px_8px_rgba(6,18,32,0.26)] transition group-hover:scale-105`}
              >
                <OrganRealisticIcon id={organ.id} alt={organ.name} className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-[12px] font-semibold leading-tight text-white sm:text-[13px]">
                  <span className="sm:hidden">{ORGAN_SHORT_LABEL[organ.id]}</span>
                  <span className="hidden sm:inline">{organ.name}</span>
                </span>
                <span className="block font-sans text-[10px] font-medium text-sky-200/85 tabular-nums">
                  {organ.index} / {totalOrgans}
                </span>
              </span>
            </button>

            {/* Next organ button */}
            <button
              type="button"
              onClick={onNextOrgan}
              title="Organ berikutnya"
              aria-label="Organ berikutnya"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/18 bg-white/10 text-sky-100 transition hover:bg-white/20 hover:text-white active:scale-90"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onResetCamera}
              title="Kembalikan posisi kamera"
              aria-label="Kembalikan posisi kamera"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/18 bg-white/10 text-sky-100 transition hover:bg-white/20 hover:text-white active:scale-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? 'Tutup pengatur' : 'Buka pengatur'}
              className={`flex h-9 items-center gap-1 rounded-full border px-3 font-display text-[11px] font-semibold transition active:scale-95 ${
                expanded
                  ? 'border-white/35 bg-white text-[#12304f]'
                  : 'border-white/20 bg-white/12 text-white hover:bg-white/20'
              }`}
            >
              <span className="hidden sm:inline">{expanded ? 'Tutup' : 'Atur'}</span>
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Expanded iPhone Control Center controls */}
        {expanded && (
          <div className="border-t border-white/14 px-3.5 pt-3.5 pb-4 sm:px-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Control Center capsule slider: Simulation speed */}
              <div className="relative h-12 overflow-hidden rounded-[18px] border border-white/16 bg-[#0d2138]/90">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#5ea5df] to-[#8ac5f0] transition-[width] duration-75"
                  style={{ width: `${simPercent}%` }}
                />
                <div className="pointer-events-none relative z-10 flex h-full items-center justify-between px-3.5">
                  <span className="flex items-center gap-2 font-display text-[12px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(8,20,34,0.65)]">
                    <Gauge className="h-4 w-4 shrink-0" />
                    <span className="truncate">{organ.simLabel}</span>
                  </span>
                  <span className="rounded-full bg-[#0d2138]/60 px-2 py-0.5 font-sans text-[11px] font-semibold text-white tabular-nums">
                    {simDisplay} {organ.simUnit}
                  </span>
                </div>
                <input
                  type="range"
                  min={organ.simMin}
                  max={organ.simMax}
                  step={organ.simStep}
                  value={simValue}
                  onChange={(e) => onChangeSimValue(Number(e.target.value))}
                  aria-label={organ.simLabel}
                  className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0 touch-pan-x"
                />
              </div>

              {/* Control Center capsule slider: Inside cutaway */}
              <div className="relative h-12 overflow-hidden rounded-[18px] border border-white/16 bg-[#0d2138]/90">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#5ea5df] to-[#8ac5f0] transition-[width] duration-75"
                  style={{ width: `${insidePercent}%` }}
                />
                <div className="pointer-events-none relative z-10 flex h-full items-center justify-between px-3.5">
                  <span className="flex items-center gap-2 font-display text-[12px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(8,20,34,0.65)]">
                    <Eye className="h-4 w-4 shrink-0" />
                    <span>Lihat Bagian Dalam</span>
                  </span>
                  <span className="rounded-full bg-[#0d2138]/60 px-2 py-0.5 font-sans text-[11px] font-semibold text-white tabular-nums">
                    {Math.round(insidePercent)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.01}
                  value={transparency}
                  onChange={(e) => onChangeTransparency(Number(e.target.value))}
                  aria-label="Lihat bagian dalam organ"
                  className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0 touch-pan-x"
                />
              </div>
            </div>

            {/* Control Center tactile toggle tiles */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLabels}
                  className={`flex h-9 items-center gap-1.5 rounded-[14px] border px-3.5 font-display text-[11.5px] font-semibold transition active:scale-95 ${
                    showLabels
                      ? 'border-white/35 bg-white text-[#12304f] shadow-sm'
                      : 'border-white/16 bg-white/10 text-sky-100 hover:bg-white/18'
                  }`}
                >
                  <MousePointerClick className="h-3.5 w-3.5" />
                  <span>Panah</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleFlow}
                  className={`flex h-9 items-center gap-1.5 rounded-[14px] border px-3.5 font-display text-[11.5px] font-semibold transition active:scale-95 ${
                    showFlow
                      ? 'border-white/35 bg-white text-[#12304f] shadow-sm'
                      : 'border-white/16 bg-white/10 text-sky-100 hover:bg-white/18'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>Aliran</span>
                </button>

                {isHeart && (
                  <>
                    <button
                      type="button"
                      onClick={onToggleCoronary}
                      className={`flex h-9 items-center rounded-[14px] border px-3.5 font-display text-[11.5px] font-semibold transition active:scale-95 ${
                        showCoronary
                          ? 'border-white/35 bg-white text-[#12304f] shadow-sm'
                          : 'border-white/16 bg-white/10 text-sky-100 hover:bg-white/18'
                      }`}
                    >
                      Pembuluh Luar
                    </button>

                    <button
                      type="button"
                      onClick={onToggleSound}
                      className={`flex h-9 items-center gap-1.5 rounded-[14px] border px-3.5 font-display text-[11.5px] font-semibold transition active:scale-95 ${
                        soundOn
                          ? 'border-white/35 bg-white text-[#12304f] shadow-sm'
                          : 'border-white/16 bg-white/10 text-sky-100 hover:bg-white/18'
                      }`}
                    >
                      {soundOn ? (
                        <Volume2 className="h-3.5 w-3.5" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5" />
                      )}
                      <span>Suara Detak</span>
                    </button>
                  </>
                )}
              </div>

              {isHeart && (
                <div className="hidden w-36 rounded-[14px] border border-white/14 bg-[#0d2138]/85 px-2 py-1 sm:block">
                  <EcgMonitor sampleRef={ecgSampleRef} playing={playing} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Subtle iPhone Home Bar */}
      <div className="mt-2 h-1 w-28 rounded-full bg-white/40" aria-hidden="true" />
    </div>
  );
}
