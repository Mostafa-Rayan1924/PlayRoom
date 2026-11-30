// منطق كانسة الألغام: لوحة rows×cols فيها mines لغم، وأول نقرة دايمًا آمنة.

export const neighborsOf = (i, rows, cols) => {
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
  }
  return out;
};

export function placeMines(size, mines, safe) {
  const cells = Array.from({ length: size }, (_, i) => i).filter((i) => i !== safe);
  for (let i = cells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return new Set(cells.slice(0, mines));
}

export function buildBoard(rows, cols, mines, safe) {
  const mineSet = placeMines(rows * cols, mines, safe);
  return Array.from({ length: rows * cols }, (_, i) => ({
    mine: mineSet.has(i),
    n: neighborsOf(i, rows, cols).filter((j) => mineSet.has(j)).length,
    open: false,
    flag: false,
    hit: false,
  }));
}

/** بيفتح الخلية ويرجّع نسخة جديدة من اللوحة + هل اتفجر لغم. */
export function reveal(board, i, rows, cols) {
  if (board[i].open || board[i].flag) return { board, boom: false };
  const next = board.map((c) => ({ ...c }));
  if (next[i].mine) {
    next[i].open = true;
    next[i].hit = true;
    next.forEach((c) => { if (c.mine) c.open = true; });
    return { board: next, boom: true };
  }
  const stack = [i];
  while (stack.length) {
    const j = stack.pop();
    if (next[j].open || next[j].flag) continue;
    next[j].open = true;
    if (next[j].n === 0) {
      for (const k of neighborsOf(j, rows, cols)) {
        if (!next[k].open && !next[k].mine) stack.push(k);
      }
    }
  }
  return { board: next, boom: false };
}

export const isWin = (board) => board.every((c) => c.open || c.mine);
