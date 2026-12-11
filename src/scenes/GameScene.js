import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { getGameManager } from '../managers/GameManager';
import { QuestionCard } from '../entities/QuestionCard';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME);
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const gameManager = getGameManager();

    // UI Overlay using DOM
    const gameHtml = `
      <div class="relative min-h-screen w-full max-w-md mx-auto flex flex-col justify-between px-page-margin py-gutter-xl overflow-hidden pointer-events-none">
        <!-- Header -->
        <header class="relative z-10 flex items-center justify-between pt-gutter-sm pointer-events-auto">
          <button id="btn-back" type="button" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface border border-outline active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg">arrow_back</span>
          </button>
          <div class="flex flex-col items-center">
            <span id="round-label" class="font-label text-label-sm text-accent-pink uppercase tracking-widest">PERGUNTA #1</span>
            <span id="progress-label" class="font-label text-[10px] text-on-surface-muted">1 de 12</span>
          </div>
          <button id="btn-pause" type="button" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface border border-outline active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg">pause</span>
          </button>
        </header>

        <!-- Placeholder for card anchor -->
        <main class="relative z-0 flex-1 flex items-center justify-center py-gutter-lg">
          <!-- Card rendered via Phaser behind the UI -->
        </main>
      </div>
    `;

    this.domElement = this.add.dom(width / 2, height / 2).createFromHTML(gameHtml);
    this.domElement.setElementSize(width, height);

    this.setupEvents();

    // Create the card
    const question = gameManager.getCurrentQuestion();
    this.card = new QuestionCard(
      this,
      width / 2,
      height / 2,
      question,
      () => this.handleReveal(),
      () => this.nextRound()
    );

    this.updateUI();
  }

  setupEvents() {
    this.domElement.getChildByID('btn-back').addEventListener('click', () => {
      if (confirm('Deseja realmente sair da partida?')) {
        this.scene.start(SCENES.MENU);
      }
    });

    this.domElement.getChildByID('btn-pause').addEventListener('click', () => {
      this.scene.pause();
      this.scene.launch('SettingsModalScene', { returnScene: SCENES.GAME });
    });
  }

  handleReveal() {
    const gm = getGameManager();
    gm.completeReveal();
  }

  updateUI() {
    const gm = getGameManager();
    const session = gm.getSessionData();

    this.domElement.getChildByID('round-label').textContent = `PERGUNTA #${session.round}`;
    this.domElement.getChildByID('progress-label').textContent = `${session.round} de ${session.totalQuestions}`;
  }

  nextRound() {
    const gm = getGameManager();
    const next = gm.nextQuestion();

    if (next) {
      this.updateUI();
      this.card.resetForNextQuestion(next);
    } else {
      this.scene.start(SCENES.GAME_OVER);
    }
  }
}
