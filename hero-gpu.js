// Webco hero background.
// 1) WebGPU: a slow flowing purple field with gold highlights (WGSL fragment shader).
// 2) Fallback: a light 2D canvas of drifting dots and lines.
// It is optional: the hero looks right on its solid purple without either.
// Returns { mode, pause(), play(), destroy() } or null if nothing could start.

const SHADER = /* wgsl */ `
struct U {
  res : vec2f,
  time : f32,
  still : f32,
  c1 : vec4f,
  c2 : vec4f,
  c3 : vec4f,
};
@group(0) @binding(0) var<uniform> u : U;

@vertex
fn vs(@builtin(vertex_index) i : u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[i], 0.0, 1.0);
}

fn hash(p : vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn noise(p : vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), w.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), w.x), w.y);
}
fn fbm(p : vec2f) -> f32 {
  var v = 0.0;
  var a = 0.5;
  var q = p;
  for (var k = 0; k < 5; k++) {
    v += a * noise(q);
    q = q * 2.02 + vec2f(7.3, 1.7);
    a *= 0.5;
  }
  return v;
}

@fragment
fn fs(@builtin(position) pos : vec4f) -> @location(0) vec4f {
  let uv = pos.xy / u.res;
  let asp = u.res.x / u.res.y;
  let p = vec2f(uv.x * asp, uv.y) * 2.0;
  let t = u.time * 0.05;
  let q = vec2f(fbm(p + vec2f(t, 0.0)), fbm(p + vec2f(5.2, 1.3) - vec2f(0.0, t)));
  let r = fbm(p + 2.0 * q + vec2f(t * 0.6, 0.0));
  var col = mix(u.c1.rgb, u.c2.rgb, smoothstep(0.15, 0.85, r));
  let g = smoothstep(0.58, 0.92, r * (0.55 + q.x));
  col = mix(col, u.c3.rgb, g * 0.36);
  let vig = smoothstep(1.25, 0.25, length(uv - vec2f(0.5, 0.5)));
  col = col * (0.7 + 0.3 * vig);
  return vec4f(col, 1.0);
}
`;

const hex = (h) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1];
};

export async function startHeroBackground(canvas, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = { c1: '#14092e', c2: '#321678', c3: '#e0a82e', ...opts.colors };
  const state = { raf: 0, playing: !reduce, dead: false, visible: true };
  let io;

  const gpu = await tryWebGPU(canvas, colors, reduce, state).catch(() => null);
  const api = gpu || fallback2D(canvas, reduce, state);
  if (!api) return null;

  // Pause when the hero is off screen or the tab is hidden.
  io = new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; api.sync(); }, { threshold: 0 });
  io.observe(canvas);
  document.addEventListener('visibilitychange', api.sync);

  return {
    mode: api.mode,
    reduced: reduce,
    play() { state.playing = true; api.sync(); },
    pause() { state.playing = false; api.sync(); },
    isPlaying: () => state.playing,
    destroy() {
      state.dead = true; cancelAnimationFrame(state.raf); io && io.disconnect();
      document.removeEventListener('visibilitychange', api.sync); api.destroy && api.destroy();
    },
  };
}

async function tryWebGPU(canvas, colors, reduce, state) {
  if (!('gpu' in navigator)) return null;
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  const ctx = canvas.getContext('webgpu');
  if (!ctx) return null;
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });

  const module = device.createShaderModule({ code: SHADER });
  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'vs' },
    fragment: { module, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  });
  const buf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const bind = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: buf } }] });
  const data = new Float32Array(16);
  data.set(hex(colors.c1), 4); data.set(hex(colors.c2), 8); data.set(hex(colors.c3), 12);

  let lost = false;
  device.lost.then(() => { lost = true; });
  const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.75; // render below native for speed

  function resize() {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    data[0] = canvas.width; data[1] = canvas.height;
  }
  const t0 = performance.now();
  function frame(now) {
    if (state.dead || lost) return;
    resize();
    data[2] = (now - t0) / 1000;
    device.queue.writeBuffer(buf, 0, data);
    const enc = device.createCommandEncoder();
    const pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
    pass.setPipeline(pipeline); pass.setBindGroup(0, bind); pass.draw(3); pass.end();
    device.queue.submit([enc.finish()]);
    if (state.playing && state.visible && !document.hidden) state.raf = requestAnimationFrame(frame);
    else state.raf = 0;
  }
  const ro = new ResizeObserver(() => { if (!state.raf) requestAnimationFrame(frame); });
  ro.observe(canvas);
  data[2] = 12; // a pleasant still frame for reduced motion
  state.raf = requestAnimationFrame(frame);

  return {
    mode: 'webgpu',
    sync() { if (!state.raf && state.playing && state.visible && !document.hidden) state.raf = requestAnimationFrame(frame); },
    destroy() { ro.disconnect(); buf.destroy(); device.destroy(); },
  };
}

function fallback2D(canvas, reduce, state) {
  const x = canvas.getContext('2d');
  if (!x) return null;
  let W = 0, H = 0, P = [];
  function size() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(60, Math.round((W * H) / 22000));
    P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.5 + .8, g: Math.random() < .18 }));
  }
  function draw() {
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (state.playing) { p.x += p.vx; p.y += p.vy; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10; }
      for (let j = i + 1; j < P.length; j++) {
        const q = P[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
        if (d < 130) { x.strokeStyle = `rgba(143,91,255,${(1 - d / 130) * .3})`; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
      }
      x.fillStyle = p.g ? 'rgba(242,181,51,.85)' : 'rgba(167,123,255,.6)';
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
    }
    if (state.playing && state.visible && !document.hidden) state.raf = requestAnimationFrame(draw); else state.raf = 0;
  }
  size();
  const ro = new ResizeObserver(() => { size(); if (!state.raf) draw(); });
  ro.observe(canvas);
  draw();
  return {
    mode: '2d',
    sync() { if (!state.raf && state.playing && state.visible && !document.hidden) state.raf = requestAnimationFrame(draw); },
    destroy() { ro.disconnect(); },
  };
}
