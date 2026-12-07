/**
 * SPACECAM PRO — Evaluador de Recursos del Celular y Optimizador Automático (device-profiler.js)
 * Evalúa CPU, RAM, GPU WebGL, velocidad real de procesado de píxeles, batería,
 * lentes disponibles y capacidades reales del sensor (ImageCapture, HDR hardware EV,
 * zoom óptico, enfoque, ISO, WB, antorcha) para maximizar la calidad de cada toma.
 */

export class DeviceProfiler {
  constructor() {
    this.report = null;
    this.overrideTier = 'auto'; // 'auto' | 'ultra' | 'pro' | 'agile'
  }

  /**
   * Micro-benchmark de ~20-40ms: mide velocidad real de procesado de píxeles en este celular
   */
  runPixelBenchmark() {
    const w = 160;
    const h = 120;
    const buf = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < buf.length; i += 4) {
      buf[i] = (i * 7) & 255;
      buf[i + 1] = (i * 13) & 255;
      buf[i + 2] = (i * 29) & 255;
      buf[i + 3] = 255;
    }
    const t0 = performance.now();
    let acc = 0;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < buf.length; i += 4) {
        const luma = 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
        acc += luma;
      }
    }
    const ms = Math.max(0.5, performance.now() - t0);
    // Keep acc referenced so JS engine doesn't optimize loop away
    if (acc < 0) console.log(acc);
    return Number(ms.toFixed(1));
  }

  detectGPU() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return { webgl2: false, renderer: 'Software 2D' };
      const webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'GPU WebGL';
      return { webgl2, renderer: String(renderer || 'GPU WebGL').slice(0, 46) };
    } catch {
      return { webgl2: false, renderer: 'Software 2D' };
    }
  }

  async detectBattery() {
    try {
      if (navigator.getBattery) {
        const bat = await navigator.getBattery();
        return {
          supported: true,
          level: Math.round((bat.level ?? 1) * 100),
          charging: Boolean(bat.charging)
        };
      }
    } catch {}
    return { supported: false, level: 100, charging: true };
  }

  async detectCamerasCount() {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return { total: 0, rear: 0, front: 0 };
      const devs = await navigator.mediaDevices.enumerateDevices();
      const cams = devs.filter((d) => d.kind === 'videoinput');
      const rear = cams.filter((c) => /back|rear|trasera|environment|wide|tele|ultra/i.test(c.label)).length;
      const front = cams.filter((c) => /front|user|frontal|selfie/i.test(c.label)).length;
      return { total: cams.length, rear: rear || (cams.length > 0 ? 1 : 0), front };
    } catch {
      return { total: 0, rear: 0, front: 0 };
    }
  }

  /**
   * Evalúa hardware general + capacidades reales del track de cámara activo
   */
  async evaluate(track = null, capabilities = {}) {
    const cores = navigator.hardwareConcurrency || 4;
    const ramGB = navigator.deviceMemory || null; // null en iOS Safari (no expone deviceMemory)
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const screenW = Math.round((window.screen?.width || 390) * dpr);
    const screenH = Math.round((window.screen?.height || 844) * dpr);
    const gpu = this.detectGPU();
    const benchMs = this.runPixelBenchmark();
    const battery = await this.detectBattery();
    const lenses = await this.detectCamerasCount();

    // Capacidades reales de la cámara
    const hasImageCapture = typeof window.ImageCapture === 'function' && Boolean(track);
    const hasHardwareHDR = Boolean(
      capabilities.exposureCompensation &&
      capabilities.exposureCompensation.max - capabilities.exposureCompensation.min >= 1.5
    );
    const hasOpticalZoom = Boolean(capabilities.zoom && capabilities.zoom.max > 1.2);
    const maxZoom = hasOpticalZoom ? Number(Math.min(10, capabilities.zoom.max).toFixed(1)) : 5;
    const hasTorch = Boolean(capabilities.torch);
    const hasManualFocus = Boolean(capabilities.focusDistance && capabilities.focusMode?.includes('manual'));
    const hasISO = Boolean(capabilities.iso);
    const hasManualWB = Boolean(capabilities.colorTemperature);
    const maxSensorW = capabilities.width?.max || 1920;
    const maxSensorH = capabilities.height?.max || 1080;

    // Calcular puntuación global de rendimiento (0..100)
    let score = 50;
    score += cores >= 8 ? 20 : cores >= 6 ? 12 : cores >= 4 ? 5 : -10;
    if (ramGB !== null) {
      score += ramGB >= 8 ? 18 : ramGB >= 6 ? 10 : ramGB >= 4 ? 4 : -14;
    } else {
      // iOS Safari suele tener CPU muy rápida; ponderar más el micro-benchmark
      score += benchMs < 4.5 ? 16 : benchMs < 9 ? 8 : -6;
    }
    score += benchMs < 3.5 ? 16 : benchMs < 7 ? 8 : benchMs > 14 ? -15 : 0;
    if (gpu.webgl2) score += 6;
    if (battery.supported && !battery.charging && battery.level <= 15) score -= 18;
    score = Math.max(15, Math.min(100, Math.round(score)));

    const autoTier = score >= 76 ? 'ultra' : score >= 50 ? 'pro' : 'agile';
    const activeTier = this.overrideTier === 'auto' ? autoTier : this.overrideTier;

    const tuning = this.buildTuning(activeTier, {
      hasImageCapture,
      hasHardwareHDR,
      maxSensorW,
      maxSensorH
    });

    this.report = {
      score,
      autoTier,
      activeTier,
      tierLabel: activeTier === 'ultra' ? 'ULTRA' : activeTier === 'pro' ? 'PRO' : 'ÁGIL',
      hardware: {
        cores,
        ramGB,
        dpr: Number(dpr.toFixed(2)),
        screen: `${screenW}×${screenH}`,
        gpu,
        benchMs,
        battery,
        lenses
      },
      sensor: {
        maxSensorW,
        maxSensorH,
        megapixels: Number(((maxSensorW * maxSensorH) / 1e6).toFixed(1)),
        hasImageCapture,
        hasHardwareHDR,
        hasOpticalZoom,
        maxZoom,
        hasTorch,
        hasManualFocus,
        hasISO,
        hasManualWB
      },
      tuning
    };

    return this.report;
  }

  /**
   * Genera parámetros óptimos de captura y procesado según los recursos del celular
   */
  buildTuning(tier, sensor) {
    if (tier === 'ultra') {
      return {
        idealVideoW: Math.min(3840, sensor.maxSensorW || 3840),
        idealVideoH: Math.min(2160, sensor.maxSensorH || 2160),
        useNativeTakePhoto: sensor.hasImageCapture,
        useHardwareHdrBracketing: sensor.hasHardwareHDR,
        nightStackFrames: 10,
        burstFrames: 6,
        studioWorkMaxPx: 1200,
        exportMaxPx: 4096,
        viewfinderDprCap: 2.0,
        analysisIntervalMs: 380,
        denoiseQuality: 'high',
        summary: 'Máxima resolución nativa (hasta 4K+), apilado nocturno de 10 tomas y procesado completo.'
      };
    }

    if (tier === 'pro') {
      return {
        idealVideoW: Math.min(2560, sensor.maxSensorW || 1920),
        idealVideoH: Math.min(1440, sensor.maxSensorH || 1080),
        useNativeTakePhoto: sensor.hasImageCapture,
        useHardwareHdrBracketing: sensor.hasHardwareHDR,
        nightStackFrames: 6,
        burstFrames: 5,
        studioWorkMaxPx: 960,
        exportMaxPx: 3000,
        viewfinderDprCap: 1.5,
        analysisIntervalMs: 460,
        denoiseQuality: 'balanced',
        summary: 'Equilibrio óptimo entre nitidez HD/2K, apilado nocturno de 6 tomas y fluidez constante.'
      };
    }

    // 'agile' — Gama de entrada o ahorro de batería
    return {
      idealVideoW: 1920,
      idealVideoH: 1080,
      useNativeTakePhoto: false,
      useHardwareHdrBracketing: sensor.hasHardwareHDR,
      nightStackFrames: 4,
      burstFrames: 3,
      studioWorkMaxPx: 720,
      exportMaxPx: 2048,
      viewfinderDprCap: 1.0,
      analysisIntervalMs: 620,
      denoiseQuality: 'fast',
      summary: 'Modo ágil optimizado: evita cierres por RAM, mantiene ≥24 fps y apila 4 tomas rápidas en noche.'
    };
  }

  setOverrideTier(tier) {
    this.overrideTier = tier;
  }
}
