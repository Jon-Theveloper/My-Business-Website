// Hero 3D scene: a laptop and a phone showing a made-up villa booking website,
// with a "new booking" note that pops up beside them. It shows what Webco
// builds: a site that looks right on every screen and takes bookings.
// Loaded lazily by motion.js only when the hero is on screen, WebGL works and
// the visitor hasn't asked for less motion. A still picture shows otherwise.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color, CanvasTexture, SRGBColorSpace,
  PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, Mesh,
  AmbientLight, DirectionalLight, HemisphereLight,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawLaptop, drawPhone, drawToast } from './screens.js';

const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

const screenTexture = (w, h, draw, anisotropy) => {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  const paint = (state) => {
    draw(ctx, w, h, state);
    tex.needsUpdate = true;
  };
  paint(false);
  return { tex, paint };
};

export const buildDevices = (anisotropy = 4) => {
  const body = new MeshStandardMaterial({ color: new Color('#3a2a6e'), metalness: 0.55, roughness: 0.38 });
  const deck = new MeshStandardMaterial({ color: new Color('#251a4d'), metalness: 0.3, roughness: 0.6 });
  const gold = new MeshStandardMaterial({ color: new Color('#f5a300'), metalness: 0.5, roughness: 0.35, emissive: new Color('#f5a300'), emissiveIntensity: 0.25 });

  const laptopScreen = screenTexture(1024, 600, drawLaptop, anisotropy);
  const phoneScreen = screenTexture(380, 800, drawPhone, anisotropy);
  const toastScreen = screenTexture(512, 160, drawToast, anisotropy);
  const screenMat = (tex) => new MeshBasicMaterial({ map: tex, toneMapped: false });

  const devices = new Group();

  // Laptop: base, keyboard deck, trackpad, and a lid hinged at the back edge.
  const laptop = new Group();
  const base = new Mesh(new RoundedBoxGeometry(3.4, 0.12, 2.2, 3, 0.05), body);
  laptop.add(base);
  const keys = new Mesh(new PlaneGeometry(3.0, 1.0), deck);
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.062, -0.35);
  const pad = new Mesh(new PlaneGeometry(1.0, 0.55), deck);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.062, 0.55);
  laptop.add(keys, pad);
  const hinge = new Group();
  hinge.position.set(0, 0.06, -1.08);
  hinge.rotation.x = -0.32;
  const lid = new Mesh(new RoundedBoxGeometry(3.4, 2.08, 0.08, 3, 0.04), body);
  lid.position.set(0, 1.04, 0);
  const screen = new Mesh(new PlaneGeometry(3.16, 1.85), screenMat(laptopScreen.tex));
  screen.position.set(0, 1.06, 0.042);
  hinge.add(lid, screen);
  laptop.add(hinge);
  laptop.position.set(-0.35, -0.75, 0);
  devices.add(laptop);

  // Phone standing in front, turned a little toward the visitor.
  const phone = new Group();
  phone.add(new Mesh(new RoundedBoxGeometry(0.98, 2.02, 0.1, 4, 0.12), body));
  const phoneGlass = new Mesh(new PlaneGeometry(0.88, 1.85), screenMat(phoneScreen.tex));
  phoneGlass.position.z = 0.052;
  phone.add(phoneGlass);
  phone.position.set(2.2, -0.05, 0.85);
  phone.rotation.set(-0.08, -0.38, 0.04);
  devices.add(phone);

  // "New booking" note with a gold edge.
  const toast = new Group();
  const edge = new Mesh(new RoundedBoxGeometry(1.72, 0.56, 0.05, 3, 0.1), gold);
  const note = new Mesh(new PlaneGeometry(1.6, 0.5), new MeshBasicMaterial({ map: toastScreen.tex, transparent: true, toneMapped: false }));
  note.position.z = 0.03;
  toast.add(edge, note);
  toast.position.set(-1.7, 1.72, 0.9);
  toast.rotation.set(0, 0.3, -0.04);
  devices.add(toast);

  return { devices, laptopScreen, phoneScreen, toast, phone, laptop };
};

export const addLights = (scene) => {
  scene.add(new AmbientLight(0xffffff, 0.5));
  scene.add(new HemisphereLight(0xe6dcff, 0x1a0c3d, 1.1));
  const key = new DirectionalLight(0xfff1d6, 1.6);
  key.position.set(3, 5, 6);
  scene.add(key);
  const fill = new DirectionalLight(0xb89cff, 0.9);
  fill.position.set(-5, 2, 3);
  scene.add(fill);
};

export const placeCamera = (camera) => {
  camera.position.set(0.3, 1.5, 8.2);
  camera.lookAt(0.2, 0.2, 0);
};

export const mountHero3D = (host, hero) => {
  const small = innerWidth < 900;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1.6, 0.1, 50);
  placeCamera(camera);
  addLights(scene);

  const kit = buildDevices(renderer.capabilities.getMaxAnisotropy());
  const rig = new Group();
  rig.add(kit.devices);
  rig.rotation.y = -0.28;
  scene.add(rig);

  // Fonts may finish loading after the first drawing, so draw the screens again.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { kit.laptopScreen.paint(false); kit.phoneScreen.paint(false); });
  }

  const resize = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      target.x = (e.clientY / innerHeight - 0.5) * 0.25;
      target.y = (e.clientX / innerWidth - 0.5) * 0.5;
    }, { passive: true });
  }

  let visible = true;
  let raf = 0;
  let last = performance.now();
  let t = 0;
  let glow = false;

  const frame = (time) => {
    raf = 0;
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    t += dt;

    const rect = hero.getBoundingClientRect();
    const out = Math.min(Math.max(-rect.top / Math.max(rect.height, 1), 0), 1);

    now.x += (target.x - now.x) * 0.06;
    now.y += (target.y - now.y) * 0.06;
    rig.rotation.x = now.x + out * 0.25;
    rig.rotation.y = -0.28 + now.y + Math.sin(t * 0.35) * 0.08 + out * 0.5;
    rig.position.y = Math.sin(t * 0.8) * 0.06;

    kit.phone.position.y = -0.05 + Math.sin(t * 1.1 + 1) * 0.07;

    // The booking note pops in, stays, then hides, on a 6 second loop.
    const k = t % 6;
    const show = k < 0.4 ? k / 0.4 : k < 4 ? 1 : k < 4.4 ? 1 - (k - 4) / 0.4 : 0;
    const s = show <= 0 ? 0.001 : 1 - Math.pow(1 - show, 3) + Math.sin(show * Math.PI) * 0.08;
    kit.toast.scale.setScalar(s);
    kit.toast.position.y = 1.72 + Math.sin(t * 1.4) * 0.05;

    // The booking buttons on both screens light up while the note shows.
    const want = k < 4;
    if (want !== glow) {
      glow = want;
      kit.laptopScreen.paint(glow);
      kit.phoneScreen.paint(glow);
    }

    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); });
  io.observe(hero);
  document.addEventListener('visibilitychange', start);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    visible = false;
    host.classList.remove('on');
    if (host.parentElement) host.parentElement.classList.remove('live');
  });

  frame(performance.now());
  requestAnimationFrame(() => {
    host.classList.add('on');
    if (host.parentElement) host.parentElement.classList.add('live');
  });
  return { renderer, io, ro };
};
