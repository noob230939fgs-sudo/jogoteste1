import {
  getAllQuestions,
  getActiveQuestions,
  addQuestion as dbAdd,
  updateQuestion as dbUpdate,
  deleteQuestion as dbDelete,
  restoreDefaultQuestions as dbRestore
} from '../database/Database';
import { v4 as uuidv4 } from 'uuid'; // I don't have uuid installed, I'll use a simple generator

function generateId() {
  return 'q-' + Math.random().toString(36).substr(2, 9);
}

export const QuestionRepository = {
  async fetchAll() {
    return getAllQuestions();
  },

  async fetchActive() {
    return getActiveQuestions();
  },

  async add(text) {
    if (!text || text.trim().length === 0) {
      throw new Error('O texto da pergunta não pode estar vazio.');
    }

    const newQuestion = {
      id: generateId(),
      text: text.trim(),
      source: 'custom',
      active: true,
      modified: false,
      createdAt: new Date().toISOString()
    };

    return dbAdd(newQuestion);
  },

  async update(id, text) {
    if (!text || text.trim().length === 0) {
      throw new Error('O texto da pergunta não pode estar vazio.');
    }

    const question = await this.getById(id);
    const updateData = {
      text: text.trim(),
      modified: true
    };

    return dbUpdate(id, updateData);
  },

  async delete(id) {
    return dbDelete(id);
  },

  async restore() {
    return dbRestore();
  },

  async toggleActive(id, active) {
    return dbUpdate(id, { active });
  }
};
