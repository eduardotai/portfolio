// Three.js scene: Eduardo at the center, one planet per project. Loaded on demand (separate chunk).
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Clock, Color, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh,
  MeshStandardMaterial, PerspectiveCamera, PointLight, AmbientLight, Points, PointsMaterial, Raycaster, Scene,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, WebGLRenderer,
} from "three";
import { PROJECTS } from "./content.ts";

function glowTexture(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(0.35, color + "66");
  grd.addColorStop(1, "transparent");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

function circleAvatar(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.closePath(); g.clip();
  g.drawImage(img, 0, 0, 256, 256);
  g.lineWidth = 10; g.strokeStyle = "rgba(255,255,255,.35)"; g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export async function mount(root: HTMLElement, onPick: (id: string) => void) {
  const canvas = document.createElement("canvas");
  canvas.className = "solar-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const tip = document.getElementById("solar-tip")!;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 200);
  camera.position.set(0, 13, 26);
  camera.lookAt(0, 0, 0);
  scene.add(new AmbientLight(0xffffff, 0.35));
  const sunLight = new PointLight(0xffffff, 260, 0, 1.6);
  scene.add(sunLight);

  // center: glowing sun + Eduardo's avatar
  const sunGlow = new Sprite(new SpriteMaterial({ map: glowTexture("#5eead4"), blending: AdditiveBlending, depthWrite: false, transparent: true }));
  sunGlow.scale.set(9, 9, 1);
  scene.add(sunGlow);
  const img = await new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = "/avatar.jpg"; });
  const avatar = new Sprite(new SpriteMaterial({ map: circleAvatar(img), transparent: true }));
  avatar.scale.set(3.2, 3.2, 1);
  scene.add(avatar);

  // stars
  const starPos: number[] = [];
  for (let i = 0; i < 500; i++) {
    const r = 60 + Math.random() * 40, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    starPos.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
  }
  const sg = new BufferGeometry();
  sg.setAttribute("position", new Float32BufferAttribute(starPos, 3));
  scene.add(new Points(sg, new PointsMaterial({ color: 0xdbeafe, size: 0.18, transparent: true, opacity: 0.8 })));

  // planets
  const system = new Group();
  system.rotation.x = 0.12;
  scene.add(system);
  const planets: { mesh: Mesh; id: string; name: string; r: number; speed: number; phase: number; y: number }[] = [];
  PROJECTS.forEach((p, i) => {
    const r = 4.2 + i * 0.95;
    const size = (p.featured ? 0.62 : 0.42) + (i % 3) * 0.04;
    const mesh = new Mesh(new SphereGeometry(size, 28, 20), new MeshStandardMaterial({ color: new Color(p.accent), emissive: new Color(p.accent), emissiveIntensity: 0.28, roughness: 0.55, metalness: 0.1 }));
    const glow = new Sprite(new SpriteMaterial({ map: glowTexture(p.accent), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    glow.scale.set(size * 5, size * 5, 1);
    mesh.add(glow);
    system.add(mesh);
    const pts: number[] = [];
    for (let a = 0; a <= 128; a++) { const t = (a / 128) * Math.PI * 2; pts.push(Math.cos(t) * r, 0, Math.sin(t) * r); }
    const og = new BufferGeometry();
    og.setAttribute("position", new Float32BufferAttribute(pts, 3));
    system.add(new Line(og, new LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16 })));
    planets.push({ mesh, id: p.id, name: p.name, r, speed: 0.22 / Math.sqrt(r) , phase: i * 2.399, y: 0 });
  });

  root.prepend(canvas);
  root.classList.add("has-3d");

  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, w < 600 ? 22 : 13, w < 600 ? 34 : 26);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(root);

  // hover + click
  const ray = new Raycaster();
  const ptr = new Vector2(9, 9);
  let hovered: (typeof planets)[number] | null = null;
  let tilt = 0, tiltTarget = 0;
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tiltTarget = ptr.x * 0.35;
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(planets.map((p) => p.mesh), false)[0];
    hovered = hit ? planets.find((p) => p.mesh === hit.object) ?? null : null;
    canvas.style.cursor = hovered ? "pointer" : "";
    if (hovered) {
      tip.hidden = false;
      tip.textContent = hovered.name;
      tip.style.transform = "translate(" + (e.clientX - r.left + 14) + "px," + (e.clientY - r.top - 10) + "px)";
    } else tip.hidden = true;
  };
  canvas.addEventListener("pointermove", pick);
  canvas.addEventListener("pointerleave", () => { hovered = null; tip.hidden = true; tiltTarget = 0; });
  canvas.addEventListener("click", (e) => { pick(e as PointerEvent); if (hovered) onPick(hovered.id); });

  // only animate while visible
  let visible = true, raf = 0;
  const clock = new Clock();
  let t = 0;
  const frame = () => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    tilt += (tiltTarget - tilt) * 0.05;
    system.rotation.y = tilt;
    for (const p of planets) {
      const a = p.phase + t * p.speed * (hovered === p ? 0.15 : 1);
      p.mesh.position.set(Math.cos(a) * p.r, 0, Math.sin(a) * p.r);
      p.mesh.rotation.y += dt * 0.6;
      const s = hovered === p ? 1.35 : 1;
      p.mesh.scale.lerp({ x: s, y: s, z: s } as never, 0.15);
    }
    sunGlow.material.rotation += dt * 0.1;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && visible && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((en) => { visible = en.some((x) => x.isIntersecting); kick(); }).observe(root);
  document.addEventListener("visibilitychange", kick);
  kick();
  // expose for tests: project screen positions
  (root as HTMLElement & { __planetAt?: (id: string) => { x: number; y: number } | null }).__planetAt = (id) => {
    const p = planets.find((x) => x.id === id);
    if (!p) return null;
    const v = p.mesh.getWorldPosition(p.mesh.position.clone()).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };
}
