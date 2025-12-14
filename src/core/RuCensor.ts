import { CensorCore, CensorVariant } from './CensorCore';

/**
 * Адаптер для обеспечения обратной совместимости с старой.
 * Использует оптимизированное ядро CensorCore для обработки текста.
 */
export default class RuCensor {
  /**
   * Экземпляр ядра цензурирования.
   * @private
   */
  private engine: CensorCore;

  /**
   * Создает экземпляр класса RuCensor.
   * @param variant - Режим работы ('normal' или 'strict'). По умолчанию 'normal'.
   */
  constructor(variant: CensorVariant = 'normal') {
    this.engine = new CensorCore(undefined, variant);
  }

  /**
   * Возвращает строку шаблонов префиксов.
   * @deprecated Метод оставлен для совместимости с оригинальным API, но не рекомендуется к использованию.
   * @returns Строка паттернов префиксов.
   */
  public getPretextPatterns(): string {
    return this.engine.getPrefixesString();
  }

  /**
   * Проверяет текст на наличие нецензурных слов и заменяет их на указанную строку.
   * @param text - Текст для проверки.
   * @param replace - Строка для замены нецензурных слов.
   * @returns Обработанный текст.
   */
  public replace(text: string, replace: string): string {
    return this.engine.process(text, replace);
  }

  /**
   * Проверяет текст на наличие нецензурных слов.
   * @param text - Текст для проверки.
   * @returns true, если в тексте найдены нецензурные слова, иначе false.
   */
  public isContainsBadWords(text: string): boolean {
    return this.engine.check(text);
  }

  /**
   * Добавляет новый паттерн исключения (слова, которые будут пропускаться фильтром).
   * @param pattern - Регулярное выражение для исключения.
   */
  public addPassPatterns(pattern: RegExp): void {
    this.validateRegex(pattern);
    this.engine.addPassPattern(pattern);
  }

  /**
   * Добавляет новый паттерн нецензурного слова.
   * @param pattern - Строка паттерна.
   * @throws {Error} Если паттерн пустой или является невалидным регулярным выражением.
   */
  public addBadWordPattern(pattern: string): void {
    if (!pattern) throw new Error('Pattern must be provided');
    this.validateRegex(new RegExp(pattern));
    this.engine.addBadPattern(pattern);
  }

  /**
   * Очищает список пользовательских паттернов нецензурных слов.
   */
  public clearBadWordPattern(): void {
    this.engine.clearBadPatterns();
  }

  /**
   * Очищает список паттернов-исключений.
   */
  public clearPassPatterns(): void {
    this.engine.clearPassPatterns();
  }

  /**
   * Проверяет валидность регулярного выражения.
   * Используется для эмуляции поведения оригинальной библиотеки с выбросом ошибок.
   * @param pattern - Регулярное выражение для проверки.
   * @throws {Error} Если регулярное выражение невалидно.
   * @private
   */
  private validateRegex(pattern: RegExp): void {
    if (!pattern) throw new Error('Provide pattern');
    try {
      new RegExp(pattern);
    } catch (e) {
      if (e instanceof SyntaxError) throw new Error('Invalid regular expression pattern');
      throw e;
    }
  }
}
