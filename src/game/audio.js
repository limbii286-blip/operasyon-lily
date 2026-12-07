/**
 * Web Audio API prosedürel ses yöneticisi.
 * Adım 6'da tüm ses sentezleyicileri eklenecektir.
 */
export class AudioManager {
  constructor() {
    this.muted = false;
    /** @type {AudioContext | null} */
    this.ctx = null;
  }

  /**
   * İlk kullanıcı etkileşiminde AudioContext'i başlatır/uyandırır.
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
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /**
   * @param {string} _soundName
   */
  play(_soundName) {
    if (this.muted) return;
    // Adım 6'da prosedürel Web Audio sentezi eklenecek.
  }
}
