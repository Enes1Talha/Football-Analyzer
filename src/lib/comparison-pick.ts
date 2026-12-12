import questions from './more-less-questions.json';

// Refill each category independently so a long run never ends in a block of ties.
export function pickComparison(seen: string[], previous?: string) {
  const equal = Math.random() < 0.05;
  const category = questions.filter(q => (q.correctAnswer === 'equal') === equal);
  const used = new Set(seen);
  let pool = category.filter(q => !used.has(q.id) && q.id !== previous);
  if (!pool.length) {
    const ids = new Set(category.map(q => q.id));
    seen.splice(0, seen.length, ...seen.filter(id => !ids.has(id)));
    pool = category.filter(q => q.id !== previous);
  }
  const question = pool[Math.floor(Math.random() * pool.length)];
  seen.push(question.id);
  return question;
}
