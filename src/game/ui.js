import { GAME_STATES } from './constants.js';

/**
 * Ekranlar (Açılış, Bölüm Seçimi, Sonuç), sade oyun içi HUD ve
 * mobil çoklu dokunmatik buton yöneticisi.
 */
export class UIManager {
  constructor(uiLayer, touchControls, input, callbacks = {}) {
    this.uiLayer = uiLayer;
    this.touchControls = touchControls;
    this.input = input;
    this.callbacks = callbacks;

    this.hudBarEl = null;
    this.statusPillEl = null;
    this.statusTextEl = null;
    this.bonusEl = null;
    this.screenEl = null;
    this.modalEl = null;
    this.muteBtn = null;
    this.loseKeyCleanup = null;
  }

  init(_levelCount = 10, muted = false) {
    this.#renderHud(muted);
    this.#renderTouchControls();
  }

  setHudVisible(visible) {
    this.hudBarEl?.classList.toggle('is-hidden', !visible);
  }

  setTouchControlsVisible(visible) {
    this.touchControls.classList.toggle('is-hidden', !visible);
  }

  setMuted(muted) {
    if (!this.muteBtn) return;
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.muteBtn.title = muted ? 'Sesi Aç' : 'Sesi Kapat';
    this.muteBtn.setAttribute('aria-label', muted ? 'Sesi Aç' : 'Sesi Kapat');
  }

  showMenu({ totalBones, maxBones, muted, outfit }) {
    if (!this.screenEl) return;
    const outfitLabel = outfit === 'gingham' ? '👗 Pötikare' : '🐾 Doğal';
    this.screenEl.innerHTML = `
      <div class="menu-card">
        <div class="menu-hero-wrap">
          <span class="menu-sparkle menu-sparkle-tl" aria-hidden="true">🐾</span>
          <span class="menu-sparkle menu-sparkle-tr" aria-hidden="true">✨</span>
          <img
            src="./assets/sprites/lily_hero.png"
            alt="Lily"
            class="menu-hero-img"
          />
          <span class="menu-sparkle menu-sparkle-br" aria-hidden="true">🍪</span>
        </div>
        <div class="menu-logo-wrap" role="heading" aria-level="1" aria-label="Operasyon Lily">
          <h1 class="menu-title-sr">Operasyon Lily</h1>
          <svg
            class="menu-logo-svg"
            viewBox="0 0 420 124"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="lilyWordGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#ffd966" />
                <stop offset="48%" stop-color="#f29f4b" />
                <stop offset="100%" stop-color="#d9623b" />
              </linearGradient>
              <linearGradient id="opWordGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#fffdf8" />
                <stop offset="100%" stop-color="#fae5c3" />
              </linearGradient>
            </defs>
            <text
              x="210"
              y="40"
              text-anchor="middle"
              class="logo-text-op logo-shadow"
            >OPERASYON</text>
            <text
              x="210"
              y="36"
              text-anchor="middle"
              class="logo-text-op"
              fill="url(#opWordGrad)"
            >OPERASYON</text>
            <text
              x="210"
              y="108"
              text-anchor="middle"
              class="logo-text-lily logo-shadow"
            >LİLY</text>
            <text
              x="210"
              y="102"
              text-anchor="middle"
              class="logo-text-lily"
              fill="url(#lilyWordGrad)"
            >LİLY</text>
          </svg>
        </div>
        <p class="menu-desc">
          Gizli mamaları ve kayıp çorapları kap, yakalanmadan yatağına dön!
        </p>
        <div class="menu-bones-line">🦴 ${totalBones} / ${maxBones} Kemik</div>
        <div class="menu-actions">
          <button type="button" class="cozy-btn cozy-btn-lg" data-menu-play>Oyna</button>
          <button type="button" class="cozy-btn cozy-btn-secondary" data-menu-levels>Bölümler</button>
        </div>
        <div class="menu-tools-row">
          <button type="button" class="cozy-chip-btn" data-menu-mute>
            ${muted ? '🔇 Ses Kapalı' : '🔊 Ses Açık'}
          </button>
          <button type="button" class="cozy-chip-btn" data-menu-outfit>
            ${outfitLabel}
          </button>
        </div>
      </div>
    `;
    this.screenEl.classList.add('is-visible');

    this.screenEl.querySelector('[data-menu-play]')?.addEventListener('click', () => {
      this.callbacks.onPlay?.();
    });
    this.screenEl.querySelector('[data-menu-levels]')?.addEventListener('click', () => {
      this.callbacks.onOpenLevelSelect?.();
    });
    this.screenEl.querySelector('[data-menu-mute]')?.addEventListener('click', () => {
      this.callbacks.onToggleMute?.();
    });
    this.screenEl.querySelector('[data-menu-outfit]')?.addEventListener('click', () => {
      this.callbacks.onToggleOutfit?.();
    });
  }

  showLevelSelect({ levels, progress }) {
    if (!this.screenEl) return;

    const cardsHtml = levels
      .map((lvl, idx) => {
        const saved = progress.levels[lvl.id] || { bones: 0, bestTime: null };
        const bonesHtml = [1, 2, 3]
          .map(
            (b) =>
              `<span class="bone-mini ${b <= saved.bones ? 'is-earned' : ''}">🦴</span>`,
          )
          .join('');
        const timeText =
          saved.bestTime !== null
            ? `En iyi: ${saved.bestTime.toFixed(1)}s`
            : `Hedef: ${lvl.parTime}s`;

        return `
          <div class="level-card">
            <div class="level-card-top">
              <span class="level-num">${lvl.index}</span>
              <div class="level-bones">${bonesHtml}</div>
            </div>
            <h3 class="level-name">${lvl.title}</h3>
            <p class="level-sub">${lvl.subtitle}</p>
            <div class="level-meta">${timeText}</div>
            <button type="button" class="cozy-btn cozy-btn-sm" data-pick-level="${idx}">Oyna</button>
          </div>
        `;
      })
      .join('');

    this.screenEl.innerHTML = `
      <div class="level-select-wrap">
        <div class="level-select-header">
          <button type="button" class="cozy-chip-btn" data-back-menu>← Menü</button>
          <h2 class="level-select-title">Bölüm Seçimi</h2>
          <span class="level-select-spacer"></span>
        </div>
        <div class="level-grid">${cardsHtml}</div>
      </div>
    `;
    this.screenEl.classList.add('is-visible');

    this.screenEl.querySelector('[data-back-menu]')?.addEventListener('click', () => {
      this.callbacks.onOpenMenu?.();
    });
    for (const btn of this.screenEl.querySelectorAll('[data-pick-level]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-pick-level'));
        this.callbacks.onSelectLevel?.(idx);
      });
    }
  }

  hideScreens() {
    if (!this.screenEl) return;
    this.screenEl.classList.remove('is-visible');
    this.screenEl.innerHTML = '';
  }

  updateHud(info) {
    if (!this.statusPillEl || !this.statusTextEl || !this.bonusEl) return;

    if (info.state === GAME_STATES.ESCAPE) {
      this.statusTextEl.textContent = `Sude geliyor! ${Math.max(0, info.escapeTimer).toFixed(1)}s`;
      this.statusPillEl.classList.add('is-danger');
    } else if (info.sudeInvestigating) {
      const rem = Math.ceil(Math.max(0, info.remainingTime ?? 0));
      this.statusTextEl.textContent =
        info.sudeArrivalReason === 'time'
          ? `Sude eve geldi! ${rem}s`
          : `Sude 'Lily noldu?' • ${rem}s`;
      this.statusPillEl.classList.add('is-danger');
    } else {
      const rem = Math.ceil(Math.max(0, info.remainingTime ?? 0));
      this.statusTextEl.textContent = `Bölüm ${info.levelIndex + 1} • ⏳ ${rem}s`;
      this.statusPillEl.classList.toggle('is-danger', rem <= 10);
    }

    this.bonusEl.classList.toggle('is-collected', info.bonusCollected);
  }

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
            <button type="button" class="cozy-btn cozy-btn-secondary" data-modal-levels>Bölümler</button>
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
          <h2 class="modal-title is-danger">${result.title || 'Yandın!'}</h2>
          <p class="modal-sub">${result.reason || 'Sude seni gördü!'}</p>
          <p class="modal-hint-retry">Tekrar denemek için bir tuşa bas veya ekrana dokun</p>
          <div class="modal-actions">
            <button type="button" class="cozy-btn" data-modal-retry>Tekrar Dene</button>
          </div>
        </div>
      `;
    }

    this.modalEl.classList.add('is-visible');
    this.modalEl.querySelector('[data-modal-retry]')?.addEventListener('click', () => {
      this.callbacks.onRetry?.();
    });
    this.modalEl.querySelector('[data-modal-next]')?.addEventListener('click', () => {
      this.callbacks.onNextLevel?.();
    });
    this.modalEl.querySelector('[data-modal-levels]')?.addEventListener('click', () => {
      this.callbacks.onOpenLevelSelect?.();
    });

    if (!result.won) {
      const retry = () => this.callbacks.onRetry?.();
      const timer = setTimeout(() => {
        const onKey = (e) => {
          e.preventDefault();
          retry();
        };
        const onTap = (e) => {
          if (e.target.closest('button')) return;
          retry();
        };
        window.addEventListener('keydown', onKey, { once: true });
        this.modalEl?.addEventListener('pointerdown', onTap, { once: true });
        this.loseKeyCleanup = () => {
          window.removeEventListener('keydown', onKey);
          this.modalEl?.removeEventListener('pointerdown', onTap);
        };
      }, 300);
      this.loseKeyCleanup = () => clearTimeout(timer);
    }
  }

  hideResult() {
    this.loseKeyCleanup?.();
    this.loseKeyCleanup = null;
    if (!this.modalEl) return;
    this.modalEl.classList.remove('is-visible');
    this.modalEl.innerHTML = '';
  }

  #renderHud(muted = false) {
    this.uiLayer.innerHTML = `
      <div class="hud-top-bar" data-hud-bar>
        <button
          type="button"
          class="hud-icon-btn"
          data-action-menu
          aria-label="Menü"
          title="Menü"
        >☰</button>
        <div class="hud-pill hud-status-pill" data-hud-status>
          <span data-hud-status-text>Bölüm 1 • ⏳ 42s</span>
          <span class="hud-bonus-dot" data-hud-bonus title="Gizli Ganimet">🧦</span>
        </div>
        <div class="hud-right-group">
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
      <div class="screen-overlay" data-screen-overlay></div>
      <div class="modal-backdrop" data-modal></div>
    `;

    this.hudBarEl = this.uiLayer.querySelector('[data-hud-bar]');
    this.statusPillEl = this.uiLayer.querySelector('[data-hud-status]');
    this.statusTextEl = this.uiLayer.querySelector('[data-hud-status-text]');
    this.bonusEl = this.uiLayer.querySelector('[data-hud-bonus]');
    this.screenEl = this.uiLayer.querySelector('[data-screen-overlay]');
    this.modalEl = this.uiLayer.querySelector('[data-modal]');
    this.muteBtn = this.uiLayer.querySelector('[data-action-mute]');

    this.uiLayer.querySelector('[data-action-menu]')?.addEventListener('click', () => {
      this.callbacks.onOpenMenu?.();
    });
    this.muteBtn?.addEventListener('click', () => {
      this.callbacks.onToggleMute?.();
    });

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

    this.touchControls.addEventListener('contextmenu', (e) => e.preventDefault());

    const buttons = this.touchControls.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      const action = btn.getAttribute('data-action');
      if (action) {
        this.input.bindTouchButton(btn, action);
      }
    }
  }
}
