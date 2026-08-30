import { useMemo } from 'react';
import { BoardGrid, TetrominoType } from '../types';
import { BOARD_WIDTH, BOARD_HEIGHT, TETROMINOS, rotate } from '../tetrominos';
import { checkCollision, dropToBottom, lockOnBoard, clearLines, getColumnHeights, countHoles } from '../utils/boardUtils';

export interface HintResult {
  x: number;
  y: number;
  shape: number[][];
  type: TetrominoType;
  shouldHold: boolean;
}

export interface BestMove {
  rotations: number;
  targetX: number;
  shouldHold: boolean;
}

// Original scoring - proven to work well across all game phases
function scoreBoard(board: BoardGrid, linesCleared: number, dropY: number): number {
  let score = 0;

  // Lines cleared
  score += linesCleared * 1000;
  if (linesCleared === 4) score += 5000;

  // Holes
  const holes = countHoles(board);
  score -= holes * 150;

  // Aggregate height
  const heights = getColumnHeights(board);
  const aggregateHeight = heights.reduce((sum, h) => sum + h, 0);
  score -= aggregateHeight * 4;

  // Bumpiness (adjacent column height differences)
  for (let x = 0; x < BOARD_WIDTH - 1; x++) {
    score -= Math.abs(heights[x] - heights[x + 1]) * 5;
  }

  // Prefer lower placements
  score -= dropY * 2;

  return score;
}

// 2-ply: evaluate current move + best response of next piece
// Used as a tiebreaker, not primary scoring
function evaluateWithLookahead(
  board: BoardGrid,
  shape: number[][],
  type: TetrominoType,
  x: number,
  nextType: TetrominoType,
): number {
  if (checkCollision(board, shape, { x, y: 0 })) return -Infinity;

  const dropY = dropToBottom(board, shape, x);
  const locked = lockOnBoard(board, shape, type, x, dropY);
  const { board: cleared, linesCleared } = clearLines(locked);

  const firstScore = scoreBoard(cleared, linesCleared, dropY);

  // 2nd-ply: best score for next piece on resulting board
  let secondBest = -Infinity;
  const baseShape = TETROMINOS[nextType].shape.map((r) => [...r]);
  let s = baseShape;
  for (let rot = 0; rot < 4; rot++) {
    for (let nx = -2; nx < BOARD_WIDTH; nx++) {
      if (checkCollision(cleared, s, { x: nx, y: 0 })) continue;
      const dy = dropToBottom(cleared, s, nx);
      const lk = lockOnBoard(cleared, s, nextType, nx, dy);
      const { board: cl, linesCleared: lc } = clearLines(lk);
      const sc = scoreBoard(cl, lc, dy);
      if (sc > secondBest) secondBest = sc;
    }
    s = rotate(s);
  }

  if (secondBest === -Infinity) secondBest = 0;

  // 1st ply dominates, 2nd ply is a small adjustment
  return firstScore * 0.85 + secondBest * 0.15;
}

interface MoveCandidate {
  rotations: number;
  targetX: number;
  score: number;
}

function findBestCandidates(
  board: BoardGrid,
  type: TetrominoType,
  nextType: TetrominoType | null,
  limit: number,
): MoveCandidate[] {
  const candidates: MoveCandidate[] = [];
  const baseShape = TETROMINOS[type].shape.map((r) => [...r]);

  let shape = baseShape;
  for (let rot = 0; rot < 4; rot++) {
    for (let x = -2; x < BOARD_WIDTH; x++) {
      if (checkCollision(board, shape, { x, y: 0 })) continue;

      let s: number;
      if (nextType) {
        s = evaluateWithLookahead(board, shape, type, x, nextType);
      } else {
        const dropY = dropToBottom(board, shape, x);
        const locked = lockOnBoard(board, shape, type, x, dropY);
        const { board: cleared, linesCleared } = clearLines(locked);
        s = scoreBoard(cleared, linesCleared, dropY);
      }

      candidates.push({ rotations: rot, targetX: x, score: s });
    }
    shape = rotate(shape);
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, limit);
}

export function findBestMove(
  board: BoardGrid,
  currentType: TetrominoType,
  holdPieceType: TetrominoType | null,
  nextType: TetrominoType,
  holdUsed: boolean,
): BestMove | null {
  const currentCandidates = findBestCandidates(board, currentType, nextType, 3);

  if (!holdUsed) {
    const holdCandidateType = holdPieceType ?? nextType;
    const afterHoldNext = holdPieceType ? nextType : null;
    const holdCandidates = findBestCandidates(board, holdCandidateType, afterHoldNext, 3);

    if (holdCandidates.length > 0 && currentCandidates.length > 0) {
      if (holdCandidates[0].score > currentCandidates[0].score) {
        return {
          rotations: holdCandidates[0].rotations,
          targetX: holdCandidates[0].targetX,
          shouldHold: true,
        };
      }
    } else if (holdCandidates.length > 0 && currentCandidates.length === 0) {
      return {
        rotations: holdCandidates[0].rotations,
        targetX: holdCandidates[0].targetX,
        shouldHold: true,
      };
    }
  }

  if (currentCandidates.length > 0) {
    return {
      rotations: currentCandidates[0].rotations,
      targetX: currentCandidates[0].targetX,
      shouldHold: false,
    };
  }

  return null;
}

export function useHint(
  board: BoardGrid,
  currentPiece: { type: TetrominoType; shape: number[][] } | null,
  holdPieceType: TetrominoType | null,
  nextPieceType: TetrominoType | null,
  holdUsed: boolean,
): HintResult | null {
  const hint = useMemo(() => {
    if (!currentPiece || !nextPieceType) return null;

    const currentCandidates = findBestCandidates(board, currentPiece.type, nextPieceType, 3);

    if (!holdUsed) {
      const holdCandidateType = holdPieceType ?? nextPieceType;
      const afterHoldNext = holdPieceType ? nextPieceType : null;
      const holdCandidates = findBestCandidates(board, holdCandidateType, afterHoldNext, 3);

      const bestCurrent = currentCandidates[0]?.score ?? -Infinity;
      const bestHold = holdCandidates[0]?.score ?? -Infinity;

      if (bestHold > bestCurrent && holdCandidates.length > 0) {
        const move = holdCandidates[0];
        let displayShape = TETROMINOS[holdCandidateType].shape.map((r) => [...r]);
        for (let i = 0; i < move.rotations; i++) {
          displayShape = rotate(displayShape);
        }
        const dropY = dropToBottom(board, displayShape, move.targetX);
        return {
          x: move.targetX,
          y: dropY,
          shape: displayShape,
          type: holdCandidateType,
          shouldHold: true,
        };
      }
    }

    if (currentCandidates.length > 0) {
      const move = currentCandidates[0];
      let displayShape = currentPiece.shape.map((r) => [...r]);
      for (let i = 0; i < move.rotations; i++) {
        displayShape = rotate(displayShape);
      }
      const dropY = dropToBottom(board, displayShape, move.targetX);
      return {
        x: move.targetX,
        y: dropY,
        shape: displayShape,
        type: currentPiece.type,
        shouldHold: false,
      };
    }

    return null;
  }, [board, currentPiece, holdPieceType, nextPieceType, holdUsed]);

  return hint;
}
