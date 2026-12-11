import Phaser from 'phaser';
import { SCENES } from '../utils/constants';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENES.MENU);
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background is already handled by CSS in index.html,
    // but we can add subtle Phaser particles for stars if we want.

    // Using DOM Element to replicate the exact design from code.html
    const menuHtml = `
      <div class="relative min-h-screen w-full max-w-md mx-auto flex flex-col justify-between px-page-margin py-gutter-xl overflow-hidden pointer-events-auto">
        <!-- Top Header -->
        <header class="relative z-10 flex items-center justify-between pt-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <span class="material-symbols-outlined text-accent-pink text-title-lg" aria-hidden="true">auto_awesome</span>
            <span class="font-label text-label-sm text-on-surface-muted uppercase tracking-widest">Baralho Noturno</span>
          </div>
          <button id="btn-settings" type="button" aria-label="Configurações" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface border border-outline hover:border-primary-luminous hover:bg-primary-dark active:scale-95 transition-transform transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-luminous">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">settings</span>
          </button>
        </header>

        <!-- Brand & Central Mysterious Card -->
        <main class="relative z-10 flex flex-col items-center text-center gap-gutter-xl my-auto py-gutter-lg">
          <div class="flex flex-col items-center gap-gutter-xs">
            <h1 class="font-display text-display-lg-mobile text-on-surface tracking-widest">
              NOCTURNA
            </h1>
            <p class="font-body text-body-md text-on-surface-muted max-w-xs text-pretty">
              Reúna a roda, puxe uma carta e revele o que a noite esconde.
            </p>
          </div>

          <!-- Central Mysterious Card Visual -->
          <div class="relative flex items-center justify-center py-gutter-md">
            <div aria-hidden="true" class="absolute w-48 h-72 rounded-xl bg-surface-container border border-outline rotate-6 translate-x-3 translate-y-2 opacity-75"></div>
            <div class="relative float-card w-52 h-76 rounded-xl bg-primary-dark border border-primary-luminous/50 card-aura p-gutter-lg flex flex-col items-center justify-between">
              <div class="w-full flex items-center justify-between text-accent-pink/70">
                <span class="material-symbols-outlined text-body-md" aria-hidden="true">star</span>
                <span class="font-label text-label-sm text-on-surface-muted">ARCANO</span>
                <span class="material-symbols-outlined text-body-md" aria-hidden="true">star</span>
              </div>
              <div class="w-24 h-24 rounded-full border border-primary-luminous/40 bg-surface-container/80 flex items-center justify-center">
                <span class="font-display text-display-lg-mobile text-accent-pink">?</span>
              </div>
              <div class="w-full border-t border-outline pt-gutter-sm flex items-center justify-center gap-gutter-xs">
                <span class="w-1.5 h-1.5 rounded-full bg-accent-pink"></span>
                <span id="question-count" class="font-label text-label-sm text-on-surface-muted">CARREGANDO...</span>
                <span class="w-1.5 h-1.5 rounded-full bg-accent-pink"></span>
              </div>
            </div>
          </div>
        </main>

        <!-- Primary & Secondary Actions -->
        <footer class="relative z-10 flex flex-col gap-gutter-md pb-gutter-sm">
          <button id="btn-play" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded-full bg-primary play-glow text-on-primary border border-primary-luminous/50 hover:opacity-95 active:scale-95 transition-transform transition-opacity duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-title-lg" aria-hidden="true">playing_cards</span>
            <span class="font-label text-label-lg tracking-widest">JOGAR</span>
          </button>

          <button id="btn-questions" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-surface-container text-on-surface border border-outline hover:border-primary-luminous hover:bg-primary-dark active:scale-95 transition-transform transition-colors duration-state-change ease-state-change">
            <span class="material-symbols-outlined text-title-md text-accent-pink" aria-hidden="true">style</span>
            <span class="font-label text-label-lg tracking-wider">PERGUNTAS</span>
          </button>
        </footer>
      </div>
    `;

    const domElement = this.add.dom(width / 2, height / 2).createFromHTML(menuHtml);

    // Set fixed width for the DOM container to match the max-w-md
    domElement.setElementSize(400, 800);

    // Event Listeners
    domElement.getChildById('btn-play').addEventListener('click', () => {
      this.scene.start(SCENES.COUNTDOWN);
    });

    domElement.getChildById('btn-questions').addEventListener('click', () => {
      this.scene.start(SCENES.QUESTION_MANAGEMENT);
    });

    domElement.getChildById('btn-settings').addEventListener('click', () => {
      this.scene.launch(SCENES.SETTINGS_MODAL);
    });

    // Update question count from DB
    this.updateQuestionCount(domElement);
  }

  async updateQuestionCount(domElement) {
    try {
      const { getActiveQuestions } = await import('../database/Database');
      const questions = await getActiveQuestions();
      const countLabel = domElement.getChildById('question-count');
      if (countLabel) {
        countLabel.textContent = `${questions.length} CARTAS PRONTAS`;
      }
    } catch (e) {
      console.error(e);
    }
  }
}
