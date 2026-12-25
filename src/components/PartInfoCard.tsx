import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import type { OrganPartInfo } from '../scene/organPartsData';

interface PartInfoCardProps {
  part: OrganPartInfo;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function PartInfoCard({
  part,
  index,
  total,
  onPrev,
  onNext,
  onClose,
}: PartInfoCardProps) {
  return (
    <aside
      aria-label={`Penjelasan ${part.name}`}
      className="no-scrollbar pointer-events-auto max-h-[32dvh] w-full overflow-y-auto rounded-[22px] border border-white/24 bg-[#16304d]/94 p-3 text-left text-white shadow-[0_18px_44px_rgba(6,18,32,0.46)] sm:max-h-none sm:max-w-[330px] sm:overflow-visible sm:rounded-[26px] sm:p-4"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="font-sans text-[11px] font-medium text-sky-200/85">
            Bagian {index + 1} dari {total} {part.kind}
          </p>
          <h2 className="font-display mt-0.5 text-[17px] font-semibold leading-snug text-white">
            {part.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup info bagian"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/14 text-sky-100 transition hover:bg-white/24 hover:text-white active:scale-90"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 rounded-[16px] border border-white/14 bg-white/10 p-3">
        <p className="font-display text-[10.5px] font-semibold text-sky-200">
          Ini apa?
        </p>
        <p className="mt-0.5 font-sans text-[12.5px] leading-relaxed text-white">
          {part.summary}
        </p>
      </div>

      <div className="mt-2 rounded-[16px] border border-white/14 bg-white/10 p-3">
        <p className="font-display text-[10.5px] font-semibold text-sky-200">
          Gunanya apa?
        </p>
        <p className="mt-0.5 font-sans text-[12.5px] leading-relaxed text-sky-50/92">
          {part.role}
        </p>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[14px] border border-white/14 bg-white/10 px-3 py-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-200" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block truncate font-sans text-[10px] text-sky-200/80">
              {part.factLabel}
            </span>
            <span className="block truncate font-display text-[12px] font-semibold text-white">
              {part.factValue}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Bagian sebelumnya"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/18 bg-white/12 text-white transition hover:bg-white/22 active:scale-90"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Bagian berikutnya"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/18 bg-white/12 text-white transition hover:bg-white/22 active:scale-90"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
