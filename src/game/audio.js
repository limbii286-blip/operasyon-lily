/**
 * Ses Yöneticisi:
 * - Lily'nin havlama sesi için gerçek, telifsiz küçük köpek ses dosyalarını
 *   (`assets/audio/lily_bark_1.wav`, `lily_bark_2.wav`) kullanır.
 * - Diğer tüm yumuşak etkileşim seslerini Web Audio API ile prosedürel üretir.
 */
const MUTE_STORAGE_KEY = 'operasyon_lily_muted';
const BARK_FILES = [
  'lily_bark_1.wav',
  'lily_bark_2.wav',
];
const PANT_FILES = [
  'lily_pant_1.wav',
  'lily_pant_2.wav',
];
const CAT_FILES = ['eko_angry.wav'];

export class AudioManager {
  constructor() {
    this.muted = this.#loadMuteState();
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {Array<AudioBuffer>} */
    this.barkBuffers = [];
    /** @type {Array<HTMLAudioElement>} */
    this.barkElements = [];
    this.barkLoading = false;
    this.barkIndex = 0;

    /** @type {Array<AudioBuffer>} */
    this.pantBuffers = [];
    /** @type {Array<HTMLAudioElement>} */
    this.pantElements = [];
    this.pantLoading = false;
    this.pantIndex = 0;

    /** @type {Array<AudioBuffer>} */
    this.catBuffers = [];
    /** @type {Array<HTMLAudioElement>} */
    this.catElements = [];
    this.catLoading = false;

    this.#preloadHtmlAudio();
  }

  /**
   * İlk kullanıcı etkileşiminde AudioContext'i uyandırır ve havlama bufferlarını çözer.
   */
  unlock() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.barkLoading && this.barkBuffers.length === 0) {
      this.#loadBarkBuffers();
    }
    if (this.ctx && !this.pantLoading && this.pantBuffers.length === 0) {
      this.#loadPantBuffers();
    }
    if (this.ctx && !this.catLoading && this.catBuffers.length === 0) {
      this.#loadCatBuffers();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // Sessizce yoksay
    }
    return this.muted;
  }

  /**
   * @param {string} soundName
   */
  play(soundName) {
    if (this.muted) return;

    if (soundName === 'bark') {
      this.#playRealBark();
      return;
    }
    if (soundName === 'pant') {
      this.#playRealPant();
      return;
    }
    if (soundName === 'catWake') {
      this.#playRealCatWake();
      return;
    }

    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx) return;

    switch (soundName) {
      case 'jump':
        this.#playTone(260, 520, 0.11, 'sine', 0.13);
        break;
      case 'land':
        this.#playTone(115, 55, 0.065, 'sine', 0.1);
        break;
      case 'push':
        this.#playNoiseScrape(0.09, 0.045);
        break;
      case 'bounce':
        this.#playBounce();
        break;
      case 'pillowDrop':
        this.#playTone(150, 65, 0.11, 'triangle', 0.14);
        break;
      case 'creak':
        this.#playCreak();
        break;
      case 'pickup':
        this.#playSequence([523.25, 659.25, 783.99], 0.065, 0.12, 'triangle');
        break;
      case 'switch':
        this.#playSequence([440, 659.25], 0.05, 0.11, 'sine');
        break;
      case 'doorbell':
        this.#playDoorbell();
        break;
      case 'tick':
        this.#playTone(960, 720, 0.04, 'sine', 0.08);
        break;
      case 'win':
        this.#playSequence(
          [523.25, 659.25, 783.99, 1046.5],
          0.095,
          0.14,
          'triangle',
        );
        break;
      case 'caught':
        this.#playSequence(
          [329.63, 311.13, 293.66, 261.63],
          0.11,
          0.14,
          'sawtooth',
        );
        break;
      default:
        break;
    }
  }

  #loadMuteState() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  #preloadHtmlAudio() {
    if (typeof Audio === 'undefined') return;
    const makeList = (files, vol) =>
      files.map((file) => {
        const el = new Audio(`./assets/audio/${file}`);
        el.preload = 'auto';
        el.volume = vol;
        el.onerror = () => {
          if (!el.dataset.fallbackTried) {
            el.dataset.fallbackTried = '1';
            el.src = `./public/assets/audio/${file}`;
          }
        };
        return el;
      });

    this.barkElements = makeList(BARK_FILES, 0.8);
    this.pantElements = makeList(PANT_FILES, 0.2);
    this.catElements = makeList(CAT_FILES, 0.82);
  }

  async #loadAudioList(files) {
    return Promise.all(
      files.map(async (file) => {
        let res = await fetch(`./assets/audio/${file}`);
        if (!res.ok) {
          res = await fetch(`./public/assets/audio/${file}`);
        }
        const arr = await res.arrayBuffer();
        return this.ctx.decodeAudioData(arr);
      }),
    );
  }

  async #loadBarkBuffers() {
    if (!this.ctx) return;
    this.barkLoading = true;
    try {
      this.barkBuffers = await this.#loadAudioList(BARK_FILES);
    } catch {
      // HTMLAudioElement fallback kullanılacak.
    }
  }

  async #loadPantBuffers() {
    if (!this.ctx) return;
    this.pantLoading = true;
    try {
      this.pantBuffers = await this.#loadAudioList(PANT_FILES);
    } catch {
      // HTMLAudioElement fallback kullanılacak.
    }
  }

  async #loadCatBuffers() {
    if (!this.ctx) return;
    this.catLoading = true;
    try {
      this.catBuffers = await this.#loadAudioList(CAT_FILES);
    } catch {
      // HTMLAudioElement fallback kullanılacak.
    }
  }

  #playRealCatWake() {
    if (this.ctx && this.catBuffers[0]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.catBuffers[0];
      const gain = this.ctx.createGain();
      gain.gain.value = 0.82;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return;
    }

    const el = this.catElements[0];
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
  }

  #playRealPant() {
    const idx = this.pantIndex % PANT_FILES.length;
    this.pantIndex += 1;

    if (this.ctx && this.pantBuffers[idx]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.pantBuffers[idx];
      src.playbackRate.value = 1.24 + Math.random() * 0.08;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.22;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return;
    }

    const el = this.pantElements[idx];
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
  }

  #playRealBark() {
    const idx = this.barkIndex % BARK_FILES.length;
    this.barkIndex += 1;

    if (this.ctx && this.barkBuffers[idx]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.barkBuffers[idx];
      src.playbackRate.value = 0.97 + Math.random() * 0.07;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.85;
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return;
    }

    const el = this.barkElements[idx];
    if (el) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
  }

  #playTone(startFreq, endFreq, duration, type, volume) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration,
    );
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  #playSequence(freqs, step, volume, type) {
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      const start = now + idx * step;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + step * 1.6);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + step * 1.7);
    });
  }

  #playBounce() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.22);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  #playCreak() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.08);
    osc.frequency.linearRampToValueAtTime(390, now + 0.18);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  #playCatMeow() {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(1080, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.26);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  #playNoiseScrape(duration, volume) {
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  #playDoorbell() {
    const now = this.ctx.currentTime;
    const notes = [
      { freq: 659.25, delay: 0, dur: 0.28 },
      { freq: 523.25, delay: 0.24, dur: 0.44 },
    ];
    for (const { freq, delay, dur } of notes) {
      const start = now + delay;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      overGain.gain.setValueAtTime(0.001, start);
      overGain.gain.linearRampToValueAtTime(0.05, start + 0.012);
      overGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.6);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(this.ctx.destination);
      overGain.connect(this.ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur);
      overtone.stop(start + dur);
    }
  }
}
