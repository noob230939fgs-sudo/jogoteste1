import Phaser from 'phaser';
import { SCENES, COLORS } from '../utils/constants';
import { getAllQuestions, deleteQuestion } from '../database/Database';

export default class QuestionManagementScene extends Phaser.Scene {
  constructor() {
    super('QuestionManagementScene');
  }

  async create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const questions = await getAllQuestions();

    const managementHtml = `
      <div class="min-h-screen w-full max-w-md mx-auto night-sky flex flex-col px-page-margin py-gutter-xl gap-gutter-lg overflow-y-auto pointer-events-auto">
        <header class="flex items-center justify-between gap-gutter-md">
          <button id="btn-back-menu" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface border border-outline active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg">arrow_back</span>
          </button>
          <div class="flex flex-col items-center">
            <h1 class="font-headline text-headline-lg-mobile text-on-surface">Meu Baralho</h1>
            <span id="deck-count" class="font-label text-label-sm text-on-surface-muted">${questions.length} perguntas</span>
          </div>
          <button id="btn-restore" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-accent-pink border border-outline active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-lg">restart_alt</span>
          </button>
        </header>

        <div class="flex items-center justify-between gap-gutter-md">
          <button id="btn-add-question" class="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-primary text-on-primary border border-primary-luminous/40 active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-title-md">add</span>
            <span class="font-label text-label-lg">Nova pergunta</span>
          </button>
        </div>

        <main id="questions-list" class="flex flex-col gap-gutter-md pb-gutter-xl">
          ${questions.map(q => `
            <article class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md" data-id="${q.id}">
              <header class="flex items-center justify-between gap-gutter-sm">
                <span class="inline-flex items-center gap-gutter-xs font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full ${q.source === 'default' ? 'bg-primary-dark text-on-primary-dark border border-outline' : 'bg-primary/20 text-accent-pink border border-accent-pink/40'}">
                  <span class="material-symbols-outlined text-label-sm">${q.source === 'default' ? 'auto_awesome' : 'edit_note'}</span>
                  ${q.source === 'default' ? 'Original' : 'Criada por você'}
                </span>
                <div class="flex items-center gap-gutter-xs">
                  <button class="btn-edit inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface active:scale-90 transition-transform">
                    <span class="material-symbols-outlined text-title-md">edit</span>
                  </button>
                  <button class="btn-delete inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-elevated text-on-surface-muted active:scale-90 transition-transform">
                    <span class="material-symbols-outlined text-title-md">delete</span>
                  </button>
                </div>
              </header>
              <p class="font-body text-body-md text-on-surface">${q.text}</p>
            </article>
          `).join('')}
        </main>
      </div>
    `;

    this.domElement = this.add.dom(width / 2, height / 2).createFromHTML(managementHtml);
    this.domElement.setElementSize(width, height);

    this.setupEvents();
  }

  setupEvents() {
    this.domElement.getChildByID('btn-back-menu').addEventListener('click', () => {
      this.scene.start(SCENES.MENU);
    });

    this.domElement.getChildByID('btn-add-question').addEventListener('click', () => {
      this.scene.start('AddQuestionScene');
    });

    this.domElement.getChildByID('btn-restore').addEventListener('click', async () => {
      if (confirm('Deseja restaurar as perguntas originais? Isso apagará suas perguntas personalizadas.')) {
        const { restoreDefaultQuestions } = await import('../database/Database');
        await restoreDefaultQuestions();
        this.scene.restart();
      }
    });

    const list = this.domElement.getChildByID('questions-list');
    list.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('.btn-edit');
      const deleteBtn = e.target.closest('.btn-delete');
      const article = e.target.closest('article');

      if (!article) return;
      const id = article.dataset.id;

      if (editBtn) {
        this.scene.start('EditQuestionScene', { questionId: id });
      } else if (deleteBtn) {
        if (confirm('Excluir esta pergunta?')) {
          await deleteQuestion(id);
          article.remove();
          this.updateCount();
        }
      }
    });
  }

  updateCount() {
    const list = this.domElement.getChildByID('questions-list');
    const countEl = this.domElement.getChildByID('deck-count');
    const count = list.querySelectorAll('article').length;
    countEl.textContent = `${count} perguntas`;
  }
}
