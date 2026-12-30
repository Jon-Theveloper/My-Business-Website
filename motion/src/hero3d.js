// Hero 3D scene: a faceted purple crystal inside a gold wire shell, two gold
// orbit rings and a ring of gold sparkles. Loaded lazily by motion.js only when
// the hero is on screen, WebGL works and the visitor hasn't asked for less motion.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Color,
  IcosahedronGeometry, TorusGeometry, EdgesGeometry, BufferGeometry, Float32BufferAttribute,
  MeshStandardMaterial, LineBasicMaterial, PointsMaterial,
  Mesh, LineSegments, Points,
  AmbientLight, DirectionalLight, PointLight, HemisphereLight,
} from 'three';

const readColors = () => {
  const s = getComputedStyle(document.documentElement);
  return {
    purple: s.getPropertyValue('--purple').trim() || '#5a2bd6',
    purple2: s.getPropertyValue('--purple-2').trim() || '#8a5cff',
    gold: s.getPropertyValue('--accent').trim() || '#f5a300',
  };
};

export const mountHero3D = (host, hero) => {
  const small = innerWidth < 900;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0, 7.2);

  const c = readColors();
  const crystalMat = new MeshStandardMaterial({ color: new Color(c.purple), emissive: new Color(c.purple2), emissiveIntensity: 0.22, metalness: 0.2, roughness: 0.42, flatShading: true });
  const goldMat = new MeshStandardMaterial({ color: new Color(c.gold), emissive: new Color(c.gold), emissiveIntensity: 0.35, metalness: 0.45, roughness: 0.35 });
  const wireMat = new LineBasicMaterial({ color: new Color(c.gold), transparent: true, opacity: 0.55 });
  const sparkMat = new PointsMaterial({ color: new Color(c.gold), size: small ? 0.05 : 0.04, transparent: true, opacity: 0.9, depthWrite: false });

  const rig = new Group();
  scene.add(rig);

  const crystal = new Mesh(new IcosahedronGeometry(1.15, small ? 0 : 1), crystalMat);
  rig.add(crystal);

  const shell = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(1.55, 1)), wireMat);
  rig.add(shell);

  const ringA = new Mesh(new TorusGeometry(2.1, 0.022, 8, small ? 96 : 160), goldMat);
  ringA.rotation.set(1.2, 0.3, 0);
  const ringB = new Mesh(new TorusGeometry(2.45, 0.014, 8, small ? 96 : 160), goldMat);
  ringB.rotation.set(1.75, -0.55, 0.4);
  rig.add(ringA, ringB);

  const count = small ? 120 : 220;
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * 1.1;
    pts[i * 3] = Math.cos(a) * r;
    pts[i * 3 + 1] = (Math.random() - 0.5) * 1.6;
    pts[i * 3 + 2] = Math.sin(a) * r;
  }
  const sparkGeo = new BufferGeometry();
  sparkGeo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const sparks = new Points(sparkGeo, sparkMat);
  sparks.rotation.x = 0.35;
  rig.add(sparks);

  scene.add(new AmbientLight(0xffffff, 0.35));
  scene.add(new HemisphereLight(0xd9c8ff, 0x1a0c3d, 0.9));
  const key = new DirectionalLight(0xfff1d6, 1.3);
  key.position.set(3, 4, 5);
  scene.add(key);
  const fill = new DirectionalLight(0xb89cff, 0.8);
  fill.position.set(-4, 1, 3);
  scene.add(fill);
  const rim = new PointLight(new Color(c.purple2), 30, 20);
  rim.position.set(-3.5, -1.5, 2.5);
  scene.add(rim);

  const applyColors = () => {
    const k = readColors();
    crystalMat.color.set(k.purple);
    crystalMat.emissive.set(k.purple2);
    goldMat.color.set(k.gold);
    goldMat.emissive.set(k.gold);
    wireMat.color.set(k.gold);
    sparkMat.color.set(k.gold);
    rim.color.set(k.purple2);
  };
  document.addEventListener('themechange', applyColors);
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  darkQuery.addEventListener('change', applyColors);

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

  // Pointer tilt only on mouse/trackpad; touch screens get the idle spin.
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onPointer = (e) => {
    target.x = (e.clientY / innerHeight - 0.5) * 0.6;
    target.y = (e.clientX / innerWidth - 0.5) * 0.9;
  };
  if (finePointer) addEventListener('pointermove', onPointer, { passive: true });

  let visible = true;
  let raf = 0;
  let last = performance.now();
  let t = 0;

  const frame = (time) => {
    raf = 0;
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    t += dt;

    // 0 while the hero sits at the top, 1 once it has scrolled away.
    const rect = hero.getBoundingClientRect();
    const out = Math.min(Math.max(-rect.top / Math.max(rect.height, 1), 0), 1);

    now.x += (target.x - now.x) * 0.06;
    now.y += (target.y - now.y) * 0.06;

    rig.rotation.x = now.x + out * 0.8;
    rig.rotation.y = now.y + t * 0.18 + out * 1.6;
    rig.position.y = Math.sin(t * 0.9) * 0.12 + out * 1.2;
    const scale = 1 - out * 0.35;
    rig.scale.setScalar(scale);

    crystal.rotation.y = t * 0.35;
    crystal.rotation.z = Math.sin(t * 0.4) * 0.2;
    shell.rotation.y = -t * 0.12;
    shell.rotation.x = t * 0.07;
    ringA.rotation.z = t * 0.45;
    ringB.rotation.z = -t * 0.3;
    sparks.rotation.y = t * 0.08;

    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  // Stop drawing when the hero is off screen or the tab is in the background.
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  io.observe(hero);
  document.addEventListener('visibilitychange', start);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    visible = false;
    host.classList.remove('on');
    document.documentElement.classList.remove('has-3d');
  });

  frame(performance.now());
  requestAnimationFrame(() => {
    host.classList.add('on');
    document.documentElement.classList.add('has-3d');
  });
  return { renderer, io, ro };
};
