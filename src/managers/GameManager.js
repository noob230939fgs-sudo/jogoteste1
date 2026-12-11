import { shuffleQuestions } from '../systems/ShuffleSystem';
import { getActiveQuestions } from '../database/Database';

export const GAME_STATES = {
  READY: 'READY',
  COUNTDOWN: 'COUNTDOWN',
  WAITING_REVEAL: 'WAITING_REVEAL',
  REVEALING: 'REVEALING',
  QUESTION_REVEALED: 'QUESTION_REVEALED',
  FINISHED: 'FINISHED'
};

export class GameManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.sessionId = null;
    this.shuffledQuestions = [];
    this.currentIndex = 0;
    this.round = 1;
    this.state = GAME_STATES.READY;
    this.cardState = 'CLOSED';
  }

  async startGame() {
    const activeQuestions = await getActiveQuestions();

    if (activeQuestions.length === 0) {
      throw new Error('Nenhuma pergunta disponível. Adicione perguntas primeiro.');
    }

    this.sessionId = `session-${Date.now()}`;
    this.shuffledQuestions = shuffleQuestions(activeQuestions);
    this.currentIndex = 0;
    this.round = 1;
    this.state = GAME_STATES.WAITING_REVEAL;
    this.cardState = 'CLOSED';

    return this.getCurrentQuestion();
  }

  getCurrentQuestion() {
    if (this.currentIndex >= this.shuffledQuestions.length) {
      return null;
    }
    return this.shuffledQuestions[this.currentIndex];
  }

  getCurrentRound() {
    return this.round;
  }

  getTotalQuestions() {
    return this.shuffledQuestions.length;
  }

  getState() {
    return this.state;
  }

  getCardState() {
    return this.cardState;
  }

  setState(state) {
    if (!Object.values(GAME_STATES).includes(state)) {
      throw new Error(`Estado inválido: ${state}`);
    }
    this.state = state;
  }

  setCardState(cardState) {
    this.cardState = cardState;
  }

  canReveal() {
    return this.state === GAME_STATES.WAITING_REVEAL;
  }

  startReveal() {
    if (!this.canReveal()) return false;
    this.state = GAME_STATES.REVEALING;
    this.cardState = 'REVEALING';
    return true;
  }

  completeReveal() {
    if (this.state !== GAME_STATES.REVEALING) return false;
    this.state = GAME_STATES.QUESTION_REVEALED;
    this.cardState = 'REVEALED';
    return true;
  }

  canAdvance() {
    return this.state === GAME_STATES.QUESTION_REVEALED;
  }

  nextQuestion() {
    if (!this.canAdvance()) return false;

    this.currentIndex++;

    if (this.currentIndex >= this.shuffledQuestions.length) {
      this.endGame();
      return null;
    }

    this.round++;
    this.state = GAME_STATES.WAITING_REVEAL;
    this.cardState = 'CLOSED';

    return this.getCurrentQuestion();
  }

  endGame() {
    this.state = GAME_STATES.FINISHED;
    this.cardState = 'CLOSED';
  }

  isFinished() {
    return this.state === GAME_STATES.FINISHED;
  }

  getSessionData() {
    return {
      sessionId: this.sessionId,
      round: this.round,
      totalQuestions: this.shuffledQuestions.length,
      answeredCount: this.currentIndex + (this.state === GAME_STATES.QUESTION_REVEALED || this.state === GAME_STATES.FINISHED ? 1 : 0)
    };
  }
}

// Singleton instance
let gameManagerInstance = null;

export function getGameManager() {
  if (!gameManagerInstance) {
    gameManagerInstance = new GameManager();
  }
  return gameManagerInstance;
}

export function resetGameManager() {
  gameManagerInstance = new GameManager();
}
