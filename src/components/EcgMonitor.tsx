import { useEffect, useRef } from 'react';

interface EcgMonitorProps {
  sampleRef: React.MutableRefObject<number>;
  playing: boolean;
}

export function EcgMonitor({ sampleRef, playing }: EcgMonitorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 104;
    const height = 28;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const history = new Float32Array(56);
    let writeIdx = 0;
    let frameId = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      frameId = requestAnimationFrame(draw);
      if (now - lastDraw < 32) return;
      lastDraw = now;

      if (playing) {
        history[writeIdx] = sampleRef.current;
        writeIdx = (writeIdx + 1) % history.length;
      }

      ctx.clearRect(0, 0, width, height);

      // Baseline hairline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.68);
      ctx.lineTo(width, height * 0.68);
      ctx.stroke();

      // Scrolling ECG trace
      ctx.strokeStyle = '#7db8e8';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < history.length; i++) {
        const idx = (writeIdx + i) % history.length;
        const x = (i / (history.length - 1)) * width;
        const y = height * 0.68 - history[idx] * 14;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
  }, [sampleRef, playing]);

  return (
    <canvas
      ref={canvasRef}
      className="h-[28px] w-[104px] shrink-0"
      aria-label="Grafik gelombang elektrokardiogram langsung"
    />
  );
}
