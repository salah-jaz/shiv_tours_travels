import { useEffect, useRef } from "react";

interface WaterRing {
  delay: number;
  maxRadius: number;
  lineWidth: number;
  phase: number;
  freqA: number;
  freqB: number;
  kind: "gold" | "highlight" | "amber";
}

interface WaterDroplet {
  angle: number;
  speed: number;
  size: number;
  life: number;
}

interface WaterSplash {
  x: number;
  y: number;
  startTime: number;
  duration: number;
  rings: WaterRing[];
  droplets: WaterDroplet[];
}

const INTERACTIVE_SELECTOR = [
  "button",
  "a",
  ".pipeline-stage",
  ".dash-kpi-card",
  ".destination-card",
  ".package-card",
  ".vendor-card",
  ".wizard-step",
  ".wizard-package",
  ".map-pin",
  ".mini-destination",
  ".quick-client-chip",
  ".sidebar-nav-btn",
  ".data-table tbody tr",
  ".customer-row",
].join(", ");

const RING_COLORS: Record<WaterRing["kind"], [number, number, number]> = {
  gold: [128, 162, 120],
  highlight: [252, 250, 245],
  amber: [224, 212, 186],
};

function createSplash(x: number, y: number, now: number): WaterSplash {
  const basePhase = Math.random() * Math.PI * 2;
  return {
    x,
    y,
    startTime: now,
    duration: 960,
    rings: [
      {
        delay: 0,
        maxRadius: 96 + Math.random() * 18,
        lineWidth: 2.8,
        phase: basePhase,
        freqA: 5,
        freqB: 3,
        kind: "gold",
      },
      {
        delay: 85,
        maxRadius: 128 + Math.random() * 20,
        lineWidth: 2.1,
        phase: basePhase + 1.4,
        freqA: 6,
        freqB: 4,
        kind: "highlight",
      },
      {
        delay: 175,
        maxRadius: 156 + Math.random() * 24,
        lineWidth: 1.6,
        phase: basePhase + 2.7,
        freqA: 4,
        freqB: 7,
        kind: "amber",
      },
    ],
    droplets: Array.from({ length: 7 }, (_, index) => ({
      angle: (Math.PI * 2 * index) / 7 + (Math.random() - 0.5) * 0.45,
      speed: 36 + Math.random() * 38,
      size: 1.6 + Math.random() * 1.8,
      life: 480 + Math.random() * 200,
    })),
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function drawOrganicWaveRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  wobbleAmp: number,
  ring: WaterRing,
  progress: number,
) {
  const steps = 44;
  const phase = ring.phase + progress * 4.5;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(theta * ring.freqA + phase) * 0.65 +
      Math.cos(theta * ring.freqB - phase * 0.8) * 0.35;
    const r = Math.max(1, radius + wave * wobbleAmp);
    const px = cx + Math.cos(theta) * r;
    const py = cy + Math.sin(theta) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
}

const waterWaveTimers = new WeakMap<HTMLElement, number>();

function triggerElementWaterWave(target: EventTarget | null, clientX: number, clientY: number) {
  if (!(target instanceof Element)) return;
  const interactiveEl = target.closest(INTERACTIVE_SELECTOR);
  if (!(interactiveEl instanceof HTMLElement)) return;

  const rect = interactiveEl.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    const relX = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    interactiveEl.style.setProperty("--water-x", `${relX.toFixed(1)}%`);
    interactiveEl.style.setProperty("--water-y", `${relY.toFixed(1)}%`);
  }

  interactiveEl.classList.remove("water-click-wave");
  // Force reflow so rapid consecutive clicks replay the liquid wave cleanly.
  void interactiveEl.offsetWidth;
  interactiveEl.classList.add("water-click-wave");

  const prevTimer = waterWaveTimers.get(interactiveEl);
  if (prevTimer !== undefined) window.clearTimeout(prevTimer);
  const timerId = window.setTimeout(() => {
    interactiveEl.classList.remove("water-click-wave");
    waterWaveTimers.delete(interactiveEl);
  }, 640);
  waterWaveTimers.set(interactiveEl, timerId);
}

/**
 * Ambient flowing sunlit-water waves rendered behind the workspace.
 */
export function WaterBackdrop() {
  return (
    <div className="water-backdrop" aria-hidden="true">
      <svg
        className="water-wave-svg water-wave-back"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <path d="M0,192 C180,128 360,256 540,192 C720,128 900,256 1080,192 C1260,128 1350,170 1440,192 L1440,320 L0,320 Z" />
      </svg>
      <svg
        className="water-wave-svg water-wave-front"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <path d="M0,224 C200,280 400,150 620,214 C840,278 1040,154 1260,214 C1350,238 1400,230 1440,224 L1440,320 L0,320 Z" />
      </svg>
      <div className="water-caustic-orb water-caustic-left" />
      <div className="water-caustic-orb water-caustic-right" />
    </div>
  );
}

/**
 * Full-viewport pointer-triggered water ripple canvas and interactive element wave motion.
 */
export function WaterRippleLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    let ctx: CanvasRenderingContext2D | null = null;
    if (canvas) {
      try {
        ctx = canvas.getContext("2d");
      } catch {
        ctx = null;
      }
    }

    const splashes: WaterSplash[] = [];
    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const renderFrame = (now: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = splashes.length - 1; i >= 0; i--) {
        const splash = splashes[i];
        if (!splash) continue;
        const elapsed = now - splash.startTime;

        if (elapsed > splash.duration) {
          splashes.splice(i, 1);
          continue;
        }

        // Soft sunlit water bloom right at the click point.
        if (elapsed < 420) {
          const bloomProgress = elapsed / 420;
          const bloomRadius = 8 + easeOutCubic(bloomProgress) * 46;
          const bloomAlpha = (1 - bloomProgress) * 0.28;
          const gradient = ctx.createRadialGradient(
            splash.x,
            splash.y,
            0,
            splash.x,
            splash.y,
            bloomRadius,
          );
          gradient.addColorStop(0, `rgba(254, 240, 138, ${bloomAlpha})`);
          gradient.addColorStop(0.55, `rgba(234, 179, 8, ${bloomAlpha * 0.65})`);
          gradient.addColorStop(1, "rgba(234, 179, 8, 0)");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(splash.x, splash.y, bloomRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Concentric undulating water wave rings.
        for (const ring of splash.rings) {
          const ringElapsed = elapsed - ring.delay;
          if (ringElapsed <= 0) continue;
          const ringLife = splash.duration - ring.delay;
          const progress = Math.min(1, ringElapsed / ringLife);
          if (progress >= 1) continue;

          const eased = easeOutCubic(progress);
          const radius = 6 + eased * ring.maxRadius;
          const alpha = Math.pow(1 - progress, 1.45) * 0.62;
          const wobbleAmp = (1 - progress) * 4.2 + 0.6;
          const [r, g, b] = RING_COLORS[ring.kind];

          drawOrganicWaveRing(ctx, splash.x, splash.y, radius, wobbleAmp, ring, progress);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.lineWidth = Math.max(0.5, ring.lineWidth * (1 - progress * 0.72));
          ctx.stroke();
        }

        // Tiny splashing water droplets around the impact point.
        for (const drop of splash.droplets) {
          if (elapsed > drop.life) continue;
          const dp = elapsed / drop.life;
          const dist = easeOutCubic(dp) * drop.speed;
          const dx = splash.x + Math.cos(drop.angle) * dist;
          const dy = splash.y + Math.sin(drop.angle) * dist + dp * dp * 10;
          const alpha = (1 - dp) * 0.7;

          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.beginPath();
          ctx.arc(dx, dy, drop.size * (1 - dp * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (splashes.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      triggerElementWaterWave(event.target, event.clientX, event.clientY);

      if (!ctx) return;
      const now = performance.now();
      splashes.push(createSplash(event.clientX, event.clientY, now));

      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    window.addEventListener("resize", resizeCanvas, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointerdown", handlePointerDown);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="water-ripple-canvas" aria-hidden="true" />;
}
