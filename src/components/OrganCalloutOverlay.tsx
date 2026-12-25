import { forwardRef, useImperativeHandle, useRef } from 'react';
import type { OrganPartInfo } from '../scene/organPartsData';

export interface ProjectedPin {
  id: string;
  sx: number;
  sy: number;
  visible: boolean;
}

export interface OrganCalloutHandle {
  updatePins: (pins: ProjectedPin[], width: number, height: number) => void;
}

interface OrganCalloutOverlayProps {
  parts: OrganPartInfo[];
  showAll: boolean;
  selectedPartId: string | null;
  onSelectPart: (part: OrganPartInfo) => void;
}

/**
 * High-performance live 3D-to-2D arrow callout overlay.
 * Mutates SVG leader arrows and pill badge transforms directly via refs
 * so panning/rotating stays silky 60fps with zero React re-renders.
 */
export const OrganCalloutOverlay = forwardRef<OrganCalloutHandle, OrganCalloutOverlayProps>(
  function OrganCalloutOverlay({ parts, showAll, selectedPartId, onSelectPart }, ref) {
    const lineRefs = useRef<Record<string, SVGPathElement | null>>({});
    const dotRefs = useRef<Record<string, SVGCircleElement | null>>({});
    const haloRefs = useRef<Record<string, SVGCircleElement | null>>({});
    const arrowHeadRefs = useRef<Record<string, SVGPolygonElement | null>>({});
    const badgeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    useImperativeHandle(ref, () => ({
      updatePins(pins, width, height) {
        const isMobile = width < 640;
        const armX = isMobile ? 36 : 74;
        const safeLeft = isMobile ? 10 : 20;
        const safeRight = width - (isMobile ? 10 : 20);
        const safeTop = isMobile ? 64 : 78;
        const safeBottom = height - (isMobile ? 108 : 132);

        // Track placed label Y coordinates per side to minimize vertical overlap
        const usedLeftY: number[] = [];
        const usedRightY: number[] = [];
        const minGap = isMobile ? 34 : 38;

        // Sort pins top-to-bottom so spreading looks tidy like an anatomy poster
        const sorted = [...pins].sort((a, b) => a.sy - b.sy);

        for (let i = 0; i < sorted.length; i++) {
          const pin = sorted[i];
          const part = parts.find((p) => p.id === pin.id);
          const line = lineRefs.current[pin.id];
          const dot = dotRefs.current[pin.id];
          const halo = haloRefs.current[pin.id];
          const head = arrowHeadRefs.current[pin.id];
          const badge = badgeRefs.current[pin.id];
          if (!part || !line || !dot || !halo || !head || !badge) continue;

          const active = showAll || selectedPartId === pin.id;
          if (!active || !pin.visible) {
            line.style.opacity = '0';
            dot.style.opacity = '0';
            halo.style.opacity = '0';
            head.style.opacity = '0';
            badge.style.opacity = '0';
            badge.style.pointerEvents = 'none';
            continue;
          }

          // Determine side (always spread cleanly away from center!)
          const side: 'left' | 'right' =
            part.side ?? (pin.sx < width * 0.5 ? 'left' : 'right');
          const dir = side === 'left' ? -1 : 1;

          const badgeW = isMobile ? 108 : 132;
          let targetX =
            side === 'left'
              ? Math.max(safeLeft + badgeW * 0.5, pin.sx - armX - badgeW * 0.42)
              : Math.min(safeRight - badgeW * 0.5, pin.sx + armX + badgeW * 0.42);

          // Clamp label inside horizontal bounds
          targetX = Math.max(
            safeLeft + badgeW * 0.5,
            Math.min(safeRight - badgeW * 0.5, targetX),
          );

          // Anti-overlap vertical nudge per side
          const used = side === 'left' ? usedLeftY : usedRightY;
          let labelY = Math.max(safeTop + 18, Math.min(safeBottom - 18, pin.sy - 10));
          for (let iter = 0; iter < 6; iter++) {
            const hit = used.find((y) => Math.abs(y - labelY) < minGap);
            if (hit === undefined) break;
            labelY = hit + minGap;
          }
          labelY = Math.max(safeTop + 18, Math.min(safeBottom - 18, labelY));
          used.push(labelY);

          // Edge of the badge facing the organ
          const startX =
            side === 'left' ? targetX + badgeW * 0.42 : targetX - badgeW * 0.42;
          const startY = labelY;

          // Elbow knee for crisp iPhone / medical atlas leader arrow
          const kneeX = startX + dir * (isMobile ? -10 : -16);
          const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${kneeX.toFixed(1)} ${startY.toFixed(1)} L ${pin.sx.toFixed(1)} ${pin.sy.toFixed(1)}`;
          line.setAttribute('d', d);
          line.style.opacity = '1';

          // Arrowhead pointing directly onto the 3D surface anchor point
          const ang = Math.atan2(pin.sy - startY, pin.sx - kneeX);
          const len = isMobile ? 8 : 10;
          const spread = 0.52;
          const p1x = pin.sx - Math.cos(ang - spread) * len;
          const p1y = pin.sy - Math.sin(ang - spread) * len;
          const p2x = pin.sx - Math.cos(ang + spread) * len;
          const p2y = pin.sy - Math.sin(ang + spread) * len;
          head.setAttribute(
            'points',
            `${pin.sx.toFixed(1)},${pin.sy.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
          );
          head.style.opacity = '1';

          dot.setAttribute('cx', pin.sx.toFixed(1));
          dot.setAttribute('cy', pin.sy.toFixed(1));
          dot.style.opacity = '1';

          halo.setAttribute('cx', pin.sx.toFixed(1));
          halo.setAttribute('cy', pin.sy.toFixed(1));
          halo.style.opacity = '1';

          badge.style.transform = `translate3d(${targetX.toFixed(1)}px, ${labelY.toFixed(1)}px, 0) translate(-50%, -50%)`;
          badge.style.opacity = '1';
          badge.style.pointerEvents = 'auto';
        }
      },
    }));

    return (
      <div className="pointer-events-none fixed inset-0 z-[15] overflow-hidden">
        <svg className="h-full w-full overflow-visible">
          {parts.map((part) => {
            const isSelected = selectedPartId === part.id;
            return (
              <g key={part.id}>
                <circle
                  ref={(el) => {
                    haloRefs.current[part.id] = el;
                  }}
                  r={isSelected ? 10 : 7}
                  fill={isSelected ? 'rgba(147, 204, 245, 0.34)' : 'rgba(255,255,255,0.22)'}
                  style={{ opacity: 0, transition: 'opacity 140ms ease' }}
                />
                <path
                  ref={(el) => {
                    lineRefs.current[part.id] = el;
                  }}
                  fill="none"
                  stroke={isSelected ? '#ffffff' : 'rgba(216, 236, 255, 0.92)'}
                  strokeWidth={isSelected ? 2.4 : 1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ opacity: 0, transition: 'opacity 140ms ease' }}
                />
                <polygon
                  ref={(el) => {
                    arrowHeadRefs.current[part.id] = el;
                  }}
                  fill={isSelected ? '#ffffff' : '#c8e4ff'}
                  style={{ opacity: 0, transition: 'opacity 140ms ease' }}
                />
                <circle
                  ref={(el) => {
                    dotRefs.current[part.id] = el;
                  }}
                  r={isSelected ? 4 : 3}
                  fill={isSelected ? '#7cc4f5' : '#ffffff'}
                  stroke="#0d2238"
                  strokeWidth={1.5}
                  style={{ opacity: 0, transition: 'opacity 140ms ease' }}
                />
              </g>
            );
          })}
        </svg>

        {parts.map((part) => {
          const isSelected = selectedPartId === part.id;
          return (
            <button
              key={part.id}
              ref={(el) => {
                badgeRefs.current[part.id] = el;
              }}
              type="button"
              onClick={() => onSelectPart(part)}
              style={{ opacity: 0, pointerEvents: 'none', willChange: 'transform, opacity' }}
              className={`fixed top-0 left-0 max-w-[138px] truncate rounded-full border px-2.5 py-1 font-display text-[10.5px] font-semibold shadow-[0_8px_20px_rgba(4,14,28,0.44)] transition-colors duration-150 active:scale-95 sm:max-w-[154px] sm:px-3 sm:py-1.5 sm:text-[11.5px] ${
                isSelected
                  ? 'border-white bg-white text-[#12304f]'
                  : 'border-white/30 bg-[#142d48]/92 text-white hover:border-white/55 hover:bg-[#1e4066]'
              }`}
            >
              {part.shortName}
            </button>
          );
        })}
      </div>
    );
  },
);
