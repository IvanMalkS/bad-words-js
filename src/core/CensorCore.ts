import dictionary from './censor-dictionary.json';

export type CensorVariant = 'strict' | 'normal';

/**
 * Основное ядро логики цензурирования.
 * Отвечает за нормализацию текста, управление списком паттернов и проверку на наличие нецензурной лексики.
 */
export class CensorCore {
  private regex!: RegExp;
  private passPatterns: RegExp[] = [];
  private normalizationMap: Array<{ regex: RegExp; replacement: string }> = [];
  private customBadPatterns: string[] = [];

  /**
   * Создает экземпляр ядра цензора.
   * @param config - Объект конфигурации словаря (по умолчанию загружается из JSON).
   * @param variant - Режим строгости фильтрации ('normal' или 'strict').
   */
  constructor(private config = dictionary, private variant: CensorVariant = 'normal') {
    this.initNormalization();
    this.passPatterns = config.exceptions.map((w) => new RegExp(this.escapeRegExp(w), 'iu'));
    this.rebuildRegex();
  }

  /**
   * Инициализирует карту замен для нормализации символов (например, замена '3' на 'з').
   * @private
   */
  private initNormalization() {
    this.normalizationMap = [];
    Object.keys(this.config.charMapping).forEach((char) => {
      this.normalizationMap.push({
        regex: new RegExp(this.config.charMapping[char as keyof typeof this.config.charMapping], 'giu'),
        replacement: char,
      });
    });
  }

  /**
   * Экранирует специальные символы в строке для использования в RegExp.
   * @param str - Исходная строка.
   * @returns Строка с экранированными спецсимволами.
   * @private
   */
  private escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Добавляет регулярное выражение в список исключений (слова, которые не будут цензурироваться).
   * @param pattern - Регулярное выражение для исключения.
   */
  public addPassPattern(pattern: RegExp) {
    this.passPatterns.push(pattern);
  }

  /**
   * Добавляет новый паттерн нецензурного слова и пересобирает основное регулярное выражение.
   * @param pattern - Строка паттерна нецензурного слова.
   */
  public addBadPattern(pattern: string) {
    this.customBadPatterns.push(pattern);
    this.rebuildRegex();
  }

  /**
   * Очищает список пользовательских паттернов нецензурных слов и пересобирает регулярное выражение.
   */
  public clearBadPatterns() {
    this.customBadPatterns = [];
    this.rebuildRegex();
  }

  /**
   * Очищает список паттернов-исключений.
   */
  public clearPassPatterns() {
    this.passPatterns = [];
  }

  /**
   * Сборка основного регулярного выражения на основе конфига, выбранного варианта и пользовательских паттернов.
   * @private
   */
  private rebuildRegex() {
    const pretext = this.config.prefixes.join('|');
    let patterns = [...this.config.basePatterns];

    if (this.variant === 'strict') {
      patterns.push(...this.config.strongPatterns);
    }

    patterns.push(...this.customBadPatterns);

    const fullPatterns = patterns.map((p) => `(?:${pretext})?${p}`);

    try {
      this.regex = new RegExp(fullPatterns.join('|'), 'giu');
    } catch (e) {
      console.error('RuCensor: Regex compilation error', e);
      this.regex = /(?!)/;
    }
  }

  /**
   * Возвращает строку префиксов, используемых в регулярных выражениях.
   * Используется для сохранения обратной совместимости.
   * @returns Строка с префиксами, разделенными '|'.
   */
  public getPrefixesString(): string {
    return this.config.prefixes.join('|');
  }

  /**
   * Обрабатывает текст, заменяя найденные нецензурные слова на указанную строку.
   * @param text - Исходный текст для обработки.
   * @param replaceString - Строка или символ, на который будут заменены нецензурные слова.
   * @returns Обработанный текст.
   */
  public process(text: string, replaceString: string): string {
    if (!text) return '';
    const tokens = text.split(/(\s+|[^a-zA-Zа-яА-ЯёЁ0-9]+)/u);

    return tokens
      .map((token) => {
        if (!token.trim()) return token;
        if (this.shouldPass(token)) return token;

        const normalized = this.normalize(token);
        if (this.regex.test(normalized)) {
          this.regex.lastIndex = 0;
          return replaceString.repeat(token.length);
        }
        return token;
      })
      .join('');
  }

  /**
   * Проверяет текст на наличие нецензурных слов без их замены.
   * @param text - Исходный текст для проверки.
   * @returns true, если в тексте найдены нецензурные слова, иначе false.
   */
  public check(text: string): boolean {
    const tokens = text.split(/(\s+|[^a-zA-Zа-яА-ЯёЁ0-9]+)/u);
    for (const token of tokens) {
      if (!token.trim() || this.shouldPass(token)) continue;
      const normalized = this.normalize(token);
      if (this.regex.test(normalized)) {
        this.regex.lastIndex = 0;
        return true;
      }
    }
    return false;
  }

  /**
   * Проверяет, является ли слово исключением.
   * @param word - Слово для проверки.
   * @returns true, если слово соответствует одному из паттернов исключений.
   * @private
   */
  private shouldPass(word: string): boolean {
    return this.passPatterns.some((p) => p.test(word));
  }

  /**
   * Нормализует текст: приводит к нижнему регистру, заменяет похожие символы и удаляет повторяющиеся буквы.
   * @param text - Исходный текст.
   * @returns Нормализованный текст.
   * @private
   */
  private normalize(text: string): string {
    let res = text.toLowerCase();
    for (const { regex, replacement } of this.normalizationMap) {
      res = res.replace(regex, replacement);
    }
    return res.replace(/([а-яa-z])\1+/gu, '$1');
  }
}
