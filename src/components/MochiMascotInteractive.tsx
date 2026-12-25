import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import mochiImg from '../assets/images/mascot_mochi_realistic_1798200342754.jpg';

interface MochiMascotInteractiveProps {
  onTap?: () => void;
  className?: string;
}

export function MochiMascotInteractive({
  onTap,
  className = '',
}: MochiMascotInteractiveProps) {
  const frameRef = useRef<HTMLButtonElement | null>(null);
  const [hopCount, setHopCount] = useState(0);
  const [imgError, setImgError] = useState(false);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const springX = useSpring(px, { stiffness: 260, damping: 20 });
  const springY = useSpring(py, { stiffness: 260, damping: 20 });

  const rotateY = useTransform(springX, [-0.5, 0.5], [-13, 13]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [10, -10]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    px.set((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5);
    py.set((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5);
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const handleClick = () => {
    setHopCount((c) => c + 1);
    onTap?.();
  };

  return (
    <motion.button
      ref={frameRef}
      type="button"
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      title="Ketuk Mochi!"
      aria-label="Ketuk Mochi untuk melompat dan melihat fakta tubuh baru"
      style={{
        perspective: 700,
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      className={`group relative cursor-pointer overflow-hidden rounded-[22px] border border-white/24 bg-[#1d3c5e] p-0 shadow-[0_14px_30px_rgba(6,18,32,0.38)] outline-none focus-visible:ring-2 focus-visible:ring-sky-200/80 ${className}`}
    >
      <motion.div
        key={hopCount}
        initial={hopCount > 0 ? { y: 0, scaleY: 0.88, scaleX: 1.08, rotate: 0 } : false}
        animate={
          hopCount > 0
            ? {
                y: [0, -10, 0, -4, 0],
                scaleY: [0.88, 1.08, 0.96, 1.02, 1],
                scaleX: [1.08, 0.94, 1.03, 0.99, 1],
                rotate: [0, -3, 3, -1.5, 0],
              }
            : { y: [0, -3, 0] }
        }
        transition={
          hopCount > 0
            ? { duration: 0.56, ease: [0.22, 1, 0.36, 1] }
            : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
        }
        className="h-full w-full"
      >
        {!imgError ? (
          <img
            src={mochiImg}
            alt="Mochi, maskot dokter 3D Atlas Tubuh"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError(true)}
            className="h-full w-full scale-[1.06] object-cover object-center"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#1d3c5e] text-xs font-medium text-sky-100">
            Mochi
          </div>
        )}
      </motion.div>

      {/* Subtle studio glass bevel rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[22px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]"
      />
    </motion.button>
  );
}
