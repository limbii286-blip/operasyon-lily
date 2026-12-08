import { GAME_STATES } from './constants.js';

const UI_ICONS = {
  bone: `<svg class="ui-svg ui-svg-bone" viewBox="0 0 28 18" fill="none" aria-hidden="true"><path d="M6.2 4.3a3.1 3.1 0 1 0-3.3 4.7 3.1 3.1 0 1 0 3.3 4.7l2.1-1.3h11.4l2.1 1.3a3.1 3.1 0 1 0 3.3-4.7 3.1 3.1 0 1 0-3.3-4.7l-2.1 1.3H8.3L6.2 4.3Z" fill="#ffd966" stroke="#4a3525" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 7.4h9" stroke="#fff7df" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  soundOn: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.5h4.2l5-4v13l-5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" fill="#ffd966" stroke="#4a3525" stroke-width="2" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.2 6a8.5 8.5 0 0 1 0 12" stroke="#4a3525" stroke-width="2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9.5h4.2l5-4v13l-5-4H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" fill="#e6d3b8" stroke="#4a3525" stroke-width="2" stroke-linejoin="round"/><path d="M16.5 9.5l4 5m0-5l-4 5" stroke="#d9534f" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  dress: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8.5 4h7l-1.5 4.2L19 19H5l5-10.8L8.5 4Z" fill="#9ac2e0" stroke="#4a3525" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 8.2h5" stroke="#fdf6ec" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  paw: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" fill="#f29f4b" stroke="#4a3525" stroke-width="1.9"/><circle cx="6.2" cy="10.2" r="2.1" fill="#f29f4b" stroke="#4a3525" stroke-width="1.8"/><circle cx="10" cy="7.2" r="2.1" fill="#f29f4b" stroke="#4a3525" stroke-width="1.8"/><circle cx="14.4" cy="7.2" r="2.1" fill="#f29f4b" stroke="#4a3525" stroke-width="1.8"/><circle cx="18" cy="10.2" r="2.1" fill="#f29f4b" stroke="#4a3525" stroke-width="1.8"/></svg>`,
  sock: `<svg class="ui-svg ui-svg-sock" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4h6v7.5l3.2 2.8a3.2 3.2 0 0 1-4.2 4.8L9 15.2V4Z" fill="#fdf6ec" stroke="#4a3525" stroke-width="2" stroke-linejoin="round"/><path d="M9 7.2h6" stroke="#e07b54" stroke-width="2.2"/><path d="M14.8 18.8a2.6 2.6 0 0 0 3.4-3.7" stroke="#e07b54" stroke-width="2" stroke-linecap="round"/></svg>`,
  clock: `<svg class="ui-svg ui-svg-clock" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12.5" r="8.5" fill="#fff7e2" stroke="#4a3525" stroke-width="2"/><path d="M12 8v4.8l3.2 1.8" stroke="#4a3525" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  menu: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="#4a3525" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  reset: `<svg class="ui-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.5 10A7 7 0 1 1 7 16.6" stroke="#4a3525" stroke-width="2.3" stroke-linecap="round"/><path d="M4.5 5.8v4.6h4.6" stroke="#4a3525" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg class="ui-svg ui-svg-sm" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#9ab892" stroke="#4a3525" stroke-width="1.8"/><path d="M6.4 10.2l2.4 2.5 4.8-5" stroke="#fffdf8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  circle: `<svg class="ui-svg ui-svg-sm" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="#f3e3cc" stroke="#4a3525" stroke-width="1.8" opacity="0.65"/></svg>`,
  arrowLeft: `<svg class="ui-svg ui-svg-sm" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12.5 5l-5 5 5 5" stroke="#4a3525" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowRight: `<svg class="ui-svg ui-svg-sm" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M7.5 5l5 5-5 5" stroke="#4a3525" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  touchLeft: `<svg class="touch-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M17.5 6.5L9.5 14l8 7.5" stroke="#4a3525" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  touchRight: `<svg class="touch-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M10.5 6.5L18.5 14l-8 7.5" stroke="#4a3525" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  touchJump: `<svg class="touch-svg touch-svg-jump" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M6.5 17.5L14 9l7.5 8.5" stroke="#4a3525" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 10v10" stroke="#4a3525" stroke-width="3.4" stroke-linecap="round"/></svg>`,
  lock: `<svg class="ui-svg ui-svg-sm" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="9" width="12" height="8.5" rx="2.5" fill="#e6d3b8" stroke="#4a3525" stroke-width="1.8"/><path d="M6.8 9V6.8a3.2 3.2 0 1 1 6.4 0V9" stroke="#4a3525" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="13.2" r="1.2" fill="#4a3525"/></svg>`,
};

function svgIcon(name) {
  return UI_ICONS[name] || '';
}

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
    this.muteBtn.innerHTML = svgIcon(muted ? 'soundOff' : 'soundOn');
    this.muteBtn.title = muted ? 'Sesi Aç' : 'Sesi Kapat';
    this.muteBtn.setAttribute('aria-label', muted ? 'Sesi Aç' : 'Sesi Kapat');
  }

  showMenu({ totalBones, maxBones, muted, outfit }) {
    if (!this.screenEl) return;
    const outfitLabel =
      outfit === 'gingham'
        ? `${svgIcon('dress')}<span>Pötikare</span>`
        : `${svgIcon('paw')}<span>Doğal</span>`;
    this.screenEl.innerHTML = `
      <div class="menu-card">
        <div class="menu-logo-img-wrap">
          <img
            src="./assets/sprites/menu_logo.png"
            alt=""
            width="960"
            height="635"
            class="menu-logo-img"
            data-menu-logo
          />
        </div>
        <p class="menu-desc">
          Gizli mamaları ve kayıp çorapları kap, yakalanmadan yatağına dön!
        </p>
        <div class="menu-bones-pill">
          ${svgIcon('bone')}
          <span>${totalBones} / ${maxBones} Kemik</span>
        </div>
        <div class="menu-actions">
          <button type="button" class="cozy-btn cozy-btn-lg" data-menu-play>Oyna</button>
          <button type="button" class="cozy-btn cozy-btn-secondary" data-menu-levels>Bölümler</button>
        </div>
        <div class="menu-tools-row">
          <button type="button" class="cozy-chip-btn" data-menu-mute>
            ${svgIcon(muted ? 'soundOff' : 'soundOn')}
            <span>${muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
          </button>
          <button type="button" class="cozy-chip-btn" data-menu-outfit>
            ${outfitLabel}
          </button>
        </div>
      </div>
    `;
    this.screenEl.classList.add('is-visible');

    const logoImg = this.screenEl.querySelector('[data-menu-logo]');
    logoImg?.addEventListener(
      'error',
      () => {
        logoImg.src = './public/assets/sprites/menu_logo.png';
      },
      { once: true },
    );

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

  updateMenuToggles({ muted, outfit }) {
    if (!this.screenEl) return;
    const muteBtn = this.screenEl.querySelector('[data-menu-mute]');
    if (muteBtn) {
      muteBtn.innerHTML = `${svgIcon(muted ? 'soundOff' : 'soundOn')}<span>${muted ? 'Ses Kapalı' : 'Ses Açık'}</span>`;
    }
    const outfitBtn = this.screenEl.querySelector('[data-menu-outfit]');
    if (outfitBtn) {
      outfitBtn.innerHTML =
        outfit === 'gingham'
          ? `${svgIcon('dress')}<span>Pötikare</span>`
          : `${svgIcon('paw')}<span>Doğal</span>`;
    }
  }

  showLevelSelect({ levels, progress, unlocked = [] }) {
    if (!this.screenEl) return;

    const cardsHtml = levels
      .map((lvl, idx) => {
        const isUnlocked = unlocked[idx] ?? idx === 0;
        const saved = progress.levels[lvl.id] || { bones: 0, bestTime: null };
        const bonesHtml = [1, 2, 3]
          .map(
            (b) =>
              `<span class="bone-mini ${b <= saved.bones ? 'is-earned' : ''}">${svgIcon('bone')}</span>`,
          )
          .join('');
        const timeText = !isUnlocked
          ? 'Önceki bölümü tamamla'
          : saved.bestTime !== null
            ? `En iyi: ${saved.bestTime.toFixed(1)}s`
            : `Hedef: ${lvl.parTime}s`;

        const actionBtn = isUnlocked
          ? `<button type="button" class="cozy-btn cozy-btn-sm" data-pick-level="${idx}">Oyna</button>`
          : `<button type="button" class="cozy-btn cozy-btn-sm cozy-btn-locked" disabled>${svgIcon('lock')}<span>Kilitli</span></button>`;

        return `
          <div class="level-card ${isUnlocked ? '' : 'is-locked'}">
            <div class="level-card-top">
              <span class="level-num">${lvl.index}</span>
              <div class="level-bones">${bonesHtml}</div>
            </div>
            <h3 class="level-name">${lvl.title}</h3>
            <p class="level-sub">${lvl.subtitle}</p>
            <div class="level-meta">${timeText}</div>
            ${actionBtn}
          </div>
        `;
      })
      .join('');

    this.screenEl.innerHTML = `
      <div class="level-select-wrap">
        <div class="level-select-header">
          <button type="button" class="cozy-chip-btn" data-back-menu>${svgIcon('arrowLeft')}<span>Menü</span></button>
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
    const catcher = info.catcherName || 'Sude';
    const rem = Math.ceil(Math.max(0, info.remainingTime ?? 0));

    let nextText = '';
    let nextDanger = false;

    if (info.state === GAME_STATES.ESCAPE) {
      nextText = `${catcher} geliyor! ${Math.max(0, info.escapeTimer).toFixed(1)}s`;
      nextDanger = true;
    } else if (info.sudeInvestigating) {
      if (info.sudeReturning) {
        nextText = `${catcher} geri dönüyor • ${rem}s`;
        nextDanger = rem <= 10;
      } else {
        nextText =
          info.sudeArrivalReason === 'time'
            ? `${catcher} eve geldi! ${rem}s`
            : `${catcher} 'Lily noldu?' • ${rem}s`;
        nextDanger = true;
      }
    } else if (info.doorVisitorName) {
      if (info.doorVisitorState === 'chasing') {
        nextText = `${info.doorVisitorName} kovalıyor! • ${rem}s`;
        nextDanger = true;
      } else {
        nextText = `${info.doorVisitorName} kapıya bakıyor • ${rem}s`;
        nextDanger = rem <= 10;
      }
    } else {
      nextText = `Bölüm ${info.levelIndex + 1} • ${rem}s`;
      nextDanger = rem <= 10;
    }

    if (this.statusTextEl.textContent !== nextText) {
      this.statusTextEl.textContent = nextText;
    }
    this.statusPillEl.classList.toggle('is-danger', nextDanger);
    this.bonusEl.classList.toggle('is-collected', Boolean(info.bonusCollected));
  }

  showResult(result) {
    this.loseKeyCleanup?.();
    this.loseKeyCleanup = null;
    if (!this.modalEl) return;

    if (result.won) {
      const bonesHtml = [1, 2, 3]
        .map(
          (i) =>
            `<span class="bone-badge ${i <= (result.bones || 1) ? 'is-earned' : ''}">${svgIcon('bone')}</span>`,
        )
        .join('');

      this.modalEl.innerHTML = `
        <div class="modal-card">
          <h2 class="modal-title">Operasyon Başarılı!</h2>
          <p class="modal-sub">"Ben hep burada yatıyordum..." Zzz...</p>
          <div class="bones-row">${bonesHtml}</div>
          <ul class="criteria-list">
            <li class="is-ok">${svgIcon('check')}<span>Operasyonu tamamla</span></li>
            <li class="${result.fastClear ? 'is-ok' : ''}">
              ${result.fastClear ? svgIcon('check') : svgIcon('circle')}<span>Hızlı bitir (${result.time.toFixed(1)}s / ${result.parTime}s)</span>
            </li>
            <li class="${result.bonusCollected ? 'is-ok' : ''}">
              ${result.bonusCollected ? svgIcon('check') : svgIcon('circle')}<span>Gizli ganimeti topla</span>
            </li>
          </ul>
          <div class="modal-actions">
            <button type="button" class="cozy-btn cozy-btn-secondary" data-modal-levels>Bölümler</button>
            <button type="button" class="cozy-btn cozy-btn-secondary" data-modal-retry>Tekrar Oyna</button>
            ${
              result.hasNextLevel
                ? `<button type="button" class="cozy-btn" data-modal-next><span>Sonraki Bölüm</span>${svgIcon('arrowRight')}</button>`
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
        >${svgIcon('menu')}</button>
        <div class="hud-pill hud-status-pill" data-hud-status>
          ${svgIcon('clock')}
          <span data-hud-status-text>Bölüm 1 • 42s</span>
          <span class="hud-bonus-dot" data-hud-bonus title="Gizli Ganimet">${svgIcon('sock')}</span>
        </div>
        <div class="hud-right-group">
          <button
            type="button"
            class="hud-icon-btn"
            data-action-mute
            aria-label="${muted ? 'Sesi Aç' : 'Sesi Kapat'}"
            title="${muted ? 'Sesi Aç' : 'Sesi Kapat'}"
          >${svgIcon(muted ? 'soundOff' : 'soundOn')}</button>
          <button
            type="button"
            class="hud-icon-btn"
            data-action="reset"
            aria-label="Bölümü Sıfırla"
            title="Sıfırla (R)"
          >${svgIcon('reset')}</button>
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
        >${svgIcon('touchLeft')}</button>
        <button
          type="button"
          class="touch-btn touch-btn-dir"
          data-action="right"
          aria-label="Sağa Git"
        >${svgIcon('touchRight')}</button>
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
        >${svgIcon('touchJump')}</button>
      </div>
    `;

    this.touchControls.addEventListener('contextmenu', (e) => e.preventDefault());
    const preventTouchZoom = (e) => e.preventDefault();
    this.touchControls.addEventListener('touchstart', preventTouchZoom, { passive: false });
    this.touchControls.addEventListener('touchmove', preventTouchZoom, { passive: false });

    const buttons = this.touchControls.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      const action = btn.getAttribute('data-action');
      if (action) {
        this.input.bindTouchButton(btn, action);
      }
    }
  }
}
