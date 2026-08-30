import { BoardGrid, TetrominoType, Position } from './types';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export const TETROMINOS: Record<TetrominoType, { shape: number[][]; color: string }> = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00f0f0',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#a000f0',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00f000',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#f00000',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000f0',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#f0a000',
  },
};

export const TETROMINO_TYPES: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

let bag: TetrominoType[] = [];

function shuffleBag(): void {
  bag = [...TETROMINO_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
}

export function resetBag(): void {
  bag = [];
}

export function createRandomTetromino(startPosition: Position) {
  if (bag.length === 0) shuffleBag();
  const type = bag.pop()!;
  const tetromino = TETROMINOS[type];
  return {
    type,
    shape: tetromino.shape.map((row) => [...row]),
    position: { ...startPosition },
    color: tetromino.color,
    rotation: 0,
  };
}

export function rotate(shape: number[][]): number[][] {
  const N = shape.length;
  const rotated = Array.from({ length: N }, () => Array(N).fill(0));
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      rotated[x][N - 1 - y] = shape[y][x];
    }
  }
  return rotated;
}

export function getRotationState(shape: number[][]): number {
  const N = shape.length;
  if (N === 4) {
    // I piece states by filled row/col pattern
    if (shape[1][0] === 1 && shape[1][1] === 1 && shape[1][2] === 1 && shape[1][3] === 1) return 0;
    if (shape[0][2] === 1 && shape[1][2] === 1 && shape[2][2] === 1 && shape[3][2] === 1) return 1;
    if (shape[2][0] === 1 && shape[2][1] === 1 && shape[2][2] === 1 && shape[2][3] === 1) return 2;
    if (shape[0][1] === 1 && shape[1][1] === 1 && shape[2][1] === 1 && shape[3][1] === 1) return 3;
  }
  // JLSTZ: check bottom-right corner of 3x3
  if (N >= 3) {
    if (shape[0][0] === 0 && shape[0][2] === 1) return 0;
    if (shape[0][2] === 1 && shape[2][2] === 1) return 1;
    if (shape[2][0] === 1 && shape[2][2] === 0) return 2;
    if (shape[0][0] === 1 && shape[2][0] === 1) return 3;
  }
  return 0;
}

// SRS Wall Kick offset tables: [dx, dy]
// JLSTZ pieces
const JLSTZ_KICKS: Record<string, [number, number][]> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

// I piece
const I_KICKS: Record<string, [number, number][]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function getWallKicks(type: TetrominoType, fromState: number, toState: number): [number, number][] {
  const key = `${fromState}>${toState}`;
  if (type === 'I') return I_KICKS[key] ?? [[0, 0]];
  if (type === 'O') return [[0, 0]];
  return JLSTZ_KICKS[key] ?? [[0, 0]];
}

export function createTetrominoOfType(type: TetrominoType, startPosition: Position) {
  const tetromino = TETROMINOS[type];
  return {
    type,
    shape: tetromino.shape.map((row) => [...row]),
    position: { ...startPosition },
    color: tetromino.color,
    rotation: 0,
  };
}
