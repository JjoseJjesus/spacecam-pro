/**
 * SPACECAM PRO — Controlador de Cámara, Capacidades Hardware, Wake Lock y Demo (camera.js)
 * Detecta capacidades reales del sensor (zoom, torch, focusMode, exposureCompensation,
 * iso, whiteBalanceMode, colorTemperature, pointsOfInterest) y degrada con alternativa digital.
 */

export class CameraController {
  constructor(videoEl) {
    this.video = videoEl;
    this.stream = null;
    this.track = null;
    this.capabilities = {};
    this.facingMode = 'environment';
    this.torchOn = false;
    this.wakeLock = null;
    this.demoMode = false;
    this.demoScene = 'portrait';

    this.demoCanvas = document.createElement('canvas');
    this.demoCanvas.width = 1600;
    this.demoCanvas.height = 1200;
    this.demoCtx = this.demoCanvas.getContext('2d');
    this.demoTick = 0;
  }

  async requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
    } catch {
      // Ignorar si el navegador bloquea Wake Lock (batería baja o pestaña oculta)
    }
  }

  releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
  }

  async start(facingMode = this.facingMode, idealW = 3840, idealH = 2160) {
    this.stop();
    this.demoMode = false;
    this.facingMode = facingMode;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Tu navegador requiere HTTPS (o localhost) para usar la cámara.');
    }

    // Request optimal resolution adapted to device resources (up to 4K+)
    const constraints = {
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: idealW },
        height: { ideal: idealH }
      }
    };

    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.video.srcObject = this.stream;
    await this.video.play();

    this.track = this.stream.getVideoTracks()[0];
    this.capabilities =
      this.track && typeof this.track.getCapabilities === 'function'
        ? this.track.getCapabilities() || {}
        : {};

    await this.requestWakeLock();

    return {
      width: this.video.videoWidth || 1920,
      height: this.video.videoHeight || 1080,
      capabilities: this.capabilities
    };
  }

  startDemoMode(scene = 'portrait') {
    this.stop();
    this.demoMode = true;
    this.demoScene = scene;
    this.capabilities = {};
    return { width: this.demoCanvas.width, height: this.demoCanvas.height, demo: true };
  }

  setDemoScene(scene) {
    this.demoScene = scene;
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
    }
    this.stream = null;
    this.track = null;
    this.torchOn = false;
    this.releaseWakeLock();
  }

  async switchCamera() {
    const next = this.facingMode === 'environment' ? 'user' : 'environment';
    return this.start(next);
  }

  async setTorch(enabled) {
    if (!this.track || !this.capabilities.torch) {
      return { supported: false, enabled: false };
    }
    try {
      await this.track.applyConstraints({ advanced: [{ torch: enabled }] });
      this.torchOn = enabled;
      return { supported: true, enabled };
    } catch {
      return { supported: false, enabled: false };
    }
  }

  /**
   * Apply hardware constraints only when supported by track.getCapabilities();
   * returns which params fell back to digital processing.
   */
  async applyHardwareParams(params) {
    const digitalFallback = [];
    if (!this.track || !this.capabilities) return { digitalFallback };

    const adv = {};

    if (typeof params.zoom === 'number') {
      if (this.capabilities.zoom) {
        const { min, max } = this.capabilities.zoom;
        adv.zoom = Math.max(min, Math.min(max, params.zoom));
      } else if (params.zoom !== 1) {
        digitalFallback.push('zoom');
      }
    }

    if (typeof params.ev === 'number') {
      if (this.capabilities.exposureCompensation) {
        const { min, max } = this.capabilities.exposureCompensation;
        adv.exposureCompensation = Math.max(min, Math.min(max, params.ev));
      } else if (params.ev !== 0) {
        digitalFallback.push('ev');
      }
    }

    if (typeof params.iso === 'number' && params.iso > 0) {
      if (this.capabilities.iso) {
        const { min, max } = this.capabilities.iso;
        adv.iso = Math.max(min, Math.min(max, params.iso));
      } else {
        digitalFallback.push('iso');
      }
    }

    if (typeof params.wb === 'number' && params.wb !== 5200) {
      if (this.capabilities.colorTemperature && this.capabilities.whiteBalanceMode?.includes('manual')) {
        const { min, max } = this.capabilities.colorTemperature;
        adv.whiteBalanceMode = 'manual';
        adv.colorTemperature = Math.max(min, Math.min(max, params.wb));
      } else {
        digitalFallback.push('wb');
      }
    }

    if (typeof params.focus === 'number') {
      if (this.capabilities.focusDistance && this.capabilities.focusMode) {
        if (params.focus === 0 && this.capabilities.focusMode.includes('continuous')) {
          adv.focusMode = 'continuous';
        } else if (params.focus > 0 && this.capabilities.focusMode.includes('manual')) {
          const { min, max } = this.capabilities.focusDistance;
          adv.focusMode = 'manual';
          adv.focusDistance = min + (params.focus / 100) * (max - min);
        }
      } else if (params.focus > 0) {
        digitalFallback.push('focus');
      }
    }

    if (Object.keys(adv).length > 0) {
      try {
        await this.track.applyConstraints({ advanced: [adv] });
      } catch {
        // Sensor rechazó la combinación; el pipeline digital lo compensa
      }
    }

    return { digitalFallback };
  }

  async triggerTapFocus(normX, normY, lockAeAf = false) {
    if (!this.track || !this.capabilities) return false;
    const adv = {};
    if (this.capabilities.pointsOfInterest) {
      adv.pointsOfInterest = [{ x: normX, y: normY }];
    }
    if (lockAeAf) {
      if (this.capabilities.focusMode?.includes('manual')) adv.focusMode = 'manual';
      if (this.capabilities.exposureMode?.includes('manual')) adv.exposureMode = 'manual';
    } else if (this.capabilities.focusMode?.includes('single-shot')) {
      adv.focusMode = 'single-shot';
    }
    if (Object.keys(adv).length === 0) return false;
    try {
      await this.track.applyConstraints({ advanced: [adv] });
      return true;
    } catch {
      return false;
    }
  }

  getFrameSource() {
    if (this.demoMode) {
      this.renderDemoFrame();
      return this.demoCanvas;
    }
    if (this.video.readyState >= 2 && this.video.videoWidth > 0) {
      return this.video;
    }
    return null;
  }

  /**
   * Captura nativa de alta resolución con ImageCapture.takePhoto() cuando el celular lo soporta.
   * Devuelve un ImageBitmap a resolución completa del sensor (superior a un frame de video).
   */
  async takeNativePhoto() {
    if (this.demoMode || !this.track || typeof window.ImageCapture !== 'function') {
      return null;
    }
    try {
      const ic = new window.ImageCapture(this.track);
      const blob = await ic.takePhoto();
      return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      return null;
    }
  }

  /**
   * Horquillado HDR real por hardware (-1.0 EV, 0 EV, +1.0 EV) cuando el sensor soporta exposureCompensation
   */
  async captureHardwareHdrBracket(grabFrameFn, baseEv = 0, onStep = null) {
    if (!this.track || !this.capabilities.exposureCompensation) return null;
    const { min, max } = this.capabilities.exposureCompensation;
    const offsets = [-1.0, 0, 1.0].map((d) => Math.max(min, Math.min(max, baseEv + d)));
    const frames = [];

    try {
      for (let i = 0; i < offsets.length; i++) {
        if (onStep) onStep(i + 1, offsets.length);
        await this.track.applyConstraints({ advanced: [{ exposureCompensation: offsets[i] }] });
        await new Promise((r) => setTimeout(r, 180));
        const frame = grabFrameFn();
        if (frame) frames.push(frame);
      }
      // Restaurar EV base
      await this.track.applyConstraints({ advanced: [{ exposureCompensation: Math.max(min, Math.min(max, baseEv)) }] });
      return frames.length === 3 ? frames : null;
    } catch {
      return null;
    }
  }

  renderDemoFrame() {
    const ctx = this.demoCtx;
    const w = this.demoCanvas.width;
    const h = this.demoCanvas.height;
    this.demoTick += 0.02;
    const t = this.demoTick;

    const palettes = {
      portrait: ['#1e293b', '#334155', '#d97706'],
      landscape: ['#0284c7', '#38bdf8', '#15803d'],
      night: ['#020617', '#0f172a', '#1e1b4b'],
      food: ['#451a03', '#9a3412', '#f59e0b'],
      product: ['#e2e8f0', '#cbd5e1', '#94a3b8'],
      street: ['#0f172a', '#1e293b', '#0891b2'],
      macro: ['#14532d', '#166534', '#84cc16'],
      backlight: ['#020617', '#1e293b', '#fef08a'],
      golden: ['#7c2d12', '#ea580c', '#fde047'],
      document: ['#f8fafc', '#f1f5f9', '#e2e8f0'],
      pets: ['#1e3a8a', '#3b82f6', '#fbbf24'],
      sports: ['#0f172a', '#0284c7', '#f43f5e']
    };
    const pal = palettes[this.demoScene] || palettes.portrait;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, pal[0]);
    bg.addColorStop(0.55, pal[1]);
    bg.addColorStop(1, pal[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 8; i++) {
      const bx = (w * (0.1 + i * 0.11) + Math.sin(t + i) * 32) % w;
      const by = h * (0.16 + (i % 3) * 0.25) + Math.cos(t * 0.7 + i) * 20;
      const r = 46 + (i % 4) * 24;
      const g = ctx.createRadialGradient(bx, by, 4, bx, by, r);
      g.addColorStop(0, 'rgba(255,255,255,0.42)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.fillStyle = this.demoScene === 'night' ? '#1e293b' : '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-240, -180, 480, 360, 40);
    ctx.fill();

    ctx.strokeStyle = '#05070c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, -15, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#5de0ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -15, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#05070c';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SPACECAM PRO • ${this.demoScene.toUpperCase()}`, 0, 140);
    ctx.restore();
  }
}
