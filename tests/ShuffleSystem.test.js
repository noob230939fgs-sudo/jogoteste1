import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fisherYatesShuffle, shuffleQuestions } from '../src/systems/ShuffleSystem';

describe('ShuffleSystem', () => {
  describe('fisherYatesShuffle', () => {
    it('should return an array of the same length', () => {
      const input = [1, 2, 3, 4, 5];
      const result = fisherYatesShuffle(input);
      expect(result.length).toBe(input.length);
    });

    it('should not modify the original array', () => {
      const input = [1, 2, 3, 4, 5];
      const originalCopy = [...input];
      fisherYatesShuffle(input);
      expect(input).toEqual(originalCopy);
    });

    it('should contain all the same elements', () => {
      const input = [1, 2, 3, 4, 5];
      const result = fisherYatesShuffle(input);
      expect(result.sort()).toEqual(input.sort());
    });

    it('should handle empty array', () => {
      const result = fisherYatesShuffle([]);
      expect(result).toEqual([]);
    });

    it('should handle single element array', () => {
      const result = fisherYatesShuffle([42]);
      expect(result).toEqual([42]);
    });

    it('should produce different orderings', () => {
      const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const results = new Set();

      for (let i = 0; i < 100; i++) {
        results.add(fisherYatesShuffle(input).join(','));
      }

      // With 10 elements, 100 shuffles should produce multiple unique orderings
      expect(results.size).toBeGreaterThan(1);
    });
  });

  describe('shuffleQuestions', () => {
    it('should filter only active questions', () => {
      const questions = [
        { id: '1', text: 'Q1', active: true },
        { id: '2', text: 'Q2', active: false },
        { id: '3', text: 'Q3', active: true }
      ];

      const result = shuffleQuestions(questions);
      expect(result.length).toBe(2);
      expect(result.every(q => q.active)).toBe(true);
    });

    it('should not modify original array', () => {
      const questions = [
        { id: '1', text: 'Q1', active: true },
        { id: '2', text: 'Q2', active: true }
      ];
      const originalCopy = questions.map(q => ({ ...q }));

      shuffleQuestions(questions);

      expect(questions).toEqual(originalCopy);
    });

    it('should return empty array if no active questions', () => {
      const questions = [
        { id: '1', text: 'Q1', active: false },
        { id: '2', text: 'Q2', active: false }
      ];

      const result = shuffleQuestions(questions);
      expect(result).toEqual([]);
    });
  });
});
