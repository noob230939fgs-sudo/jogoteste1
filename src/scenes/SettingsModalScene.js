import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { getGameManager, GAME_STATES } from '../managers/GameManager';
import { getSettings } from '../managers/SettingsManager';

export default class SettingsModalScene extends Phaser.Scene {
  constructor() {
    super('SettingsModalScene');
  }

  init(data) {
    this.returnScene = data.returnScene || SCENES.GAME;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const settings = getSettings();

    // Pause the game scene
    if (this.returnScene === SCENES.GAME) {
      const gm = getGameManager();
      gm.setState(GAME_STATES.COUNTDOWN); // Using COUNTDOWN as a paused state
    }

    const modalHtml = `
      <div class="fixed inset-0 z-50 bg-scrim/80 flex items-center justify-center p-page-margin pointer-events-auto">
        <div role="dialog" aria-modal="true" class="w-full max-w-sm rounded-lg bg-surface-container border border-outline p-gutter-xl shadow-2xl shadow-scrim/90 flex flex-col gap-gutter-lg">
          <header class="flex items-center justify-between gap-gutter-md">
            <h2 class="font-headline text-headline-md text-on-surface">Configurações</h2>
            <button id="btn-close" type="button" aria-label="Fechar configurações" class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface-muted hover:text-on-surface">
              <span class="material-symbols-outlined text-title-md">close</span>
            </button>
          </header>
          <div class="flex flex-col gap-gutter-md">
            <label class="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-surface-elevated border border-outline-subtle cursor-pointer">
              <span class="font-body text-body-md text-on-surface">Embaralhar cartas ao iniciar</span>
              <input type="checkbox" id="setting-shuffle" ${settings.get('shuffleOnStart') ? 'checked' : ''} class="rounded bg-surface-container border-outline text-primary focus:ring-primary-luminous">
            </label>
            <label class="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-surface-elevated border border-outline-subtle cursor-pointer">
              <span class="font-body text-body-md text-on-surface">Vibração ao revelar carta</span>
              <input type="checkbox" id="setting-vibration" ${settings.get('vibrationEnabled') ? 'checked' : ''} class="rounded bg-surface-container border-outline text-primary focus:ring-primary-luminous">
            </label>
          </div>
          <footer class="flex justify-end">
            <button id="btn-continue" type="button" class="px-gutter-xl py-gutter-sm rounded-full bg-primary text-on-primary border border-primary-luminous/40 active:scale-95 transition-transform">
              <span class="font-label text-label-lg">Continuar</span>
            </button>
          </footer>
        </div>
      </div>
    `;

    this.domElement = this.add.dom(width / 2, height / 2).createFromHTML(modalHtml);
    this.domElement.setElementSize(width, height);

    this.setupEvents();
  }

  setupEvents() {
    const btnClose = this.domElement.getChildByID('btn-close');
    const btnContinue = this.domElement.getChildByID('btn-continue');
    const shuffleInput = this.domElement.getChildByID('setting-shuffle');
    const vibrationInput = this.domElement.getChildByID('setting-vibration');
    const settings = getSettings();

    const close = () => {
      // Resume game
      if (this.returnScene === SCENES.GAME) {
        const { getGameManager, GAME_STATES } = require('../managers/GameManager');
        const gm = getGameManager();
        gm.setState(GAME_STATES.WAITING_REVEAL);
      }
      this.scene.stop();
      this.scene.resume(this.returnScene);
    };

    if (btnClose) btnClose.addEventListener('click', close);
    if (btnContinue) btnContinue.addEventListener('click', close);

    if (shuffleInput) {
      shuffleInput.addEventListener('change', (e) => {
        settings.set('shuffleOnStart', e.target.checked);
      });
    }

    if (vibrationInput) {
      vibrationInput.addEventListener('change', (e) => {
        settings.set('vibrationEnabled', e.target.checked);
      });
    }

    // Close on backdrop click
    this.domElement.node.addEventListener('click', (e) => {
      if (e.target === this.domElement.node) {
        close();
      }
    });
  }
}
