// Finds the player's head, chest and hands in the front camera, on the device.
// Positions come out in rough metres: x to the player's right, y up.
import { PoseLandmarker } from './vendor/vision_bundle.mjs';

const SHOULDERS = 0.36; // metres between an adult's shoulder landmarks
const HEAD_MARKS = [0, 2, 5, 7, 8]; // nose, eyes, ears

// One Euro filter: steady when you are still, quick when you move fast.
class Smooth {
  constructor(minCut, beta) { this.minCut = minCut; this.beta = beta; this.reset(); }
  reset() { this.v = null; this.d = 0; }
  next(x, dt) {
    if (this.v === null) { this.v = x; return x; }
    const a = cut => 1 / (1 + 1 / (2 * Math.PI * cut * dt));
    this.d += a(1.5) * ((x - this.v) / dt - this.d);
    this.v += a(this.minCut + this.beta * Math.abs(this.d)) * (x - this.v);
    return this.v;
  }
}
class Point {
  constructor(minCut, beta) { this.fx = new Smooth(minCut, beta); this.fy = new Smooth(minCut, beta); this.x = this.y = 0; }
  set(x, y, dt) { this.x = this.fx.next(x, dt); this.y = this.fy.next(y, dt); }
  get vx() { return this.fx.d; }
  get vy() { return this.fy.d; }
  reset() { this.fx.reset(); this.fy.reset(); }
}

async function download(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); onBytes(b.length); return b; }
  const reader = r.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length; onBytes(value.length);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}

export class Tracker {
  constructor(video) {
    this.video = video;
    this.head = new Point(1.4, 3);
    this.chest = new Point(1.2, 2.5);
    this.hands = [0, 1].map(() => ({ p: new Point(3, 5), seen: 0, vx: 0, vy: 0 }));
    this.scale = null;   // camera pixels per metre at the player's distance
    this.zero = null;    // where the player stood when centred
    this.lastSeen = -1e9;
    this.frames = []; this.costs = [];
    this.lastFrame = -1; this.lastTime = 0; this.stamp = 0;
    this.mode = 'GPU';
  }

  get width() { return this.video.videoWidth; }
  get height() { return this.video.videoHeight; }

  async openCamera() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60, min: 24 } },
    }).catch(e => {
      if (e.name !== 'OverconstrainedError') throw e;
      return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user' } });
    });
    this.video.srcObject = this.stream;
    await this.video.play();
  }

  async load(onProgress) {
    if (!this.files) {
      const total = 20e6;
      let got = 0;
      const tick = n => { got += n; onProgress(Math.min(1, got / total)); };
      const [model, wasm] = await Promise.all([
        download('vendor/pose_landmarker_lite.task', tick), download('vendor/vision_wasm_internal.wasm', tick)]);
      this.files = { model, wasm: URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })) };
    }
    try { await this.create(this.mode); } catch (e) {
      console.warn('GPU tracking unavailable, using CPU', e);
      this.mode = 'CPU';
      await this.create('CPU');
    }
  }

  async create(delegate) {
    this.pose?.close();
    this.pose = null;
    const loader = new URL('vendor/vision_wasm_internal.js', import.meta.url).href;
    const options = {
      baseOptions: { modelAssetBuffer: this.files.model.slice(), delegate },
      runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    };
    try {
      this.pose = await PoseLandmarker.createFromOptions({ wasmLoaderPath: loader, wasmBinaryPath: this.files.wasm }, options);
    } catch (e) { // some browsers refuse a blob address here, so point at the file itself
      this.pose = await PoseLandmarker.createFromOptions(
        { wasmLoaderPath: loader, wasmBinaryPath: new URL('vendor/vision_wasm_internal.wasm', import.meta.url).href }, options);
    }
    this.mode = delegate;
    this.frames = []; this.costs = [];
  }

  async switchMode() { await this.create(this.mode === 'GPU' ? 'CPU' : 'GPU'); }

  // Call once per drawn frame. Returns true when a new camera picture was read.
  poll(now) {
    const v = this.video;
    if (!this.pose || v.readyState < 2 || v.currentTime === this.lastFrame) return false;
    this.lastFrame = v.currentTime;
    const size = `${v.videoWidth}x${v.videoHeight}`;
    if (this.size !== size) { this.size = size; this.scale = null; this.zero = null; } // the phone was turned
    this.stamp = Math.max(this.stamp + 1, now);
    const t0 = performance.now();
    let found;
    try { found = this.pose.detectForVideo(v, this.stamp).landmarks[0]; } catch (e) { this.error = e; return false; }
    this.costs.push(performance.now() - t0);
    if (this.costs.length > 60) this.costs.shift();
    this.frames.push(now);
    while (now - this.frames[0] > 2000) this.frames.shift();
    this.marks = found || null;
    if (found) this.read(found, now);
    return true;
  }

  read(m, now) {
    const W = this.width, H = this.height;
    const sure = i => m[i].visibility ?? 1;
    if (sure(0) < 0.5 || sure(11) < 0.5 || sure(12) < 0.5) return;
    const dt = Math.min(0.2, Math.max(0.008, (now - this.lastTime) / 1000));
    if (now - this.lastSeen > 600) { this.head.reset(); this.chest.reset(); this.hands.forEach(h => h.p.reset()); }
    this.lastTime = this.lastSeen = now;
    const wide = Math.hypot((m[11].x - m[12].x) * W, (m[11].y - m[12].y) * H) / SHOULDERS;
    // Turning sideways narrows the shoulders, so distance follows them slowly.
    this.scale = this.scale === null ? wide : this.scale + (wide - this.scale) * (1 - Math.exp(-dt / 0.45));
    const s = this.scale, X = p => (0.5 - p.x) * W / s, Y = p => (0.5 - p.y) * H / s;
    let hx = 0, hy = 0;
    for (const i of HEAD_MARKS) { hx += X(m[i]) / HEAD_MARKS.length; hy += Y(m[i]) / HEAD_MARKS.length; }
    this.head.set(hx, hy, dt);
    this.chest.set((X(m[11]) + X(m[12])) / 2, (Y(m[11]) + Y(m[12])) / 2 - 0.12, dt);
    [[15, 17, 19], [16, 18, 20]].forEach(([wrist, pinky, index], i) => {
      const h = this.hands[i];
      if (sure(wrist) < 0.35) return;
      const px = X(m[wrist]) + ((X(m[pinky]) + X(m[index])) / 2 - X(m[wrist])) * 1.2;
      const py = Y(m[wrist]) + ((Y(m[pinky]) + Y(m[index])) / 2 - Y(m[wrist])) * 1.2;
      if (now - h.seen > 400) h.p.reset();
      h.seen = now;
      h.p.set(px, py, dt);
      h.vx = h.p.fx.d; h.vy = h.p.fy.d;
    });
  }

  center() { this.zero = { x: this.head.x, y: this.head.y, scale: this.scale }; }
  visible(now) { return now - this.lastSeen < 450; }
  handsVisible(now) { return this.hands.filter(h => now - h.seen < 300).length; }
  get rate() { return this.frames.length > 1 ? (this.frames.length - 1) / ((this.frames.at(-1) - this.frames[0]) / 1000) : 0; }
  get cost() { return this.costs.length ? [...this.costs].sort((a, b) => a - b)[this.costs.length >> 1] : 0; }
}
