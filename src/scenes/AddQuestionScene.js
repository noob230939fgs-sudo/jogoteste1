import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { QuestionRepository } from '../database/QuestionRepository';

export default class AddQuestionScene extends Phaser.Scene {
  constructor() {
    super('AddQuestionScene');
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const addHtml = `
      <div class="min-h-screen w-full max-w-md mx-auto night-sky flex flex-col justify-between px-page-margin py-gutter-xl gap-gutter-xl pointer-events-auto">
        <header class="flex items-center justify-between gap-gutter-md">
          <button id="btn-back" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface border border-outline active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg">close</span>
          </button>
          <h1 class="font-headline text-headline-lg-mobile text-on-surface">Nova Pergunta</h1>
          <div class="w-11 h-11"></div>
        </header>

        <main class="flex-1 flex flex-col justify-center">
          <form id="new-question-form" class="rounded-lg bg-surface-container border border-outline p-gutter-xl shadow-2xl shadow-scrim/80 flex flex-col gap-gutter-lg">
            <div class="flex items-center gap-gutter-sm text-accent-pink">
              <span class="material-symbols-outlined text-title-md">auto_awesome</span>
              <span class="font-label text-label-sm uppercase tracking-wider">Carta personalizada</span>
            </div>

            <label class="w-full flex flex-col gap-gutter-sm">
              <span class="font-label text-label-lg text-on-surface">Texto da pergunta</span>
              <textarea id="question-input" rows="5" maxlength="180" required placeholder="Escreva uma pergunta intrigante ou divertida para revelar na roda..." aria-describedby="char-counter" class="w-full rounded-md bg-surface-elevated border border-outline px-gutter-lg py-gutter-md font-body text-body-lg text-on-surface placeholder:text-on-surface-muted focus:border-primary-luminous focus:ring-1 focus:ring-primary-luminous focus:outline-none resize-none"></textarea>
              <div class="flex items-center justify-between">
                <span class="font-label text-label-sm text-on-surface-muted">Dica: prefira perguntas abertas</span>
                <span id="char-counter" class="font-label text-label-sm text-accent-pink">0 / 180</span>
              </div>
            </label>
          </form>
        </main>

        <footer class="flex flex-col gap-gutter-md pb-gutter-sm">
          <button type="submit" form="new-question-form" id="btn-save" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-primary text-on-primary border border-primary-luminous/40 active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-md">check</span>
            <span class="font-label text-label-lg">Salvar pergunta</span>
          </button>
          <button id="btn-cancel" class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-surface-container text-on-surface border border-outline active:scale-95 transition-transform">
            <span class="font-label text-label-lg">Cancelar</span>
          </button>
        </footer>
      </div>
    `;

    this.domElement = this.add.dom(width / 2, height / 2).createFromHTML(addHtml);
    this.domElement.setElementSize(width, height);

    this.setupEvents();
  }

  setupEvents() {
    const input = this.domElement.getChildById('question-input');
    const counter = this.domElement.getChildById('char-counter');
    const form = this.domElement.getChildById('new-question-form');
    const btnBack = this.domElement.getChildById('btn-back');
    const btnCancel = this.domElement.getChildById('btn-cancel');

    if (input && counter) {
      input.addEventListener('input', () => {
        counter.textContent = `${input.value.length} / 180`;
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;

        try {
          await QuestionRepository.add(text);
          this.scene.start('QuestionManagementScene');
        } catch (error) {
          alert(error.message);
        }
      });
    }

    if (btnBack) {
      btnBack.addEventListener('click', () => {
        this.scene.start(SCENES.QUESTION_MANAGEMENT);
      });
    }

    if (btnCancel) {
      btnCancel.addEventListener('click', () => {
        this.scene.start(SCENES.QUESTION_MANAGEMENT);
      });
    }
  }
}
