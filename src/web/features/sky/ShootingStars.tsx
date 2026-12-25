import { useEffect, useRef } from 'react';

// One circle about the viewport centre. Timed by clock, so a fast screen does not speed it up.
const CIRCLE_MS = 10_000;
const TRAIL_POINTS = 45;
const TRAIL_STEP_MS = 1000 / 60;

type Star = { radius: number; angle: number; hue: number; born: number };

type Size = { width: number; height: number };

function draw(context: CanvasRenderingContext2D, star: Star, age: number, size: Size) {
  const progress = age / CIRCLE_MS;
  // Fades in over the first 10% and out over the last 15%.
  const alpha = Math.max(0, progress < 0.1 ? progress / 0.1 : progress > 0.85 ? (1 - progress) / 0.15 : 1);
  const point = (at: number) => {
    const angle = star.angle + (at / CIRCLE_MS) * Math.PI * 2;
    return { x: size.width / 2 + star.radius * Math.cos(angle), y: size.height / 2 + star.radius * Math.sin(angle) };
  };
  const head = point(age);
  const tail = point(Math.max(0, age - (TRAIL_POINTS - 1) * TRAIL_STEP_MS));
  const hue = Math.floor(star.hue + age / TRAIL_STEP_MS) % 360;
  const lead = (hue + 25) % 360;

  const trail = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
  trail.addColorStop(0, `hsla(${hue}, 100%, 65%, 0)`);
  trail.addColorStop(0.5, `hsla(${hue}, 100%, 65%, ${alpha * 0.35})`);
  trail.addColorStop(0.85, `hsla(${lead}, 100%, 75%, ${alpha * 0.75})`);
  trail.addColorStop(1, `hsla(${lead}, 100%, 90%, ${alpha})`);
  context.strokeStyle = trail;
  context.lineWidth = 2.6;
  context.beginPath();
  context.moveTo(tail.x, tail.y);
  for (let step = TRAIL_POINTS - 2; step >= 0; step--) {
    const next = point(Math.max(0, age - step * TRAIL_STEP_MS));
    context.lineTo(next.x, next.y);
  }
  context.stroke();

  const glow = context.createRadialGradient(head.x, head.y, 0, head.x, head.y, 7);
  glow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
  glow.addColorStop(0.35, `hsla(${lead}, 100%, 80%, ${alpha * 0.8})`);
  glow.addColorStop(1, `hsla(${lead}, 100%, 60%, 0)`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(head.x, head.y, 7, 0, Math.PI * 2);
  context.fill();
}

export default function ShootingStars({ contained = false }: { contained?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    let stars: Star[] = [];
    let frame = 0;
    let timer = 0;

    // The page's sky fills the window; the preview fills its own box.
    const size = (): Size => contained
      ? { width: element!.clientWidth, height: element!.clientHeight }
      : { width: window.innerWidth, height: window.innerHeight };

    function resize() {
      Object.assign(element!, size());
    }

    // The frame loop runs only while a star is in flight.
    function loop(now: number) {
      context!.clearRect(0, 0, element!.width, element!.height);
      stars = stars.filter((star) => now - star.born < CIRCLE_MS);
      // A hidden sky (behind a fullscreen view) has no size; skip the drawing.
      if (element!.clientWidth) for (const star of stars) draw(context!, star, Math.max(0, now - star.born), element!);
      frame = stars.length ? requestAnimationFrame(loop) : 0;
    }

    function spawn() {
      stars.push({
        radius: Math.min(element!.width, element!.height) * (0.15 + Math.random() * 0.4),
        angle: Math.random() * Math.PI * 2,
        hue: Math.random() * 360,
        born: performance.now(),
      });
      if (!frame) frame = requestAnimationFrame(loop);
      timer = window.setTimeout(spawn, 17_000 + Math.random() * 6_000);
    }

    resize();
    window.addEventListener('resize', resize);
    timer = window.setTimeout(spawn, 6_000);
    return () => {
      window.removeEventListener('resize', resize);
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [contained]);

  return <canvas ref={canvas} className="sky__shooting" />;
}
