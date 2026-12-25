import { X } from 'lucide-react';
import type { OrganMeta } from '../scene/organsData';
import { ORGAN_ICON_SURFACE } from './organIcons';
import { OrganRealisticIcon } from './OrganRealisticIcon';

interface OrganInfoPanelProps {
  organ: OrganMeta;
  onClose: () => void;
}

export function OrganInfoPanel({ organ, onClose }: OrganInfoPanelProps) {

  return (
    <section
      className="no-scrollbar pointer-events-auto max-h-[30dvh] w-full overflow-y-auto rounded-[22px] border border-white/22 bg-[#16304d]/94 p-3 text-white shadow-[0_18px_44px_rgba(6,18,32,0.42)] sm:max-h-none sm:max-w-[330px] sm:overflow-visible sm:rounded-[26px] sm:p-4"
      aria-label={`Penjelasan ${organ.name}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[15px] border border-white/25 bg-gradient-to-br ${ORGAN_ICON_SURFACE[organ.id]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_6px_14px_rgba(6,18,32,0.3)]`}
          >
            <OrganRealisticIcon id={organ.id} alt={organ.name} className="h-9 w-9" />
          </div>
          <div>
            <p className="font-sans text-[11px] font-medium text-sky-200/85">
              Organ {organ.index} dari 16
            </p>
            <h2 className="font-display text-[17px] font-semibold leading-tight text-white">
              {organ.name}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup info"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/14 text-sky-100 transition hover:bg-white/24 hover:text-white active:scale-90"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-3 font-sans text-[13px] leading-relaxed text-sky-50/92">
        {organ.description}
      </p>

      <div className="mt-3 rounded-[16px] border border-white/14 bg-white/10 p-3">
        <p className="font-display text-[11px] font-semibold text-sky-200">
          Sedang Bergerak: {organ.simName}
        </p>
        <p className="mt-1 font-sans text-[12px] leading-snug text-sky-50/88">
          {organ.simulationNote}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-[16px] border border-white/14 bg-white/10 px-3 py-2.5">
          <p className="font-sans text-[10px] font-medium text-sky-200/80">
            {organ.keyFactLabel}
          </p>
          <p className="mt-0.5 font-display text-[13px] font-semibold text-white">
            {organ.keyFactValue}
          </p>
        </div>
        <div className="rounded-[16px] border border-white/14 bg-white/10 px-3 py-2.5">
          <p className="font-sans text-[10px] font-medium text-sky-200/80">
            {organ.secondaryFactLabel}
          </p>
          <p className="mt-0.5 font-display text-[13px] font-semibold text-white">
            {organ.secondaryFactValue}
          </p>
        </div>
      </div>

      <p className="mt-2.5 text-center font-sans text-[11px] font-medium text-sky-200/90">
        Ketuk langsung organ 3D untuk memunculkan tanda panah penjelas
      </p>
    </section>
  );
}
