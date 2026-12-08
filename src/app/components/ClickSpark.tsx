import React, { useRef, useEffect, useState } from 'react';

interface ClickSparkProps {
  sparkColor?: string;
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  duration?: number;
  easing?: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
  extraScale?: number;
  disableOnMobile?: boolean;
  children?: React.ReactNode;
}

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
}

/** `disableOnMobile` switches the sparks off below this window width. */
const MOBILE_BELOW_PX = 768;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function ease(t: number, easing: ClickSparkProps['easing']): number {
  switch (easing) {
    case 'linear':
      return t;
    case 'ease-in':
      return t * t;
    case 'ease-in-out':
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    default:
      return t * (2 - t);
  }
}

/**
 * Draws a small burst of sparks where the visitor clicks inside the wrapped content.
 *
 * The canvas is one fixed layer of the size of the window (`pointer-events: none`, z-10): above the page content,
 * below the fade under the logo (z-20), the 3D character (z-30) and the pills. It is not as large as the page any
 * more, and it only redraws while sparks are in the air.
 * The wrapper around the children is always the same element, so switching the sparks on or off (window width,
 * reduced motion) never remounts them. No sparks below 768 px with `disableOnMobile`, none under reduced motion.
 * Do not put the wrapper inside a transformed or filtered ancestor: the fixed canvas would then be laid out in it.
 */
const ClickSpark: React.FC<ClickSparkProps> = ({
  sparkColor = '#fff',
  sparkSize = 10,
  sparkRadius = 15,
  sparkCount = 8,
  duration = 400,
  easing = 'ease-out',
  extraScale = 1.0,
  disableOnMobile = false,
  children
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const frameRef = useRef(0);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BELOW_PX);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia(REDUCED_MOTION).matches);
  const enabled = !(disableOnMobile && isMobile) && !reducedMotion;

  // The look of the sparks as of the latest render, for the draw loop.
  const look = useRef({ sparkColor, sparkSize, sparkRadius, duration, easing, extraScale });
  look.current = { sparkColor, sparkSize, sparkRadius, duration, easing, extraScale };

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < MOBILE_BELOW_PX);
    const query = window.matchMedia(REDUCED_MOTION);
    const checkMotion = () => setReducedMotion(query.matches);
    window.addEventListener('resize', checkMobile);
    query.addEventListener('change', checkMotion);
    return () => {
      window.removeEventListener('resize', checkMobile);
      query.removeEventListener('change', checkMotion);
    };
  }, []);

  // Keep the canvas bitmap at the size of the window.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;

    let resizeTimeout: ReturnType<typeof setTimeout>;
    const resizeCanvas = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
      }
    };
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(resizeCanvas, 100);
    };
    resizeCanvas();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimeout);
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      sparksRef.current = [];
    };
  }, [enabled]);

  const draw = (timestamp: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      frameRef.current = 0;
      return;
    }
    const { sparkColor, sparkSize, sparkRadius, duration, easing, extraScale } = look.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    sparksRef.current = sparksRef.current.filter((spark: Spark) => {
      const elapsed = timestamp - spark.startTime;
      if (elapsed >= duration) {
        return false;
      }

      const eased = ease(Math.max(elapsed, 0) / duration, easing);
      const distance = eased * sparkRadius * extraScale;
      const lineLength = sparkSize * (1 - eased);

      const x1 = spark.x + distance * Math.cos(spark.angle);
      const y1 = spark.y + distance * Math.sin(spark.angle);
      const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
      const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);

      ctx.strokeStyle = sparkColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      return true;
    });

    // Keep drawing only while sparks are in the air.
    frameRef.current = sparksRef.current.length > 0 ? requestAnimationFrame(draw) : 0;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;
    // The canvas covers the window, so window coordinates are canvas coordinates.
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const now = performance.now();
    const newSparks: Spark[] = Array.from({ length: sparkCount }, (_, i) => ({
      x,
      y,
      angle: (2 * Math.PI * i) / sparkCount,
      startTime: now
    }));

    sparksRef.current.push(...newSparks);
    if (!frameRef.current) frameRef.current = requestAnimationFrame(draw);
  };

  return (
    <div className="relative w-full h-full" onClick={handleClick}>
      {enabled && (
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 h-full w-full" />
      )}
      {children}
    </div>
  );
};

export default ClickSpark;
