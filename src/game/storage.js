/**
 * LocalStorage ilerleme ve 3 Kemik skor yöneticisi.
 * Adım 7'de kalıcı kayıt mantığı genişletilecektir.
 */
const STORAGE_KEY = 'operasyon_lily_progress_v1';

export class StorageManager {
  loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { levels: {} };
    } catch {
      return { levels: {} };
    }
  }

  /**
   * @param {string} levelId
   * @param {number} bones
   * @param {number} bestTime
   */
  saveLevelResult(levelId, bones, bestTime) {
    const progress = this.loadProgress();
    const prev = progress.levels[levelId] || { bones: 0, bestTime: null };
    progress.levels[levelId] = {
      bones: Math.max(prev.bones, bones),
      bestTime:
        prev.bestTime === null ? bestTime : Math.min(prev.bestTime, bestTime),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Depolama dolu veya gizli mod ise sessizce yoksay.
    }
    return progress;
  }
}
