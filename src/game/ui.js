import { GAME_STATES } from './constants.js';

/**
 * Ekranlar, oyun içi HUD, sonuç modalları ve mobil çoklu dokunmatik buton yöneticisi.
 */
export class UIManager {
  /**
   * @param {HTMLElement} uiLayer
   * @param {HTMLElement} touchControls
   * @param {import('./input.js').InputManager} input
   * @param {{ onRetry?: () => void, onNextLevel?: () => void, onSelectLevel?: (index: number) => void }} [callbacks]
   */
  constructor(uiLayer, touchControls, input, callbacks = {}) {
    this.uiLayer = uiLayer;
    this.touchControls = touchControls;
    this.input = input;
    this.callbacks = callbacks;

    this.missionEl = null;
    this.timerEl = null;
    this.bonusEl = null;
    this.modalEl = null;
    this.muteBtn = null;
    this.levelBtns = [];
  }

  init(levelCount = 3, muted = false) {
    this.#renderHud(levelCount, muted);
    this.#renderTouchControls();
  }

  setMuted(muted) {
    if (!this.muteBtn) return;
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.muteBtn.title = muted ? 'Sesi Aç' : 'Sesi Kapat';
    this.muteBtn.setAttribute('aria-label', muted ? 'Sesi Aç' : 'Sesi Kapat');
  }

  /**
   * @param {{
   *   state: string,
   *   levelTitle: string,
   *   targetLabel: string,
   *   levelTimer: number,
   *   parTime: number,
   *   escapeTimer: number,
   *   bonusCollected: boolean
   * }} info
   */
  updateHud(info) {
    if (!this.missionEl || !this.timerEl || !this.bonusEl) return;

    if (info.state === GAME_STATES.ESCAPE) {
      this.missionEl.textContent = 'Sahibin geliyor! Operasyonu tamamla!';
      this.missionEl.classList.add('is-danger');
      this.timerEl.textContent = `${Math.max(0, info.escapeTimer).toFixed(1)} sn`;
      this.timerEl.classList.add('is-danger');
    } else {
      this.missionEl.textContent = `${info.levelTitle}: ${info.targetLabel}'nı kap!`;
      this.missionEl.classList.remove('is-danger');
      this.timerEl.textContent = `${info.levelTimer.toFixed(1)}s / ${info.parTime}s`;
      this.timerEl.classList.remove('is-danger');
    }

    this.bonusEl.classList.toggle('is-collected', info.bonusCollected);
    this.levelBtns.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === info.levelIndex);
    });
  }

  /**
   * @param {{
   *   won: boolean,
   *   bones?: number,
   *   time?: number,
   *   parTime?: number,
   *   bonusCollected?: boolean,
   *   fastClear?: boolean,
   *   reason?: string
   * }} result
   */
  showResult(result) {
    if (!this.modalEl) return;

    if (result.won) {
      const bonesHtml = [1, 2, 3]
        .map(
          (i) =>
            `<span class="bone-badge ${i <= (result.bones || 1) ? 'is-earned' : ''}">🦴</span>`,
        )
        .join('');

      this.modalEl.innerHTML = `
        <div class="modal-card">
          <h2 class="modal-title">Operasyon Başarılı!</h2>
          <p class="modal-sub">"Ben hep burada yatıyordum..." Zzz...</p>
          <div class="bones-row">${bonesHtml}</div>
          <ul class="criteria-list">
            <li class="is-ok">✓ Operasyonu tamamla</li>
            <li class="${result.fastClear ? 'is-ok' : ''}">
              ${result.fastClear ? '✓' : '○'} Hızlı bitir (${result.time.toFixed(1)}s / ${result.parTime}s)
            </li>
            <li class="${result.bonusCollected ? 'is-ok' : ''}">
              ${result.bonusCollected ? '✓' : '○'} Gizli ganimeti topla
            </li>
          </ul>
          <div class="modal-actions">
            <button type="button" class="cozy-btn cozy-btn-secondary" data-modal-retry>Tekrar Oyna</button>
            ${
              result.hasNextLevel
                ? '<button type="button" class="cozy-btn" data-modal-next>Sonraki Bölüm →</button>'
                : ''
            }
          </div>
        </div>
      `;
    } else {
      this.modalEl.innerHTML = `
        <div class="modal-card">
          <h2 class="modal-title is-danger">Yakalandın!</h2>
          <p class="modal-sub">${result.reason || 'Sahibin seni gördü!'}</p>
          <button type="button" class="cozy-btn" data-modal-retry>Tekrar Dene</button>
        </div>
      `;
    }

    this.modalEl.classList.add('is-visible');
    const retryBtn = this.modalEl.querySelector('[data-modal-retry]');
    retryBtn?.addEventListener('click', () => {
      this.callbacks.onRetry?.();
    });
    const nextBtn = this.modalEl.querySelector('[data-modal-next]');
    nextBtn?.addEventListener('click', () => {
      this.callbacks.onNextLevel?.();
    });
  }

  hideResult() {
    if (!this.modalEl) return;
    this.modalEl.classList.remove('is-visible');
    this.modalEl.innerHTML = '';
  }

  #renderHud(levelCount = 3, muted = false) {
    const levelTabs = Array.from({ length: levelCount }, (_, idx) => {
      return `<button type="button" class="hud-level-btn" data-level-idx="${idx}">${idx + 1}</button>`;
    }).join('');

    this.uiLayer.innerHTML = `
      <div class="hud-top-bar">
        <div class="hud-left-group">
          <div class="hud-level-tabs">${levelTabs}</div>
          <div class="hud-pill hud-mission" data-hud-mission>Operasyon Başlıyor...</div>
        </div>
        <div class="hud-right-group">
          <div class="hud-pill hud-bonus" data-hud-bonus title="Gizli Ganimet">🧦</div>
          <div class="hud-pill hud-timer" data-hud-timer>0.0s</div>
          <button
            type="button"
            class="hud-icon-btn"
            data-action-mute
            aria-label="${muted ? 'Sesi Aç' : 'Sesi Kapat'}"
            title="${muted ? 'Sesi Aç' : 'Sesi Kapat'}"
          >${muted ? '🔇' : '🔊'}</button>
          <button
            type="button"
            class="hud-icon-btn"
            data-action="reset"
            aria-label="Bölümü Sıfırla"
            title="Sıfırla (R)"
          >↺</button>
        </div>
      </div>
      <div class="modal-backdrop" data-modal></div>
    `;

    this.missionEl = this.uiLayer.querySelector('[data-hud-mission]');
    this.timerEl = this.uiLayer.querySelector('[data-hud-timer]');
    this.bonusEl = this.uiLayer.querySelector('[data-hud-bonus]');
    this.modalEl = this.uiLayer.querySelector('[data-modal]');
    this.muteBtn = this.uiLayer.querySelector('[data-action-mute]');
    this.levelBtns = [...this.uiLayer.querySelectorAll('[data-level-idx]')];

    this.muteBtn?.addEventListener('click', () => {
      this.callbacks.onToggleMute?.();
    });

    for (const btn of this.levelBtns) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-level-idx'));
        this.callbacks.onSelectLevel?.(idx);
      });
    }

    const resetBtn = this.uiLayer.querySelector('[data-action="reset"]');
    if (resetBtn) {
      this.input.bindTouchButton(resetBtn, 'reset');
    }
  }

  #renderTouchControls() {
    this.touchControls.innerHTML = `
      <div class="touch-group touch-group-left">
        <button
          type="button"
          class="touch-btn touch-btn-dir"
          data-action="left"
          aria-label="Sola Git"
        >◀</button>
        <button
          type="button"
          class="touch-btn touch-btn-dir"
          data-action="right"
          aria-label="Sağa Git"
        >▶</button>
      </div>
      <div class="touch-group touch-group-right">
        <button
          type="button"
          class="touch-btn touch-btn-bark"
          data-action="bark"
          aria-label="Havla"
        >HAV</button>
        <button
          type="button"
          class="touch-btn touch-btn-jump"
          data-action="jump"
          aria-label="Zıpla"
        >▲</button>
      </div>
    `;

    const buttons = this.touchControls.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      const action = btn.getAttribute('data-action');
      if (action) {
        this.input.bindTouchButton(btn, action);
      }
    }
  }
}
