import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ORGAN_CATEGORIES,
  ORGANS_LIST,
  type OrganCategory,
  type OrganId,
} from '../scene/organsData';
import { ORGAN_ICON_SURFACE } from './organIcons';
import { OrganRealisticIcon } from './OrganRealisticIcon';

interface OrganSelectorDrawerProps {
  open: boolean;
  activeOrganId: OrganId;
  onSelect: (id: OrganId) => void;
  onClose: () => void;
}

export function OrganSelectorDrawer({
  open,
  activeOrganId,
  onSelect,
  onClose,
}: OrganSelectorDrawerProps) {
  const [category, setCategory] = useState<OrganCategory>('Semua');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORGANS_LIST.filter((item) => {
      const catOk = category === 'Semua' || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.simName.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Organ Tubuh"
    >
      <div
        className="absolute inset-0 bg-[#081728]/55"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex max-h-[84dvh] w-full flex-col rounded-t-[32px] border border-white/22 bg-[#16304d]/96 text-white shadow-[0_24px_64px_rgba(4,14,28,0.55)] sm:max-h-[78dvh] sm:w-[440px] sm:rounded-[32px]">
        {/* iOS grabber pill */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-white/30" />
        </div>

        <div className="flex items-center justify-between px-5 pt-3.5 pb-3 sm:pt-5">
          <div>
            <p className="font-sans text-[11px] font-medium text-sky-200/80">
              Pustaka Tubuh
            </p>
            <h2 className="font-display text-xl font-semibold tracking-tight text-white">
              Pilih Organ Tubuh
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar organ"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/14 text-sky-100 transition hover:bg-white/25 hover:text-white active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pb-3">
          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-sky-200/75" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama organ..."
              className="w-full rounded-[14px] border border-white/18 bg-white/12 py-2.5 pr-4 pl-10 font-sans text-[13px] text-white placeholder-sky-100/60 outline-none focus:border-sky-200/50 focus:bg-white/18"
            />
          </label>

          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
            {ORGAN_CATEGORIES.map((cat) => {
              const active = cat === category;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-full px-3 py-1 font-sans text-[12px] font-medium transition active:scale-95 ${
                    active
                      ? 'bg-white text-[#12304f]'
                      : 'border border-white/16 bg-white/10 text-sky-100/90 hover:bg-white/18'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {filtered.length === 0 ? (
            <p className="py-10 text-center font-sans text-[13px] text-sky-100/70">
              Organ tidak ditemukan. Coba kata lain.
            </p>
          ) : (
            <ul className="space-y-2">
              {filtered.map((item) => {
                const isActive = item.id === activeOrganId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onClose();
                      }}
                      className={`group flex w-full items-center gap-3 rounded-[20px] border p-2.5 text-left transition active:scale-[0.98] ${
                        isActive
                          ? 'border-sky-200/60 bg-white/20 shadow-sm'
                          : 'border-white/12 bg-white/[0.08] hover:border-white/25 hover:bg-white/[0.14]'
                      }`}
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-white/25 bg-gradient-to-br ${ORGAN_ICON_SURFACE[item.id]} shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_4px_10px_rgba(6,18,32,0.28)]`}
                      >
                        <OrganRealisticIcon id={item.id} alt={item.name} className="h-9 w-9" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-display text-[14px] font-semibold text-white">
                            {item.name}
                          </span>
                          <span className="shrink-0 rounded-full bg-white/14 px-2 py-0.5 font-sans text-[10px] font-medium text-sky-100">
                            {item.simName}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate font-sans text-[11px] text-sky-100/75">
                          {item.index} {item.category}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
