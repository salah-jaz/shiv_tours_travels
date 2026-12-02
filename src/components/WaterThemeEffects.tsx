import { useEffect, useRef } from "react";

interface ClickPulseRing {
  delay: number;
  maxRadius: number;
  lineWidth: number;
  kind: "accent" | "halo";
}

interface ClickPulse {
  x: number;
  y: number;
  startTime: number;
  duration: number;
  rings: ClickPulseRing[];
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
  ".leads-stage-pill",
  ".leads-priority-chip",
  ".leads-subtab-btn",
].join(", ");

function createClickPulse(x: number, y: number, now: number): ClickPulse {
  return {
    x,
    y,
    startTime: now,
    duration: 340,
    rings: [
      {
        delay: 0,
        maxRadius: 24,
        lineWidth: 1.4,
        kind: "accent",
      },
      {
        delay: 35,
        maxRadius: 15,
        lineWidth: 1,
        kind: "halo",
      },
    ],
  };
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

const clickFeedbackTimers = new WeakMap<HTMLElement, number>();

function triggerElementWaterWave(target: EventTarget | null, clientX: number, clientY: number) {
  if (!(target instanceof Element)) return;
  const interactiveEl = target.closest(INTERACTIVE_SELECTOR);
  if (!(interactiveEl instanceof HTMLElement)) return;
  if ((interactiveEl as HTMLButtonElement).disabled) return;

  const rect = interactiveEl.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    const relX = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    interactiveEl.style.setProperty("--water-x", `${relX.toFixed(1)}%`);
    interactiveEl.style.setProperty("--water-y", `${relY.toFixed(1)}%`);
  }

  interactiveEl.classList.remove("water-click-wave");
  // Force reflow so rapid consecutive clicks replay the tactile feedback cleanly.
  void interactiveEl.offsetWidth;
  interactiveEl.classList.add("water-click-wave");

  const prevTimer = clickFeedbackTimers.get(interactiveEl);
  if (prevTimer !== undefined) window.clearTimeout(prevTimer);
  const timerId = window.setTimeout(() => {
    interactiveEl.classList.remove("water-click-wave");
    clickFeedbackTimers.delete(interactiveEl);
  }, 340);
  clickFeedbackTimers.set(interactiveEl, timerId);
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

    const pulses: ClickPulse[] = [];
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
      const isDark = document.documentElement.classList.contains("dark");

      for (let i = pulses.length - 1; i >= 0; i--) {
        const pulse = pulses[i];
        if (!pulse) continue;
        const elapsed = now - pulse.startTime;

        if (elapsed > pulse.duration) {
          pulses.splice(i, 1);
          continue;
        }

        // Subtle, refined soft click halo right at the cursor origin.
        if (elapsed < 220) {
          const haloProgress = elapsed / 220;
          const haloRadius = 3 + easeOutQuart(haloProgress) * 14;
          const haloAlpha = (1 - haloProgress) * (isDark ? 0.16 : 0.12);
          const gradient = ctx.createRadialGradient(
            pulse.x,
            pulse.y,
            0,
            pulse.x,
            pulse.y,
            haloRadius,
          );
          gradient.addColorStop(0, `rgba(234, 88, 12, ${haloAlpha})`);
          gradient.addColorStop(1, "rgba(234, 88, 12, 0)");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp concentric hairline cursor confirmation ring.
        for (const ring of pulse.rings) {
          const ringElapsed = elapsed - ring.delay;
          if (ringElapsed <= 0) continue;
          const ringLife = pulse.duration - ring.delay;
          const progress = Math.min(1, ringElapsed / ringLife);
          if (progress >= 1) continue;

          const eased = easeOutQuart(progress);
          const radius = 3 + eased * ring.maxRadius;
          const alpha =
            ring.kind === "accent"
              ? Math.pow(1 - progress, 1.8) * (isDark ? 0.44 : 0.34)
              : Math.pow(1 - progress, 1.8) * (isDark ? 0.22 : 0.16);
          const strokeRgb =
            ring.kind === "accent" ? "234, 88, 12" : isDark ? "255, 255, 255" : "15, 23, 42";

          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${strokeRgb}, ${alpha})`;
          ctx.lineWidth = Math.max(0.65, ring.lineWidth * (1 - progress * 0.4));
          ctx.stroke();
        }
      }

      if (pulses.length > 0) {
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
      pulses.push(createClickPulse(event.clientX, event.clientY, now));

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
