import labels from './anagram-display.json';

const names: Record<string, string> = labels;
export function displayWord(word: string) {
  return names[word] ?? word.replace(/-/g, '');
}
