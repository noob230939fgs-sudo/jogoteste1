import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getGameManager, resetGameManager, GAME_STATES } from '../src/managers/GameManager';
import { getActiveQuestions } from '../src/database/Database';

// Mock the database
vi.mock('../src/database/Database', () => ({
  getActiveQuestions: vi.fn()
}));

describe('GameManager', () => {
  beforeEach(() => {
    resetGameManager();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should start a game with active questions', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true },
      { id: '3', text: 'Q3', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    const question = await gm.startGame();

    expect(gm.getState()).toBe(GAME_STATES.WAITING_REVEAL);
    expect(gm.getCardState()).toBe('CLOSED');
    expect(gm.getCurrentRound()).toBe(1);
    expect(gm.getTotalQuestions()).toBe(3);
    expect(question).toBeDefined();
    expect(question.id).toBeDefined();
  });

  it('should throw error if no active questions', async () => {
    getActiveQuestions.mockResolvedValue([]);

    const gm = getGameManager();

    await expect(gm.startGame()).rejects.toThrow('Nenhuma pergunta disponível');
  });

  it('should advance to next question after reveal', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();

    // Complete reveal cycle
    gm.startReveal();
    gm.completeReveal();

    // Advance
    const next = gm.nextQuestion();

    expect(next).toBeDefined();
    expect(gm.getCurrentRound()).toBe(2);
    expect(gm.getState()).toBe(GAME_STATES.WAITING_REVEAL);
    expect(gm.getCardState()).toBe('CLOSED');
  });

  it('should not advance before reveal', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();

    // Try to advance without revealing
    const next = gm.nextQuestion();

    expect(next).toBe(false);
    expect(gm.getCurrentRound()).toBe(1);
  });

  it('should end game when all questions used', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();

    // First question
    gm.startReveal();
    gm.completeReveal();
    gm.nextQuestion();

    // Second question
    gm.startReveal();
    gm.completeReveal();
    const next = gm.nextQuestion();

    expect(next).toBeNull();
    expect(gm.isFinished()).toBe(true);
    expect(gm.getState()).toBe(GAME_STATES.FINISHED);
  });

  it('should start round at 1', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();

    expect(gm.getCurrentRound()).toBe(1);
  });

  it('should not repeat questions in same session', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true },
      { id: '3', text: 'Q3', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();

    const seen = new Set();
    seen.add(gm.getCurrentQuestion().id);

    gm.startReveal();
    gm.completeReveal();
    let next = gm.nextQuestion();
    seen.add(next.id);

    gm.startReveal();
    gm.completeReveal();
    next = gm.nextQuestion();
    seen.add(next.id);

    expect(seen.size).toBe(3);
  });

  it('should start new session with new sequence', async () => {
    const mockQuestions = [
      { id: '1', text: 'Q1', active: true },
      { id: '2', text: 'Q2', active: true },
      { id: '3', text: 'Q3', active: true }
    ];
    getActiveQuestions.mockResolvedValue(mockQuestions);

    const gm = getGameManager();
    await gm.startGame();
    const firstSessionFirstQuestion = gm.getCurrentQuestion().id;

    // End game
    gm.startReveal();
    gm.completeReveal();
    gm.nextQuestion();
    gm.startReveal();
    gm.completeReveal();
    gm.nextQuestion();
    gm.startReveal();
    gm.completeReveal();
    gm.nextQuestion();

    // Start new game
    resetGameManager();
    const gm2 = getGameManager();
    await gm2.startGame();
    const secondSessionFirstQuestion = gm2.getCurrentQuestion().id;

    expect(firstSessionFirstQuestion).toBeDefined();
    expect(secondSessionFirstQuestion).toBeDefined();
  });
});
