// The studio: renderer, camera, lights, floor, ambient occlusion and the turntable.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export const VIEWS = {
  full: { pos: [1.1, 1.2, 4.6], target: [0, 0.88, 0] },
  front: { pos: [0, 1.1, 4.7], target: [0, 0.88, 0] },
  back: { pos: [0.5, 1.25, -4.6], target: [0, 0.9, 0] },
  upper: { pos: [0.7, 1.5, 2.3], target: [0, 1.3, 0] },
  head: { pos: [0.45, 1.72, 1.05], target: [0, 1.62, 0] },
  feet: { pos: [0.6, 0.45, 1.6], target: [0, 0.25, 0] },
};

export class Stage {
  constructor(canvas, { quality = "high" } = {}) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x0b0d11, 1);

    const scene = (this.scene = new THREE.Scene());
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
    this.camera.position.set(...VIEWS.full.pos);
    const c = (this.controls = new OrbitControls(this.camera, canvas));
    c.target.set(...VIEWS.full.target);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.minDistance = 0.6;
    c.maxDistance = 7;
    c.maxPolarAngle = Math.PI * 0.53;
    c.enablePan = true;
    c.screenSpacePanning = true;

    // Key, fill, two rims and a soft top light.
    const key = (this.key = new THREE.DirectionalLight(0xfff1e0, 2.6));
    key.position.set(2.2, 4.2, 3.0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -1.2; key.shadow.camera.right = 1.2;
    key.shadow.camera.top = 2.2; key.shadow.camera.bottom = -0.3;
    key.shadow.camera.near = 1; key.shadow.camera.far = 10;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc8d8ff, 0.7);
    fill.position.set(-3, 2, 2.5);
    scene.add(fill);
    this.rimA = new THREE.SpotLight(0xffffff, 28, 10, 0.5, 0.6, 1.6);
    this.rimA.position.set(-1.8, 2.6, -2.4);
    this.rimA.target.position.set(0, 1.1, 0);
    scene.add(this.rimA, this.rimA.target);
    this.rimB = new THREE.SpotLight(0xffffff, 22, 10, 0.5, 0.6, 1.6);
    this.rimB.position.set(2.0, 2.2, -2.2);
    this.rimB.target.position.set(0, 1.0, 0);
    scene.add(this.rimB, this.rimB.target);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1712, 0.35));

    // Floor: a shadow catcher plus a soft pool of light and a thin accent ring on the plinth.
    const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.ShadowMaterial({ opacity: 0.22 }));
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0.001;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);
    const plinth = (this.plinth = new THREE.Group());
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 96),
      new THREE.MeshPhysicalMaterial({ color: 0x0e1014, roughness: 0.55, metalness: 0.0, specularIntensity: 0.12, envMapIntensity: 0.08 }));
    disc.position.y = -0.025;
    disc.receiveShadow = true;
    plinth.add(disc);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xc9a14a, transparent: true, opacity: 0.85, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.645, 0.0035, 8, 160), this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.001;
    plinth.add(ring);
    plinth.position.y = 0;
    scene.add(plinth);
    const contact = new THREE.Mesh(new THREE.CircleGeometry(0.62, 64), new THREE.ShadowMaterial({ opacity: 0.5 }));
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.0015;
    contact.receiveShadow = true;
    scene.add(contact);

    this.turntable = new THREE.Group();
    scene.add(this.turntable);
    this.spin = false;
    this.spinSpeed = 0.35;

    this.quality = quality;
    this.setupComposer();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this._last = performance.now();
    this.frameTimes = [];
    this.onFrame = null;
  }

  setupComposer() {
    const r = this.renderer;
    if (this.quality !== "high") { this.composer = null; return; }
    const size = r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(Math.max(1, size.x), Math.max(1, size.y), { type: THREE.HalfFloatType, samples: 4 });
    const comp = (this.composer = new EffectComposer(r, rt));
    comp.addPass(new RenderPass(this.scene, this.camera));
    const ao = (this.ao = new GTAOPass(this.scene, this.camera, size.x, size.y));
    ao.output = GTAOPass.OUTPUT.Default;
    ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.12, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 16 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    comp.addPass(ao);
    comp.addPass(new OutputPass());
  }

  setQuality(q) {
    if (q === this.quality) return;
    this.quality = q;
    if (this.composer) { this.composer.dispose?.(); }
    this.setupComposer();
    this.resize();
  }

  /** Paint the studio backdrop (gradient, accent glow, grid, outlined branch name) into the scene background. */
  setBackdrop({ accent = "#d4a83a", name = "" } = {}) {
    this._backdrop = { accent, name };
    const w = Math.max(2, Math.round(this.canvas.clientWidth || window.innerWidth));
    const h = Math.max(2, Math.round(this.canvas.clientHeight || window.innerHeight));
    const c = this._bgCanvas || (this._bgCanvas = document.createElement("canvas"));
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, Math.max(w, h) * 0.75);
    g.addColorStop(0, "#1c222c"); g.addColorStop(0.45, "#10131a"); g.addColorStop(1, "#07080b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, Math.min(w, h) * 0.55);
    const col = new THREE.Color(accent);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    glow.addColorStop(0, `rgba(${rgb},0.20)`); glow.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    // grid, fading out from the centre
    ctx.save();
    const fade = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.5);
    fade.addColorStop(0, "rgba(255,255,255,0.05)"); fade.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = fade; ctx.lineWidth = 1;
    for (let x = (w / 2) % 64; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke(); }
    ctx.restore();
    if (name) {
      const fs = Math.min(w * 0.17, 300, (w * 0.92) / Math.max(4, name.length * 0.62));
      ctx.font = `800 ${fs}px "Bahnschrift SemiCondensed", Bahnschrift, "Arial Narrow", Arial, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(fs * 0.04)}px`;
      const tg = ctx.createLinearGradient(0, h * 0.47 - fs / 2, 0, h * 0.47 + fs / 2);
      tg.addColorStop(0, "rgba(255,255,255,0.075)"); tg.addColorStop(1, "rgba(255,255,255,0.0)");
      ctx.fillStyle = tg; ctx.fillText(name, w / 2, h * 0.47);
      ctx.strokeStyle = "rgba(255,255,255,0.07)"; ctx.lineWidth = 1.5; ctx.strokeText(name, w / 2, h * 0.47);
    }
    if (!this._bgTex) {
      this._bgTex = new THREE.CanvasTexture(c);
      this._bgTex.colorSpace = THREE.SRGBColorSpace;
      this.scene.background = this._bgTex;
    } else {
      this._bgTex.image = c;
      this._bgTex.needsUpdate = true;
    }
  }

  setAccent(hex) {
    this.ringMat.color.set(hex);
    const c = new THREE.Color(hex);
    this.rimA.color.copy(c).lerp(new THREE.Color(0xffffff), 0.55);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the whole figure in frame on narrow screens
    this.camera.fov = w / h < 0.8 ? 42 : 30;
    this.camera.updateProjectionMatrix();
    if (this._backdrop) this.setBackdrop(this._backdrop);
    if (this.composer) {
      const pr = this.renderer.getPixelRatio();
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
  }

  flyTo(view, dur = 1.1) {
    const v = VIEWS[view] || view;
    this.fly = {
      t: 0, dur,
      p0: this.camera.position.clone(), p1: new THREE.Vector3(...v.pos),
      t0: this.controls.target.clone(), t1: new THREE.Vector3(...v.target),
    };
  }

  render() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const now = performance.now(); const dt = Math.min(0.05, (now - this._last) / 1000); this._last = now;
      if (this.active === false) return;
      if (this.fly) {
        const f = this.fly;
        f.t += dt / f.dur;
        const k = f.t >= 1 ? 1 : 1 - Math.pow(1 - f.t, 3);
        this.camera.position.lerpVectors(f.p0, f.p1, k);
        this.controls.target.lerpVectors(f.t0, f.t1, k);
        if (f.t >= 1) this.fly = null;
      }
      if (this.spin) this.turntable.rotation.y += dt * this.spinSpeed;
      this.onFrame?.(dt);
      this.controls.update();
      const t0 = performance.now();
      this.render();
      this.frameTimes.push(performance.now() - t0 + dt * 0);
      if (this.frameTimes.length > 90) this.frameTimes.shift();
    };
    loop();
  }
}
