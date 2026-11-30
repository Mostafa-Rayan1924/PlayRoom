export const SIZE = 4;

export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

export function addRandom(board, rnd = Math.random) {
  const cells = [];
  board.forEach((row, r) => row.forEach((v, c) => { if (!v) cells.push([r, c]); }));
  if (!cells.length) return { board, at: null };
  const [r, c] = cells[Math.floor(rnd() * cells.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = rnd() < 0.9 ? 2 : 4;
  return { board: next, at: r * SIZE + c };
}

function slideLine(line) {
  const nums = line.filter(Boolean);
  const out = [];
  let gain = 0;
  for (let i = 0; i < nums.length; i += 1) {
    if (nums[i] === nums[i + 1]) {
      out.push(nums[i] * 2);
      gain += nums[i] * 2;
      i += 1;
    } else out.push(nums[i]);
  }
  while (out.length < SIZE) out.push(0);
  return { line: out, gain };
}

/** dir: left | right | up | down */
export function move(board, dir) {
  let gain = 0;
  let moved = false;
  const next = emptyBoard();
  for (let i = 0; i < SIZE; i += 1) {
    let line;
    if (dir === 'left' || dir === 'right') line = board[i].slice();
    else line = board.map((row) => row[i]);
    if (dir === 'right' || dir === 'down') line.reverse();
    const res = slideLine(line);
    gain += res.gain;
    let out = res.line;
    if (dir === 'right' || dir === 'down') out = out.slice().reverse();
    for (let j = 0; j < SIZE; j += 1) {
      if (dir === 'left' || dir === 'right') next[i][j] = out[j];
      else next[j][i] = out[j];
    }
  }
  for (let r = 0; r < SIZE; r += 1) for (let c = 0; c < SIZE; c += 1) if (next[r][c] !== board[r][c]) moved = true;
  return { board: next, gain, moved };
}

export function canMove(board) {
  return ['left', 'right', 'up', 'down'].some((d) => move(board, d).moved);
}

export function maxTile(board) {
  return Math.max(...board.flat());
}
