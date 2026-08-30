import { useEffect, useRef } from 'react';
import { GameState, BoardGrid, TetrominoType, Position } from '../types';
import { BOARD_WIDTH, BOARD_HEIGHT, TETROMINOS, rotate } from '../tetrominos';
import { checkCollision, dropToBottom, lockOnBoard, clearLines, getColumnHeights, countHoles } from '../utils/boardUtils';
import { findBestMove } from './useHint';

interface BestMove {
  rotations: number;
  targetX: number;
  shouldHold: boolean;
}

function wouldBeTSpin(board: BoardGrid, type: TetrominoType, posX: number, posY: number, shape: number[][]): boolean {
  if (type !== 'T') return false;

  const cx = posX + 1;
  const cy = posY + 1;

  let corners = 0;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (nx < 0 || nx >= BOARD_WIDTH || ny < 0 || ny >= BOARD_HEIGHT) {
      corners++;
    } else if (board[ny][nx] !== null) {
      corners++;
    }
  }
  return corners >= 3;
}

function wouldBeTSpinMini(board: BoardGrid, type: TetrominoType, posX: number, posY: number, shape: number[][]): boolean {
  if (type !== 'T') return false;

  const cx = posX + 1;
  const cy = posY + 1;

  let corners = 0;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (nx < 0 || nx >= BOARD_WIDTH || ny < 0 || ny >= BOARD_HEIGHT) {
      corners++;
    } else if (board[ny][nx] !== null) {
      corners++;
    }
  }
  return corners === 2;
}

function scoreBoardTechnical(
  board: BoardGrid,
  linesCleared: number,
  pieceType: TetrominoType,
  posX: number,
  posY: number,
  shape: number[][],
  backToBack: boolean,
  combo: number,
  nextType: TetrominoType | null,
): number {
  let score = 0;

  const isTSpin = wouldBeTSpin(board, pieceType, posX, posY, shape);
  const isTSpinMini = !isTSpin && wouldBeTSpinMini(board, pieceType, posX, posY, shape);

  if (isTSpin) {
    if (linesCleared === 0) score += 400;
    else if (linesCleared === 1) score += 800;
    else if (linesCleared === 2) score += 1200;
    else if (linesCleared === 3) score += 1600;
  } else if (isTSpinMini) {
    if (linesCleared === 0) score += 100;
    else if (linesCleared === 1) score += 200;
    else if (linesCleared === 2) score += 400;
  } else {
    score += linesCleared * 1000;
    if (linesCleared === 4) score += 5000;
  }

  if (backToBack && linesCleared > 0) {
    score = Math.ceil(score * 1.5);
  }

  if (linesCleared > 0) {
    score += combo * 50 * 3;
  }

  if (linesCleared > 0) {
    score += 2000;
  }

  const isTetris = !isTSpin && !isTSpinMini && linesCleared === 4;
  if (isTetris) {
    score += 10000;
  }

  if (isTSpin && linesCleared >= 2) {
    score += 15000;
  } else if (isTSpin && linesCleared === 1) {
    score += 8000;
  }

  const holes = countHoles(board);
  score -= holes * 200;

  const heights = getColumnHeights(board);
  const aggregateHeight = heights.reduce((sum, h) => sum + h, 0);
  score -= aggregateHeight * 2;

  let bumpiness = 0;
  for (let x = 0; x < BOARD_WIDTH - 1; x++) {
    bumpiness += Math.abs(heights[x] - heights[x + 1]);
  }
  score -= bumpiness * 3;

  if (isTSpin && linesCleared === 0) {
    if (nextType === 'T') {
      score += 3000;
    }
    score += 500;
  }

  if (pieceType === 'I' && linesCleared === 0) {
    const maxHeight = Math.max(...heights);
    const minHeight = Math.min(...heights.filter(h => h > 0));
    if (maxHeight - minHeight >= 8) {
      score += 2000;
    }
  }

  if (pieceType === 'T' && linesCleared === 0 && !isTSpin) {
    const heights2 = getColumnHeights(board);
    const sorted = [...heights2].sort((a, b) => b - a);
    const gap = sorted[0] - sorted[1];
    if (gap >= 2 && gap <= 4) {
      score += 1500;
    }
  }

  return score;
}

function findBestCandidatesTechnical(
  board: BoardGrid,
  type: TetrominoType,
  nextType: TetrominoType | null,
  backToBack: boolean,
  combo: number,
  limit: number,
): { rotations: number; targetX: number; score: number }[] {
  const candidates: { rotations: number; targetX: number; score: number }[] = [];
  const baseShape = TETROMINOS[type].shape.map((r) => [...r]);

  let shape = baseShape;
  for (let rot = 0; rot < 4; rot++) {
    for (let x = -2; x < BOARD_WIDTH; x++) {
      if (checkCollision(board, shape, { x, y: 0 })) continue;

      const dropY = dropToBottom(board, shape, x);
      const locked = lockOnBoard(board, shape, type, x, dropY);
      const { board: cleared, linesCleared } = clearLines(locked);

      const firstScore = scoreBoardTechnical(
        locked, linesCleared, type, x, dropY, shape, backToBack, combo, nextType,
      );

      let secondBest = -Infinity;
      if (nextType) {
        const nextShape = TETROMINOS[nextType].shape.map((r) => [...r]);
        let ns = nextShape;
        for (let nr = 0; nr < 4; nr++) {
          for (let nx = -2; nx < BOARD_WIDTH; nx++) {
            if (checkCollision(cleared, ns, { x: nx, y: 0 })) continue;
            const ndy = dropToBottom(cleared, ns, nx);
            const nlocked = lockOnBoard(cleared, ns, nextType, nx, ndy);
            const { board: ncleared, linesCleared: nlc } = clearLines(nlocked);
            const nsc = scoreBoardTechnical(
              ncleared, nlc, nextType, nx, ndy, ns, backToBack, linesCleared > 0 ? combo + 1 : 0, null,
            );
            if (nsc > secondBest) secondBest = nsc;
          }
          ns = rotate(ns);
        }
      }

      if (secondBest === -Infinity) secondBest = 0;
      const totalScore = firstScore * 0.8 + secondBest * 0.2;

      candidates.push({ rotations: rot, targetX: x, score: totalScore });
    }
    shape = rotate(shape);
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, limit);
}

function findBestTechnicalMove(
  board: BoardGrid,
  currentType: TetrominoType,
  holdPieceType: TetrominoType | null,
  nextType: TetrominoType,
  holdUsed: boolean,
  backToBack: boolean,
  combo: number,
): BestMove | null {
  const currentCandidates = findBestCandidatesTechnical(board, currentType, nextType, backToBack, combo, 3);

  if (!holdUsed) {
    const holdCandidateType = holdPieceType ?? nextType;
    const afterHoldNext = holdPieceType ? nextType : null;
    const holdCandidates = findBestCandidatesTechnical(board, holdCandidateType, afterHoldNext, backToBack, combo, 3);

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

export function useTechnicalAutoPlay(
  gameStateRef: React.MutableRefObject<GameState>,
  hold: () => void,
  rotatePiece: () => void,
  moveLeft: () => void,
  moveRight: () => void,
  hardDrop: () => void,
) {
  const autoStepRef = useRef<number>(0);
  const autoPlanRef = useRef<BestMove | null>(null);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoHoldDoneRef = useRef<boolean>(false);

  useEffect(() => {
    const state = gameStateRef.current;
    if (!state.technicalAutoMode || state.phase !== 'playing' || !state.currentPiece) {
      autoPlanRef.current = null;
      autoStepRef.current = 0;
      autoHoldDoneRef.current = false;
      return;
    }

    if (!autoPlanRef.current) {
      const nextType = state.nextPiece?.type;
      if (!nextType) return;
      const move = findBestTechnicalMove(
        state.board,
        state.currentPiece.type,
        state.holdPiece,
        nextType,
        state.holdUsed,
        state.backToBack,
        state.combo,
      );
      if (!move) return;
      autoPlanRef.current = move;
      autoStepRef.current = 0;
      autoHoldDoneRef.current = false;
    }

    const plan = autoPlanRef.current;

    const executeStep = () => {
      const s = gameStateRef.current;
      if (!s.technicalAutoMode || s.phase !== 'playing' || !s.currentPiece || !plan) return;

      if (plan.shouldHold && !autoHoldDoneRef.current) {
        autoHoldDoneRef.current = true;
        hold();
        autoPlanRef.current = null;
        autoTimerRef.current = setTimeout(executeStep, 60);
        return;
      }

      const cur = s.currentPiece;
      const currentRotations = autoStepRef.current;

      if (currentRotations < plan.rotations) {
        rotatePiece();
        autoStepRef.current++;
        autoTimerRef.current = setTimeout(executeStep, 20);
        return;
      }

      const currentX = cur.position.x;
      if (currentX < plan.targetX) {
        moveRight();
        autoTimerRef.current = setTimeout(executeStep, 15);
        return;
      }
      if (currentX > plan.targetX) {
        moveLeft();
        autoTimerRef.current = setTimeout(executeStep, 15);
        return;
      }

      hardDrop();
      autoPlanRef.current = null;
      autoStepRef.current = 0;
      autoHoldDoneRef.current = false;
      autoTimerRef.current = setTimeout(executeStep, 40);
    };

    autoTimerRef.current = setTimeout(executeStep, 50);

    return () => {
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [gameStateRef.current.phase, gameStateRef.current.currentPiece, gameStateRef.current.technicalAutoMode, gameStateRef.current.holdPiece, gameStateRef.current.nextPiece, gameStateRef.current.backToBack, gameStateRef.current.combo, hold, rotatePiece, moveLeft, moveRight, hardDrop]);
}
