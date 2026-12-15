// Orbital starfield. Pauses when hidden/off-screen; draws one still frame for reduced motion.
interface Star { x: number; y: number; r: number; tw: number; z: number }
interface Planet { orbit: number; speed: number; phase: number; size: number; color: string }

export function startSky(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, stars: Star[] = [];
  let mx = 0, my = 0, tx = 0, ty = 0;
  const planets: Planet[] = [
    { orbit: 0.16, speed: 0.00042, phase: 0.5, size: 4, color: "#5eead4" },
    { orbit: 0.26, speed: 0.00026, phase: 2.4, size: 6, color: "#a78bfa" },
    { orbit: 0.37, speed: 0.00017, phase: 4.1, size: 3.5, color: "#f472b6" },
    { orbit: 0.5, speed: 0.0001, phase: 1.2, size: 5, color: "#fbbf24" },
  ];

  function resize() {
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(220, (w * h) / 7000));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.2 + 0.2, tw: Math.random() * 6.28, z: Math.random() * 0.8 + 0.2 }));
  }

  function frame(t: number) {
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    ctx!.clearRect(0, 0, w, h);
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw + t * 0.0008 * s.z));
      ctx!.globalAlpha = a * s.z;
      ctx!.fillStyle = "#dbeafe";
      ctx!.beginPath();
      ctx!.arc(s.x + tx * 18 * s.z, s.y + ty * 18 * s.z - (scrollY * 0.05 * s.z) % h, s.r, 0, 6.283);
      ctx!.fill();
    }
    // orbital system, anchored top-right on desktop, top-center on mobile
    const cx = (w > 820 ? w * 0.78 : w * 0.5) + tx * 30;
    const cy = (w > 820 ? h * 0.42 : h * 0.2) + ty * 30 - scrollY * 0.25;
    const base = Math.max(w, h);
    ctx!.globalAlpha = 1;
    const sun = ctx!.createRadialGradient(cx, cy, 0, cx, cy, base * 0.09);
    sun.addColorStop(0, "rgba(94,234,212,0.55)");
    sun.addColorStop(0.4, "rgba(167,139,250,0.18)");
    sun.addColorStop(1, "rgba(167,139,250,0)");
    ctx!.fillStyle = sun;
    ctx!.beginPath(); ctx!.arc(cx, cy, base * 0.09, 0, 6.283); ctx!.fill();
    for (const p of planets) {
      const rx = base * p.orbit, ry = rx * 0.38;
      ctx!.strokeStyle = "rgba(148,163,184,0.14)";
      ctx!.lineWidth = 1;
      ctx!.beginPath(); ctx!.ellipse(cx, cy, rx, ry, -0.35, 0, 6.283); ctx!.stroke();
      const ang = p.phase + t * p.speed;
      const ex = Math.cos(ang) * rx, ey = Math.sin(ang) * ry;
      const px = cx + ex * Math.cos(-0.35) - ey * Math.sin(-0.35);
      const py = cy + ex * Math.sin(-0.35) + ey * Math.cos(-0.35);
      const g = ctx!.createRadialGradient(px, py, 0, px, py, p.size * 4);
      g.addColorStop(0, p.color); g.addColorStop(1, "transparent");
      ctx!.fillStyle = g; ctx!.globalAlpha = 0.5;
      ctx!.beginPath(); ctx!.arc(px, py, p.size * 4, 0, 6.283); ctx!.fill();
      ctx!.globalAlpha = 1; ctx!.fillStyle = p.color;
      ctx!.beginPath(); ctx!.arc(px, py, p.size, 0, 6.283); ctx!.fill();
    }
  }

  resize();
  addEventListener("resize", resize, { passive: true });
  if (reduced) { frame(0); return; }
  addEventListener("pointermove", (e) => { mx = e.clientX / w - 0.5; my = e.clientY / h - 0.5; }, { passive: true });
  addEventListener("scroll", () => { if (!running) frame(performance.now()); }, { passive: true });
  let running = true;
  const loop = (t: number) => { if (!running) return; frame(t); requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(loop);
  });
  requestAnimationFrame(loop);
}
