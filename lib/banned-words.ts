import bannedWordsData from '@/data/banned-words.json';

export interface LocalViolation {
  word: string;
  category: string;
  categoryName: string;
  suggestion: string;
  positions: number[];
}

interface CategoryData {
  name: string;
  description: string;
  words: string[];
  suggestion: string;
}

export function detectLocalViolations(text: string): LocalViolation[] {
  const violations: LocalViolation[] = [];
  const categories = bannedWordsData.categories as Record<string, CategoryData>;

  for (const [categoryKey, categoryData] of Object.entries(categories)) {
    for (const word of categoryData.words) {
      const positions: number[] = [];
      let startIndex = 0;

      while (startIndex < text.length) {
        const index = text.indexOf(word, startIndex);
        if (index === -1) break;
        positions.push(index);
        startIndex = index + 1;
      }

      if (positions.length > 0) {
        violations.push({
          word,
          category: categoryKey,
          categoryName: categoryData.name,
          suggestion: categoryData.suggestion,
          positions,
        });
      }
    }
  }

  return violations;
}

export function formatViolationsForPrompt(violations: LocalViolation[]): string {
  if (violations.length === 0) return '未发现本地词库中的违禁词';

  return violations
    .map((v) => `"${v.word}"（${v.categoryName}）- ${v.suggestion}`)
    .join('；');
}
