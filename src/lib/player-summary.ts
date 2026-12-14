export function formSummary(history: readonly {won:boolean|null}[]) {
  const n = history.length;
  if (!n) return null;
  const rate = Math.round(100 * history.filter(h => h.won).length / n);
  return {
    label: 'Son ' + n + ' maç · %' + rate + ' galibiyet',
    form: history.slice(0,5).reverse().map(({won}) => won === null ? 'B' : won ? 'G' : 'M')
  };
}

export function leagueGap(board: {points:number}[], points:number) {
  const top = Math.max(points,...board.map(r=>r.points));
  if (top > points) return 'Liderle aranda ' + (top-points) + ' puan var';
  if (!top) return 'Haftanın ilk puanını al';
  return board.filter(r=>r.points===top).length > 1 ? 'Liderliği paylaşıyorsun' : 'Lidersin';
}
