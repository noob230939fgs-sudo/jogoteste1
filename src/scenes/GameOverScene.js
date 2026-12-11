import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { getGameManager, resetGameManager } from '../managers/GameManager';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME_OVER);
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gameManager = getGameManager();
    const session = gameManager.getSessionData();

    const overHtml = `
      <div class="relative min-h-screen w-full max-w-md mx-auto flex flex-col justify-between px-page-margin py-gutter-xl overflow-hidden pointer-events-auto">
        <main class="relative z-10 flex flex-col items-center text-center gap-gutter-xl my-auto py-gutter-lg">
          <div class="flex flex-col items-center gap-gutter-xs">
            <h1 class="font-display text-display-lg-mobile text-on-surface tracking-widest">
              FIM DE JOGO
            </h1>
            <p class="font-body text-body-md text-on-surface-muted max-w-xs text-pretty">
              Você respondeu ${session.answeredCount} perguntas.
            </p>
          </div>

          <div class="relative float-card w-52 h-76 rounded-xl bg-primary-dark border border-primary-luminous/50 card-aura p-gutter-lg flex flex-col items-center justify-between">
            <div class="w-full flex items-center justify-between text-accent-pink/70">
              <span class="material-symbols-outlined text-body-md" aria-hidden="true">star</span>
              <span class="font-label text-label-sm text-on-surface-muted">PARTIDA CONCLUÍDA</span>
              <span class="material-symbols-outlined text-body-md" aria-hidden="true">star</span>
            </div>
            <div class="w-24 h-24 rounded-full border border-primary-luminous/40 bg-surface-container/80 flex items-center justify-center">
              <span class="font-display text-display-lg-mobile text-accent-pink">✓</span>
            </div>
          </div>
        </main>

        <footer class="relative z-10 flex flex-col gap-gutter-md pb-gutter-sm">
          <button id="btn-play-again" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded-full bg-primary play-glow text-on-primary border border-primary-luminous/50 active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">refresh</span>
            <span class="font-label text-label-lg tracking-widest">JOGAR NOVAMENTE</span>
          </button>

          <button id="btn-menu" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-surface-container text-on-surface border border-outline hover:border-primary-luminous hover:bg-primary-dark active:scale-95 transition-transform transition-colors">
            <span class="material-symbols-outlined text-title-md text-accent-pink" aria-hidden="true">home</span>
            <span class="font-label text-label-lg tracking-wider">MENU INICIAL</span>
          </button>
        </footer>
      </div>
    `;

    const domElement = this.add.dom(width / 2, height / 2).createFromHTML(overHtml);
    domElement.setElementSize(width, height);

    domElement.getChildById('btn-play-again').addEventListener('click', () => {
      resetGameManager();
      this.scene.start(SCENES.COUNTDOWN);
    });

    domElement.getChildById('btn-menu').addEventListener('click', () => {
      resetGameManager();
      this.scene.start(SCENES.MENU);
    });
  }
}
