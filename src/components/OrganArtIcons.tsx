import { useId } from 'react';
import type { OrganId } from '../scene/organsData';

interface ArtIconProps {
  className?: string;
}

function useSvgUid(prefix: string) {
  const raw = useId();
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function OrganArtIcon({ id, className = 'h-11 w-11' }: { id: OrganId; className?: string }) {
  switch (id) {
    case 'heart':
      return <HeartArt className={className} />;
    case 'blood-vessel':
      return <VesselArt className={className} />;
    case 'brain':
      return <BrainArt className={className} />;
    case 'eye':
      return <EyeArt className={className} />;
    case 'ear':
      return <EarArt className={className} />;
    case 'spine':
      return <SpineArt className={className} />;
    case 'lungs':
      return <LungsArt className={className} />;
    case 'larynx':
      return <LarynxArt className={className} />;
    case 'stomach':
      return <StomachArt className={className} />;
    case 'liver':
      return <LiverArt className={className} />;
    case 'pancreas':
      return <PancreasArt className={className} />;
    case 'intestines':
      return <IntestinesArt className={className} />;
    case 'kidney':
      return <KidneyArt className={className} />;
    case 'bladder':
      return <BladderArt className={className} />;
    case 'skull':
      return <SkullArt className={className} />;
    case 'knee':
      return <KneeArt className={className} />;
  }
}

function HeartArt({ className }: ArtIconProps) {
  const u = useSvgUid('ht');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-body`} cx="35%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#f8b2b6" />
          <stop offset="48%" stopColor="#df6f7b" />
          <stop offset="100%" stopColor="#9e3948" />
        </radialGradient>
        <linearGradient id={`${u}-aorta`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4999f" />
          <stop offset="100%" stopColor="#b54352" />
        </linearGradient>
        <linearGradient id={`${u}-vein`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9ecff5" />
          <stop offset="100%" stopColor="#467cb5" />
        </linearGradient>
      </defs>
      {/* Superior vena cava */}
      <path d="M22 14h7v16h-7z" rx="3" fill={`url(#${u}-vein)`} />
      <rect x="20.5" y="12.5" width="10" height="4" rx="2" fill="#b4dcf8" />
      {/* Aorta arch */}
      <path
        d="M31 28V16c0-5.5 4.2-9 9.2-9 4.6 0 8.3 3.2 8.8 7.8l-6.4.8c-.2-1.8-1.1-2.8-2.4-2.8-1.5 0-2.4 1.3-2.4 3.4V28H31z"
        fill={`url(#${u}-aorta)`}
      />
      <rect x="33" y="5.5" width="3.2" height="5" rx="1.6" fill="#df6f7b" />
      <rect x="38.2" y="4.5" width="3.2" height="5" rx="1.6" fill="#df6f7b" />
      {/* Pulmonary trunk */}
      <path
        d="M32 25c2-4 7.5-6 14-5.2l-.7 5.6c-4-.4-7.4.8-9.2 3.2L32 25z"
        fill={`url(#${u}-vein)`}
      />
      {/* Main myocardium silhouette */}
      <path
        d="M33 21c-7.5-4.8-18-1.4-19.2 9.4C12.6 41.2 21.8 49.4 34.4 55.6c1.5.7 3.3.2 4.1-1.2 5.4-8.8 11.8-16.2 10.6-24.2C48 22.8 40.2 18.6 33 21z"
        fill={`url(#${u}-body)`}
      />
      {/* Soft top-left specular highlight */}
      <ellipse
        cx="23.5"
        cy="30"
        rx="4.8"
        ry="7.5"
        transform="rotate(-24 23.5 30)"
        fill="#fff"
        opacity="0.3"
      />
      {/* Coronary vessels */}
      <path
        d="M27.5 29c2.5 5 4.8 9.2 8.2 17.5M30.5 35c3.8-.5 7 0 10.2 2"
        fill="none"
        stroke="#7bc2f5"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d="M29.8 31.5c1.8 4.4 3.5 8 5.2 12.2"
        fill="none"
        stroke="#ffd4d8"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function VesselArt({ className }: ArtIconProps) {
  const u = useSvgUid('vs');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-tube`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b94857" />
          <stop offset="50%" stopColor="#ea8790" />
          <stop offset="100%" stopColor="#9c3544" />
        </linearGradient>
        <linearGradient id={`${u}-inner`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#621d28" />
          <stop offset="100%" stopColor="#9e3343" />
        </linearGradient>
        <linearGradient id={`${u}-vtube`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#35669a" />
          <stop offset="50%" stopColor="#85c4f4" />
          <stop offset="100%" stopColor="#2c5784" />
        </linearGradient>
      </defs>
      {/* Left artery */}
      <rect x="11" y="14" width="19" height="39" rx="9.5" fill={`url(#${u}-tube)`} />
      <ellipse cx="20.5" cy="14" rx="9.5" ry="4.5" fill="#f7b7bd" />
      <ellipse cx="20.5" cy="14" rx="6.2" ry="2.8" fill={`url(#${u}-inner)`} />
      {/* Right vein with valve */}
      <rect x="34" y="11" width="19" height="42" rx="9.5" fill={`url(#${u}-vtube)`} />
      <ellipse cx="43.5" cy="11" rx="9.5" ry="4.5" fill="#bae0fb" />
      <ellipse cx="43.5" cy="11" rx="6.2" ry="2.8" fill="#1e446b" />
      {/* One-way valve flaps inside right tube */}
      <path d="M35.5 34c4 0 6.5-3 8-7 1.5 4 4 7 8 7" fill="none" stroke="#eef7ff" strokeWidth="2.8" strokeLinecap="round" />
      {/* Red blood cells floating */}
      <circle cx="17.5" cy="30" r="3.4" fill="#ffe1e3" opacity="0.92" />
      <circle cx="23.5" cy="40" r="3" fill="#ffccd1" opacity="0.9" />
      <circle cx="43.5" cy="43" r="3.2" fill="#e6f5ff" opacity="0.9" />
      {/* Gloss strips */}
      <rect x="15" y="21" width="2.4" height="22" rx="1.2" fill="#fff" opacity="0.28" />
      <rect x="38" y="19" width="2.4" height="23" rx="1.2" fill="#fff" opacity="0.28" />
    </svg>
  );
}

function BrainArt({ className }: ArtIconProps) {
  const u = useSvgUid('br');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-l`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fde0df" />
          <stop offset="55%" stopColor="#f0a8af" />
          <stop offset="100%" stopColor="#c47483" />
        </radialGradient>
        <linearGradient id={`${u}-stem`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3cfd0" />
          <stop offset="100%" stopColor="#c8949a" />
        </linearGradient>
      </defs>
      {/* Brain stem */}
      <rect x="28" y="42" width="8" height="14" rx="4" fill={`url(#${u}-stem)`} />
      {/* Cerebellum */}
      <ellipse cx="32" cy="44" rx="12" ry="6.5" fill="#d98e97" />
      {/* Left & right hemispheres */}
      <path
        d="M31.2 12c-4.5-2.6-11.2-1.4-14 3.4-5.2.8-8.2 5.4-7.4 10.6-2.8 3.8-2 9.4 2 12.2 1.4 4.8 6.4 7.4 11.4 6 2.8 1.8 6.4 1.4 8-1.4V12z"
        fill={`url(#${u}-l)`}
      />
      <path
        d="M32.8 12c4.5-2.6 11.2-1.4 14 3.4 5.2.8 8.2 5.4 7.4 10.6 2.8 3.8 2 9.4-2 12.2-1.4 4.8-6.4 7.4-11.4 6-2.8 1.8-6.4 1.4-8-1.4V12z"
        fill={`url(#${u}-l)`}
      />
      {/* Sculpted gyrus folds */}
      <g fill="none" stroke="#9d5162" strokeWidth="2.1" strokeLinecap="round" opacity="0.65">
        <path d="M27 18c-5 0-8 2.8-8 6.5 0 2.4 2.2 3.8 4.8 3.6" />
        <path d="M16 32c2.8-1 6 .2 7.2 2.8 1.2 2.6-.2 5.2-2.6 5.8" />
        <path d="M28 31c-2.5 1-3.6 3.5-2.4 6" />
        <path d="M37 18c5 0 8 2.8 8 6.5 0 2.4-2.2 3.8-4.8 3.6" />
        <path d="M48 32c-2.8-1-6 .2-7.2 2.8-1.2 2.6.2 5.2 2.6 5.8" />
        <path d="M36 31c2.5 1 3.6 3.5 2.4 6" />
      </g>
      {/* Top specular highlights */}
      <ellipse cx="22" cy="18.5" rx="4.5" ry="2.5" transform="rotate(-20 22 18.5)" fill="#fff" opacity="0.45" />
      <ellipse cx="42" cy="18.5" rx="4.2" ry="2.4" transform="rotate(20 42 18.5)" fill="#fff" opacity="0.38" />
    </svg>
  );
}

function EyeArt({ className }: ArtIconProps) {
  const u = useSvgUid('ey');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-scl`} cx="40%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#e8f3fc" />
          <stop offset="100%" stopColor="#b5cfe6" />
        </radialGradient>
        <radialGradient id={`${u}-iris`} cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#9cd7ff" />
          <stop offset="55%" stopColor="#3c8ed1" />
          <stop offset="100%" stopColor="#1b4d82" />
        </radialGradient>
      </defs>
      {/* Soft shadow behind eyeball */}
      <path
        d="M6 32c6.8-12 16-18 26-18s19.2 6 26 18c-6.8 12-16 18-26 18S12.8 44 6 32z"
        fill="#163c63"
        opacity="0.22"
        transform="translate(0 2)"
      />
      {/* Almond sclera */}
      <path
        d="M6 32c6.8-12 16-18 26-18s19.2 6 26 18c-6.8 12-16 18-26 18S12.8 44 6 32z"
        fill={`url(#${u}-scl)`}
      />
      {/* Pink tear duct hint */}
      <ellipse cx="10.5" cy="32" rx="2.6" ry="3.2" fill="#e9a4ad" opacity="0.65" />
      {/* Iris */}
      <circle cx="32" cy="32" r="12.5" fill={`url(#${u}-iris)`} />
      {/* Subtle radial iris fibers */}
      <circle cx="32" cy="32" r="9.6" fill="none" stroke="#c3e6ff" strokeWidth="1" strokeDasharray="2 3" opacity="0.55" />
      {/* Pupil */}
      <circle cx="32" cy="32" r="5.8" fill="#102338" />
      {/* Dual catchlights */}
      <circle cx="28" cy="27.5" r="3" fill="#fff" opacity="0.95" />
      <circle cx="36.5" cy="36" r="1.4" fill="#fff" opacity="0.72" />
      {/* Upper lid curve */}
      <path
        d="M7 31.5C13.8 19.8 22.8 14 32 14s18.2 5.8 25 17.5"
        fill="none"
        stroke="#224e7d"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}

function EarArt({ className }: ArtIconProps) {
  const u = useSvgUid('ea');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-skin`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffebd8" />
          <stop offset="60%" stopColor="#f2bf9b" />
          <stop offset="100%" stopColor="#c4815d" />
        </radialGradient>
        <linearGradient id={`${u}-coch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d9f0ff" />
          <stop offset="100%" stopColor="#6eaee0" />
        </linearGradient>
      </defs>
      {/* Outer auricle */}
      <path
        d="M19 25c0-10.5 7.6-17.5 17.5-17.5 10.6 0 17.5 7.6 17.5 18 0 11.4-7.2 15.8-10.2 21.8-2.4 5-5.6 9.2-11.2 9.2-5.4 0-9.6-4.4-9.6-9.6 0-3 1.2-5.2 2.4-7"
        fill={`url(#${u}-skin)`}
      />
      <path
        d="M24 25c0-7.2 5.2-12 12.2-12 6.8 0 11.5 5 11.5 12 0 7.6-5.2 11-8 16.4"
        fill="none"
        stroke="#a86442"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.52"
      />
      {/* Spiral cochlea emblem */}
      <path
        d="M20 38c-5.5 0-9.5 3.6-9.5 8.5S14.5 55 20 55s9.5-3.6 9.5-8.5c0-3.2-2.2-5.2-5-5.2-2.2 0-3.8 1.4-3.8 3.2 0 1.4 1 2.2 2.2 2.2"
        fill="none"
        stroke={`url(#${u}-coch)`}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      {/* Highlight */}
      <path d="M29 14c3.5-2.5 8.5-2.4 12.2.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

function SpineArt({ className }: ArtIconProps) {
  const u = useSvgUid('sp');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-bone`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d9e7f4" />
          <stop offset="45%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#b8cfe3" />
        </linearGradient>
        <linearGradient id={`${u}-disc`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5aa0dc" />
          <stop offset="50%" stopColor="#a7d8fb" />
          <stop offset="100%" stopColor="#4383bc" />
        </linearGradient>
      </defs>
      {/* Central spinal cord peeking behind */}
      <rect x="29" y="8" width="6" height="48" rx="3" fill="#f7dca4" opacity="0.88" />
      {/* 4 Vertebrae stacked with blue cushion discs */}
      {[12, 24, 36, 48].map((y, idx) => {
        const w = 22 + idx * 2;
        const x = 32 - w / 2;
        return (
          <g key={y}>
            {/* Side wing processes */}
            <rect x={x - 6} y={y + 2} width={w + 12} height="4.2" rx="2.1" fill={`url(#${u}-bone)`} />
            {/* Main vertebra block */}
            <rect x={x} y={y - 1.5} width={w} height="8.5" rx="3.4" fill={`url(#${u}-bone)`} />
            {/* Soft top sheen */}
            <rect x={x + 4} y={y} width={w - 8} height="2" rx="1" fill="#fff" opacity="0.7" />
            {idx < 3 && (
              <rect x={x + 2} y={y + 8} width={w - 4} height="3.2" rx="1.6" fill={`url(#${u}-disc)`} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function LungsArt({ className }: ArtIconProps) {
  const u = useSvgUid('lu');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-l`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffdbe0" />
          <stop offset="56%" stopColor="#ec9ba8" />
          <stop offset="100%" stopColor="#c46677" />
        </radialGradient>
        <linearGradient id={`${u}-tr`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cfe5f7" />
          <stop offset="50%" stopColor="#f5fbff" />
          <stop offset="100%" stopColor="#a7cae6" />
        </linearGradient>
      </defs>
      {/* Left lobe */}
      <path
        d="M27 22c-6-2-13.5 2.4-16.5 11.4C7.8 41.6 8.5 52 14.5 53.8c4.4 1.2 10.6-1.8 13-5.2.8-1.2 1-3 1-5V25c0-1.6-.6-2.6-1.5-3z"
        fill={`url(#${u}-l)`}
      />
      {/* Right lobe */}
      <path
        d="M37 22c6-2 13.5 2.4 16.5 11.4 2.7 8.2 2 18.6-4 20.4-4.4 1.2-10.6-1.8-13-5.2-.8-1.2-1-3-1-5V25c0-1.6.6-2.6 1.5-3z"
        fill={`url(#${u}-l)`}
      />
      {/* Trachea */}
      <rect x="29" y="8" width="6" height="17" rx="2.5" fill={`url(#${u}-tr)`} />
      <g stroke="#7db1db" strokeWidth="1.4" opacity="0.7">
        <line x1="29.5" y1="12" x2="34.5" y2="12" />
        <line x1="29.5" y1="15.5" x2="34.5" y2="15.5" />
        <line x1="29.5" y1="19" x2="34.5" y2="19" />
      </g>
      {/* Bronchi branching */}
      <path d="M32 23L22 30M32 23l10 7" fill="none" stroke="#f7fbff" strokeWidth="3.2" strokeLinecap="round" />
      {/* Highlights */}
      <ellipse cx="18.5" cy="34" rx="3.4" ry="7.2" transform="rotate(14 18.5 34)" fill="#fff" opacity="0.34" />
      <ellipse cx="45.5" cy="34" rx="3.4" ry="7.2" transform="rotate(-14 45.5 34)" fill="#fff" opacity="0.3" />
      {/* Fissure seams */}
      <path d="M12.5 40c4 2 9 2.2 14.5.8" fill="none" stroke="#a64b5d" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      <path d="M37 37c5.5 1.4 10.5.6 14.5-1.5" fill="none" stroke="#a64b5d" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

function LarynxArt({ className }: ArtIconProps) {
  const u = useSvgUid('lx');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-shield`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#cfe3f5" />
          <stop offset="100%" stopColor="#8bb2d6" />
        </linearGradient>
      </defs>
      {/* Sound waves left/right */}
      <path d="M12 24c-2.5 4.2-2.5 10.2 0 14.5M52 24c2.5 4.2 2.5 10.2 0 14.5" fill="none" stroke="#e4f3ff" strokeWidth="2.6" strokeLinecap="round" opacity="0.88" />
      {/* Lower trachea rings */}
      <rect x="24" y="38" width="16" height="17" rx="4" fill="#d9eaf7" />
      <g stroke="#7da8ce" strokeWidth="2" strokeLinecap="round">
        <line x1="25" y1="43" x2="39" y2="43" />
        <line x1="25" y1="48.5" x2="39" y2="48.5" />
      </g>
      {/* Epiglottis leaf */}
      <ellipse cx="32" cy="14" rx="7.5" ry="6.5" fill="#f3abb2" />
      {/* Shield thyroid cartilage */}
      <path
        d="M17 20l15 4 15-4-2 17-13 5-13-5-2-17z"
        fill={`url(#${u}-shield)`}
      />
      {/* Vocal cords center */}
      <ellipse cx="32" cy="30" rx="5" ry="7.5" fill="#1f4970" opacity="0.82" />
      <path d="M29 24.5c2 4 2 7 0 11M35 24.5c-2 4-2 7 0 11" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function StomachArt({ className }: ArtIconProps) {
  const u = useSvgUid('st');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-body`} cx="40%" cy="35%" r="72%">
          <stop offset="0%" stopColor="#ffcfb8" />
          <stop offset="52%" stopColor="#e58c76" />
          <stop offset="100%" stopColor="#ac4f44" />
        </radialGradient>
      </defs>
      {/* Esophagus entry */}
      <path d="M25 8h7v14h-7z" fill="#e6927d" />
      <rect x="24" y="7" width="9" height="4" rx="2" fill="#ffd2be" />
      {/* J-shaped stomach pouch */}
      <path
        d="M25 18c-8 1-14 8.5-13.2 19.5C12.8 49.5 22 55 32.8 54.4c11.8-.6 18.8-8.2 18.2-17.8-.4-6.2-4.2-10-8.4-10.2-3.2-.2-5.4 2-6.2 5-1.2 4.2-3.6 7-8.4 7-3.6 0-5.4-2.8-5.4-6.6 0-5.2 4.2-9 9.4-9.8V18H25z"
        fill={`url(#${u}-body)`}
      />
      {/* Duodenum spout */}
      <path d="M47 36c3.8 0 6.5 2.4 7 6.5l-5.5.8c-.2-2-1-2.8-2.6-2.8" fill="#d87f69" />
      {/* Specular belly sheen */}
      <ellipse cx="22.5" cy="36" rx="4.2" ry="8.5" transform="rotate(-14 22.5 36)" fill="#fff" opacity="0.3" />
      {/* Gentle rugae folds */}
      <path d="M21 43c4.8 4 12.2 4.4 17.5 1.2" fill="none" stroke="#933c33" strokeWidth="2" strokeLinecap="round" opacity="0.48" />
    </svg>
  );
}

function LiverArt({ className }: ArtIconProps) {
  const u = useSvgUid('lv');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-body`} cx="35%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#d9897e" />
          <stop offset="52%" stopColor="#a84c47" />
          <stop offset="100%" stopColor="#6f282a" />
        </radialGradient>
        <radialGradient id={`${u}-gb`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#b5f0c8" />
          <stop offset="100%" stopColor="#3c9164" />
        </radialGradient>
      </defs>
      {/* Cute gallbladder peeking under right lobe */}
      <path d="M28 38c2.8 0 4.5 2.2 4.5 6.8 0 4.2-2.2 6.8-5.4 6.8-3 0-4.8-2.2-4.8-5.8 0-4.2 2.8-7.8 5.7-7.8z" fill={`url(#${u}-gb)`} />
      {/* Main liver wedge */}
      <path
        d="M11 26c1.5-8.2 9.4-12.6 22-12.4 14 .2 22.5 5 22.5 11.4 0 5.4-7 10.6-16 14.4-5.2 2.2-10 3.2-14.2 4.8-8.2 3-13.2 4.2-15.2.8-2-3.4-.6-10.8.9-19z"
        fill={`url(#${u}-body)`}
      />
      {/* Falciform ligament seam */}
      <path d="M35.5 14.2C33.6 24 31.4 31 28 39.5" fill="none" stroke="#f0c8c0" strokeWidth="2.4" strokeLinecap="round" opacity="0.72" />
      {/* Specular gleam */}
      <ellipse cx="22.5" cy="24" rx="7" ry="3.2" transform="rotate(-12 22.5 24)" fill="#fff" opacity="0.28" />
    </svg>
  );
}

function PancreasArt({ className }: ArtIconProps) {
  const u = useSvgUid('pn');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffeab8" />
          <stop offset="55%" stopColor="#e8b86d" />
          <stop offset="100%" stopColor="#b57d3b" />
        </linearGradient>
      </defs>
      {/* Feathery leaf-shaped pancreas */}
      <path
        d="M10 42c0-7.5 6.8-12 13.5-11 4.2.6 8.2-3.2 14.5-6.6 6.8-3.6 15.2-5.4 17.6-1.4 2.4 4-3.8 11.4-11.2 14.8-6.4 3-12 5.4-16.4 9.2-5 4.4-12.5 4.2-16 0-1.4-1.6-2-3.2-2-5z"
        fill={`url(#${u}-body)`}
      />
      {/* Central main duct line */}
      <path
        d="M18 42c9-2.2 19-6.6 31-14.2"
        fill="none"
        stroke="#fff6dd"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.92"
      />
      {/* Subtle lobules */}
      <g fill="#fff5d4" opacity="0.45">
        <circle cx="24" cy="36" r="2.6" />
        <circle cx="32" cy="32" r="2.4" />
        <circle cx="40" cy="28" r="2.2" />
        <circle cx="47" cy="24" r="1.8" />
      </g>
    </svg>
  );
}

function IntestinesArt({ className }: ArtIconProps) {
  const u = useSvgUid('in');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-large`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffc8bf" />
          <stop offset="55%" stopColor="#df837d" />
          <stop offset="100%" stopColor="#a64b4c" />
        </linearGradient>
        <linearGradient id={`${u}-small`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffdfd5" />
          <stop offset="100%" stopColor="#d98b80" />
        </linearGradient>
      </defs>
      {/* Large intestine outer frame */}
      <path
        d="M14 45V23c0-5 4-9 9-9h18c5 0 9 4 9 9v18c0 5-4 9-9 9h-9v6"
        fill="none"
        stroke={`url(#${u}-large)`}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner coiled small intestine */}
      <path
        d="M24 24h16c2 0 2 5 0 5H24c-2 0-2 5 0 5h16c2 0 2 5 0 5H25"
        fill="none"
        stroke={`url(#${u}-small)`}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Haustra specular highlights */}
      <g fill="#fff" opacity="0.34">
        <circle cx="22" cy="14" r="2" />
        <circle cx="32" cy="14" r="2" />
        <circle cx="42" cy="14" r="2" />
        <circle cx="14" cy="28" r="1.8" />
        <circle cx="50" cy="28" r="1.8" />
      </g>
    </svg>
  );
}

function KidneyArt({ className }: ArtIconProps) {
  const u = useSvgUid('kd');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-bean`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#e89a8d" />
          <stop offset="56%" stopColor="#b95652" />
          <stop offset="100%" stopColor="#7a2c31" />
        </radialGradient>
      </defs>
      {/* Ureters */}
      <path
        d="M25 32c2.5 5 3.2 12 3.2 22M39 32c-2.5 5-3.2 12-3.2 22"
        fill="none"
        stroke="#f5e7cb"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Left kidney bean */}
      <path
        d="M24 14c-8.2 0-13.5 7.4-13.5 16.5S15.2 46 23 46c4.2 0 5.4-3.2 4.2-6.8-1-3-3.4-4.2-3.4-8.8s2.4-6.2 3.8-9.2C29 17.8 27.6 14 24 14z"
        fill={`url(#${u}-bean)`}
      />
      {/* Right kidney bean (slightly lower like real anatomy) */}
      <path
        d="M40 16c8.2 0 13.5 7.4 13.5 16.5S48.8 48 41 48c-4.2 0-5.4-3.2-4.2-6.8 1-3 3.4-4.2 3.4-8.8s-2.4-6.2-3.8-9.2C35 19.8 36.4 16 40 16z"
        fill={`url(#${u}-bean)`}
      />
      {/* Bean sheen highlights */}
      <ellipse cx="17" cy="24" rx="2.6" ry="5.5" transform="rotate(15 17 24)" fill="#fff" opacity="0.32" />
      <ellipse cx="47" cy="26" rx="2.6" ry="5.5" transform="rotate(-15 47 26)" fill="#fff" opacity="0.28" />
    </svg>
  );
}

function BladderArt({ className }: ArtIconProps) {
  const u = useSvgUid('bl');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-body`} cx="40%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffe7b8" />
          <stop offset="56%" stopColor="#e5b07c" />
          <stop offset="100%" stopColor="#b07549" />
        </radialGradient>
        <linearGradient id={`${u}-liq`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a7defc" />
          <stop offset="100%" stopColor="#4c9bd6" />
        </linearGradient>
      </defs>
      {/* Twin ureters */}
      <path d="M18 10l6 14M46 10l-6 14" fill="none" stroke="#f5e7cb" strokeWidth="3.6" strokeLinecap="round" />
      {/* Urethra bottom */}
      <rect x="29" y="45" width="6" height="10" rx="3" fill="#d9a072" />
      {/* Inverted-pear bladder */}
      <path
        d="M32 16c-11.2 0-18.5 7.4-18.5 16.5S22 48.5 32 48.5 50.5 41.6 50.5 32.5 43.2 16 32 16z"
        fill={`url(#${u}-body)`}
      />
      {/* Gentle fluid wave window */}
      <path
        d="M19.5 35c3.6-2 7.8 2 12.5 0 4.6-2 8.4 1.8 12.5 0C42.8 41.8 38 45 32 45s-10.8-3.2-12.5-10z"
        fill={`url(#${u}-liq)`}
        opacity="0.9"
      />
      {/* Top shine */}
      <ellipse cx="24" cy="25.5" rx="4.5" ry="2.8" transform="rotate(-24 24 25.5)" fill="#fff" opacity="0.46" />
    </svg>
  );
}

function SkullArt({ className }: ArtIconProps) {
  const u = useSvgUid('sk');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${u}-bone`} cx="40%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#e4eef7" />
          <stop offset="100%" stopColor="#b0c5d9" />
        </radialGradient>
      </defs>
      {/* Cranium + cheekbones + jaw */}
      <path
        d="M32 9C19.2 9 11 17.6 11 29c0 7.2 3.2 12.8 8 15.8V50c0 3 2.4 5 5.4 5h15.2c3 0 5.4-2 5.4-5v-5.2c4.8-3 8-8.6 8-15.8C53 17.6 44.8 9 32 9z"
        fill={`url(#${u}-bone)`}
      />
      {/* Eye sockets */}
      <ellipse cx="23.5" cy="30.5" rx="5.6" ry="6.2" fill="#213a54" />
      <ellipse cx="40.5" cy="30.5" rx="5.6" ry="6.2" fill="#213a54" />
      {/* Nasal cavity */}
      <path d="M32 36l-3.2 6h6.4L32 36z" fill="#213a54" />
      {/* Subtle teeth grooves */}
      <g stroke="#8ba4bc" strokeWidth="1.8" strokeLinecap="round">
        <line x1="25" y1="47" x2="25" y2="53.5" />
        <line x1="32" y1="47" x2="32" y2="53.5" />
        <line x1="39" y1="47" x2="39" y2="53.5" />
      </g>
      {/* Forehead highlight */}
      <ellipse cx="27" cy="16.5" rx="7" ry="3.2" transform="rotate(-12 27 16.5)" fill="#fff" opacity="0.72" />
    </svg>
  );
}

function KneeArt({ className }: ArtIconProps) {
  const u = useSvgUid('kn');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-bone`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d1e2f2" />
          <stop offset="48%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#afc7de" />
        </linearGradient>
        <linearGradient id={`${u}-pad`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4c97d6" />
          <stop offset="50%" stopColor="#a5d8ff" />
          <stop offset="100%" stopColor="#3c7fb8" />
        </linearGradient>
      </defs>
      {/* Femur upper bone */}
      <path
        d="M24 8h16v14c3.4 2.2 4.6 7 1.8 10.2-2.2 2.4-6.2 2.2-8.2 0h-3.2c-2 2.2-6 2.4-8.2 0-2.8-3.2-1.6-8 1.8-10.2V8z"
        fill={`url(#${u}-bone)`}
      />
      {/* Tibia lower bone */}
      <path
        d="M20 40c2.2-2 6-2 8.2 0h7.6c2.2-2 6-2 8.2 0 1.4 3.2-.2 6.8-3.6 7.8V56H23.6v-8.2c-3.4-1-5-4.6-3.6-7.8z"
        fill={`url(#${u}-bone)`}
      />
      {/* Soft-blue meniscus cushion pads */}
      <rect x="19" y="34" width="26" height="4.2" rx="2.1" fill={`url(#${u}-pad)`} />
      {/* Tiny patella kneecap */}
      <circle cx="46" cy="31" r="4.8" fill="#eef6fd" stroke="#9fc0de" strokeWidth="1.4" />
    </svg>
  );
}

/* Bespoke rich mini-assets for the 3 iPhone Dock tabs */
export function OrganDockArt({ className = 'h-7 w-7' }: ArtIconProps) {
  const u = useSvgUid('dk-org');
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-h`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#c5e4fc" />
        </linearGradient>
      </defs>
      {/* Cute 2x2 rounded squircle bento mark representing 16 organ apps */}
      <rect x="7" y="7" width="15" height="15" rx="5" fill={`url(#${u}-h)`} />
      <rect x="26" y="7" width="15" height="15" rx="5" fill="#9cd2f9" />
      <rect x="7" y="26" width="15" height="15" rx="5" fill="#9cd2f9" />
      <path d="M33.5 39.2c-4.2-2.8-7.2-5.4-7.2-8.4 0-2.4 1.8-4.2 4-4.2 1.4 0 2.6.8 3.2 1.8.6-1 1.8-1.8 3.2-1.8 2.2 0 4 1.8 4 4.2 0 3-3 5.6-7.2 8.4z" fill="#ffb6bc" />
    </svg>
  );
}

export function InfoDockArt({ className = 'h-7 w-7' }: ArtIconProps) {
  const u = useSvgUid('dk-inf');
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbe6fc" />
        </linearGradient>
      </defs>
      <rect x="8" y="13" width="32" height="26" rx="7" fill={`url(#${u}-c)`} />
      <path d="M18 13v-2.5c0-1.9 1.6-3.5 3.5-3.5h5c1.9 0 3.5 1.6 3.5 3.5V13" fill="none" stroke="#e5f4ff" strokeWidth="3.2" />
      <rect x="21.5" y="19" width="5" height="14" rx="2" fill="#4689c4" />
      <rect x="17" y="23.5" width="14" height="5" rx="2" fill="#4689c4" />
    </svg>
  );
}

export function BlogDockArt({ className = 'h-7 w-7' }: ArtIconProps) {
  const u = useSvgUid('dk-blg');
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${u}-p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cde6fb" />
        </linearGradient>
      </defs>
      <path d="M8 12c6-2 11.5-1.2 16 2v23c-4.5-2.8-10-3.2-16-1.5V12z" fill={`url(#${u}-p)`} />
      <path d="M40 12c-6-2-11.5-1.2-16 2v23c4.5-2.8 10-3.2 16-1.5V12z" fill="#e6f3ff" />
      <path d="M31 11.5h5v11l-2.5-2.2-2.5 2.2v-11z" fill="#f49ca4" />
      <g stroke="#6aa5d9" strokeWidth="2" strokeLinecap="round" opacity="0.7">
        <line x1="12" y1="20" x2="20" y2="21.5" />
        <line x1="12" y1="25.5" x2="20" y2="27" />
        <line x1="28" y1="27" x2="36" y2="25.5" />
      </g>
    </svg>
  );
}
