import { BoardGrid, TetrominoType, Position } from '../types';
import { BOARD_WIDTH, BOARD_HEIGHT, TETROMINOS, rotate } from '../tetrominos';

export function checkCollision(board: BoardGrid, shape: number[][], position: Position): boolean {
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (shape[y][x]) {
        const newX = position.x + x;
        const newY = position.y + y;
        if (
          newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT ||
          (newY >= 0 && board[newY][newX] !== null)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

export function dropToBottom(board: BoardGrid, shape: number[][], startX: number): number {
  let y = 0;
  while (!checkCollision(board, shape, { x: startX, y: y + 1 })) {
    y++;
  }
  return y;
}

export function lockOnBoard(board: BoardGrid, shape: number[][], type: TetrominoType, posX: number, posY: number): BoardGrid {
  const newBoard = board.map((row) => [...row]);
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (shape[y][x]) {
        const boardY = posY + y;
        const boardX = posX + x;
        if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
          newBoard[boardY][boardX] = type;
        }
      }
    }
  }
  return newBoard;
}

export function clearLines(board: BoardGrid): { board: BoardGrid; linesCleared: number } {
  const newBoard = board.filter((row) => row.some((cell) => cell === null));
  const linesCleared = BOARD_HEIGHT - newBoard.length;
  while (newBoard.length < BOARD_HEIGHT) {
    newBoard.unshift(Array.from<TetrominoType | null>({ length: BOARD_WIDTH }).fill(null));
  }
  return { board: newBoard, linesCleared };
}

export function getColumnHeights(board: BoardGrid): number[] {
  const heights: number[] = [];
  for (let x = 0; x < BOARD_WIDTH; x++) {
    let h = 0;
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      if (board[y][x] !== null) {
        h = BOARD_HEIGHT - y;
        break;
      }
    }
    heights.push(h);
  }
  return heights;
}

export function countHoles(board: BoardGrid): number {
  let holes = 0;
  for (let x = 0; x < BOARD_WIDTH; x++) {
    let foundBlock = false;
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      if (board[y][x] !== null) {
        foundBlock = true;
      } else if (foundBlock) {
        holes++;
      }
    }
  }
  return holes;
}

// Hatetris: worst piece selection algorithm
// Returns the piece type whose best-case placement is worst for the player
// Tie-breaking order: S > Z > O > I > L > J > T

const HATETRIS_PIECE_ORDER: TetrominoType[] = ['S', 'Z', 'O', 'I', 'L', 'J', 'T'];

function getFirstOccupiedRow(board: BoardGrid): number {
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    if (board[y].some((cell) => cell !== null)) {
      return y;
    }
  }
  return BOARD_HEIGHT; // empty board
}

export function findWorstPiece(
  board: BoardGrid,
  wellHistory: Set<string>,
): TetrominoType {
  type Evaluation = {
    pieceId: TetrominoType;
    leadsIntoCycle: boolean;
    bestPeak: number;
    pieceRanking: number;
  };

  const evaluations: Evaluation[] = HATETRIS_PIECE_ORDER.map((pieceId, pieceRanking) => {
    const baseShape = TETROMINOS[pieceId].shape;
    let bestPeak = -Infinity;
    let leadsIntoCycle = false;

    // Try all 4 rotation states
    let currentShape = baseShape;
    for (let rot = 0; rot < 4; rot++) {
      if (rot > 0) currentShape = rotate(currentShape);

      const shapeWidth = currentShape[0].length;
      const shapeHeight = currentShape.length;

      // Find leftmost and rightmost filled columns
      let minCol = shapeWidth;
      let maxCol = 0;
      for (let y = 0; y < shapeHeight; y++) {
        for (let x = 0; x < shapeWidth; x++) {
          if (currentShape[y][x]) {
            minCol = Math.min(minCol, x);
            maxCol = Math.max(maxCol, x);
          }
        }
      }

      const pieceWidth = maxCol - minCol + 1;

      // Try all valid x positions
      for (let x = -minCol; x < BOARD_WIDTH - pieceWidth + minCol + 1; x++) {
        // Skip if initial position collides
        if (checkCollision(board, currentShape, { x, y: 0 })) continue;

        // Drop to bottom
        let dropY = 0;
        while (!checkCollision(board, currentShape, { x, y: dropY + 1 })) {
          dropY++;
        }

        // Create result board
        const resultBoard = board.map((row) => [...row]);
        for (let sy = 0; sy < shapeHeight; sy++) {
          for (let sx = 0; sx < shapeWidth; sx++) {
            if (currentShape[sy][sx]) {
              const boardY = dropY + sy;
              const boardX = x + sx;
              if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
                resultBoard[boardY][boardX] = pieceId;
              }
            }
          }
        }

        // Check for cycle
        const serialized = JSON.stringify(resultBoard);
        if (wellHistory.has(serialized)) {
          leadsIntoCycle = true;
        }

        // Rating: first occupied row from top (higher = lower stack = better for player)
        const peak = getFirstOccupiedRow(resultBoard);
        if (peak > bestPeak) {
          bestPeak = peak;
        }
      }
    }

    return {
      pieceId,
      leadsIntoCycle,
      bestPeak,
      pieceRanking,
    };
  });

  // Sort: prefer cycle-leading pieces, then highest peak (worst for player), then tie-break
  evaluations.sort((a, b) =>
    // Prefer pieces that lead into a cycle (avoid them)
    (a.leadsIntoCycle ? 1 : 0) - (b.leadsIntoCycle ? 1 : 0) ||
    // Lower bestPeak = worse for player = preferred by AI
    a.bestPeak - b.bestPeak ||
    // Tie breaker by piece ranking
    a.pieceRanking - b.pieceRanking
  );

  return evaluations[0].pieceId;
}
