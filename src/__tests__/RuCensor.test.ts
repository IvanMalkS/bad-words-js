import * as fs from 'fs';
import * as path from 'path';
import RuCensor, { RuCensorLegacy } from '../';

type CensorConstructor = new (variant?: 'strict' | 'normal') => {
  replace(text: string, replace: string): string;
  isContainsBadWords(text: string): boolean;
  addPassPatterns(pattern: RegExp): void;
  addBadWordPattern(pattern: string): void;
  clearBadWordPattern(): void;
  clearPassPatterns(): void;
};

const implementations: { name: string; Class: CensorConstructor }[] = [
  { name: 'RuCensor (Adapter/Core)', Class: RuCensor as any },
  { name: 'RuCensorLegacy (Original)', Class: RuCensorLegacy as any },
];

describe('RuCensor Library Tests', () => {
  let badWords: string[];

  beforeAll(() => {
    const filePath = path.join(__dirname, 'badWords.txt');
    const data = fs.readFileSync(filePath, 'utf-8');
    badWords = data
      .split('\n')
      .map((word) => word.trim())
      .filter((word) => word.length > 0);
  });

  implementations.forEach(({ name, Class }) => {
    describe(`Implementation: ${name}`, () => {
      let censor: InstanceType<CensorConstructor>;

      beforeEach(() => {
        censor = new Class('normal');
      });

      describe('replace', () => {
        it('should replace bad words with replacement string (strict mode)', () => {
          censor = new Class('strict');
          const replacement = '*';
          const sampleWords = badWords.slice(0, 50);

          sampleWords.forEach((word) => {
            const text = `Это ${word} текст`;
            const result = censor.replace(text, replacement);
            expect(result).toContain(replacement.repeat(word.length));
            expect(result).not.toContain(word);
          });
        });

        it('should not replace exceptions (default dictionary)', () => {
          const allowedWord = 'заштрихуй';
          const text = `Это ${allowedWord} текст`;
          const result = censor.replace(text, '*');
          expect(result).toBe(`Это ${allowedWord} текст`);
        });
      });

      describe('isContainsBadWords', () => {
        it('should detect bad words in text', () => {
          censor = new Class('strict');
          const sampleWords = badWords.slice(0, 20);

          sampleWords.forEach((word) => {
            const text = `Тут написано ${word}`;
            const contains = censor.isContainsBadWords(text);
            expect(contains).toBe(true);
          });
        });

        it('should not detect allowed words as bad', () => {
          const allowedWord = 'заштрихуй';
          const text = `Это ${allowedWord} текст`;
          expect(censor.isContainsBadWords(text)).toBe(false);
        });
      });

      describe('addPassPatterns', () => {
        it('should add a new pass pattern and skip matching words', () => {
          censor = new Class('strict');
          const safeWord = 'новоеслово';
          censor.addBadWordPattern(safeWord);
          expect(censor.isContainsBadWords(safeWord)).toBe(true);

          censor.addPassPatterns(/новоеслово/i);
          const result = censor.replace(`Это ${safeWord}`, '*');
          expect(result).toBe(`Это ${safeWord}`);
        });

        it('should fail when creating invalid RegExp passed as argument', () => {
          expect(() => {
            censor.addPassPatterns(new RegExp('invalid['));
          }).toThrow(SyntaxError);
        });
      });

      describe('addBadWordPattern', () => {
        it('should add a new bad word pattern and detect it', () => {
          const newBadWord = 'синица';
          const text = `Летит ${newBadWord}`;

          expect(censor.isContainsBadWords(text)).toBe(false);

          censor.addBadWordPattern(newBadWord);
          expect(censor.isContainsBadWords(text)).toBe(true);
          expect(censor.replace(text, '*')).toBe(`Летит ${'*'.repeat(newBadWord.length)}`);
        });
      });

      describe('clearBadWordPattern', () => {
        it('should clear added bad word patterns', () => {
          const badWord = 'синица';
          censor.addBadWordPattern(badWord);
          expect(censor.isContainsBadWords(badWord)).toBe(true);

          censor.clearBadWordPattern();
          expect(censor.isContainsBadWords(badWord)).toBe(false);
        });
      });

      describe('clearPassPatterns', () => {
        it('should clear all pass patterns', () => {
          const allowedWord = 'заштрихуй';

          expect(censor.isContainsBadWords(allowedWord)).toBe(false);

          censor.clearPassPatterns();

          expect(censor.isContainsBadWords(allowedWord)).toBe(true);

          const result = censor.replace(`Текст ${allowedWord}`, '*');
          expect(result).toContain('*');
        });
      });
    });
  });
});
