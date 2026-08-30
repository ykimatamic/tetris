import { useState, useCallback, useEffect, useRef } from 'react';
import { BoardGrid, CellValue, GameState, Tetromino } from '../types';
import { BOARD_WIDTH, BOARD_HEIGHT, createRandomTetromino, createTetrominoOfType, rotate, TETROMINOS, getWallKicks, resetBag } from '../tetrominos';
import { checkCollision, clearLines, findWorstPiece } from '../utils/boardUtils';
import { useAutoPlay } from './useAutoPlay';
import { useTechnicalAutoPlay } from './useTechnicalAutoPlay';
import { useKeyboard } from './useKeyboard';

function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from<CellValue>({ length: BOARD_WIDTH }).fill(null)
  );
}

function lockPiece(board: BoardGrid, piece: Tetromino): BoardGrid {
  const newBoard = board.map((row) => [...row]);
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const boardY = piece.position.y + y;
        const boardX = piece.position.x + x;
        if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
          newBoard[boardY][boardX] = piece.type;
        }
      }
    }
  }
  return newBoard;
}

const POINTS = [0, 100, 300, 500, 800];
const TSPIN_POINTS = [400, 800, 1200, 1600];
const TSPIN_MINI_POINTS = [100, 200, 400, 0];
const PC_POINTS = [0, 800, 1200, 1800, 2000];

interface LockResult {
  addedScore: number;
  message: string;
  isDifficultClear: boolean;
  perfectClearCombo: number;
}

function calculateLockResult(
  board: BoardGrid,
  piece: Tetromino,
  linesCleared: number,
  level: number,
  dropDistance: number,
  wasRotation: boolean,
  wasWallKick: boolean,
  prevBackToBack: boolean,
  clearedBoard: BoardGrid,
  prevPerfectClearCombo: number,
): LockResult {
  const isTSpinLock = wasRotation && (isTSpin(board, piece) || isTSpinMini(board, piece));
  const corners3 = isTSpinLock && isTSpin(board, piece);
  const isMini = isTSpinLock && (!corners3 || (wasWallKick && linesCleared === 0));

  let actionScore: number;
  let message = '';
  let isDifficultClear = false;

  if (isTSpinLock) {
    const scoreTable = isMini ? TSPIN_MINI_POINTS : TSPIN_POINTS;
    actionScore = (scoreTable[linesCleared] ?? 0) * level;
    if (isMini) {
      if (linesCleared === 0) message = 'T-SPIN MINI';
      else if (linesCleared === 1) message = 'T-SPIN MINI SINGLE';
      else if (linesCleared === 2) message = 'T-SPIN MINI DOUBLE';
      if (linesCleared > 0) isDifficultClear = true;
    } else {
      if (linesCleared === 0) message = 'T-SPIN';
      else if (linesCleared === 1) message = 'T-SPIN SINGLE';
      else if (linesCleared === 2) message = 'T-SPIN DOUBLE';
      else if (linesCleared === 3) message = 'T-SPIN TRIPLE';
      if (linesCleared > 0) isDifficultClear = true;
    }
  } else {
    actionScore = POINTS[linesCleared] * level;
    if (linesCleared === 4) {
      message = 'TETRIS';
      isDifficultClear = true;
    }
  }

  const backToBack = prevBackToBack && isDifficultClear;
  if (backToBack) {
    actionScore = Math.ceil(actionScore * 1.5);
    message = `BACK TO BACK ${message}`;
  }

  const isPerfectClear = clearedBoard.every(row => row.every(cell => cell === null));
  const perfectClearCombo = isPerfectClear ? prevPerfectClearCombo + 1 : 0;
  if (isPerfectClear && perfectClearCombo > 0) {
    actionScore += PC_POINTS[linesCleared] * level * perfectClearCombo;
    message = message ? `${message} PERFECT CLEAR` : 'PERFECT CLEAR';
  }

  const addedScore = dropDistance * 2 + actionScore;

  return { addedScore, message, isDifficultClear, perfectClearCombo };
}

function isTSpin(board: BoardGrid, piece: Tetromino): boolean {
  if (piece.type !== 'T') return false;
  const cx = piece.position.x + 1;
  const cy = piece.position.y + 1;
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

function isTSpinMini(board: BoardGrid, piece: Tetromino): boolean {
  if (piece.type !== 'T') return false;
  const cx = piece.position.x + 1;
  const cy = piece.position.y + 1;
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

const HIGH_SCORE_KEY = 'tetris_high_score';

function loadHighScore(): number {
  try {
    const saved = localStorage.getItem(HIGH_SCORE_KEY);
    return saved ? Number(saved) : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // ignore
  }
}

function removeHighScore(): void {
  try {
    localStorage.removeItem(HIGH_SCORE_KEY);
  } catch {
    // ignore
  }
}

const SPAWN_POS = { x: Math.floor(BOARD_WIDTH / 2) - 1, y: 0 };

function generateNextPiece(board: BoardGrid, hatetrisMode: boolean, wellHistory: Set<string>) {
  if (hatetrisMode) {
    const worstType = findWorstPiece(board, wellHistory);
    return createTetrominoOfType(worstType, SPAWN_POS);
  }
  return createRandomTetromino(SPAWN_POS);
}

export function useGame() {
  const [gameState, setGameState] = useState<GameState>({
    board: createEmptyBoard(),
    currentPiece: null,
    nextPiece: null,
    holdPiece: null,
    holdUsed: false,
    score: 0,
    level: 1,
    lines: 0,
    combo: 0,
    backToBack: false,
    perfectClearCombo: 0,
    phase: 'start',
    highScore: loadHighScore(),
    hintEnabled: false,
    autoMode: false,
    technicalAutoMode: false,
    lastMessage: '',
    hatetrisMode: false,
  });

  const lastDropTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const LOCK_DELAY = 500;
  const MAX_LOCK_RESETS = 15;
  const lockDelayTimerRef = useRef<number>(0);
  const lockResetsRef = useRef<number>(0);
  const isGroundedRef = useRef<boolean>(false);

  const lastMoveWasRotationRef = useRef<boolean>(false);
  const lastMoveWasWallKickRef = useRef<boolean>(false);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wellHistoryRef = useRef<Set<string>>(new Set());

  const startGame = useCallback((hatetrisMode = false) => {
    resetBag();
    isGroundedRef.current = false;
    lockResetsRef.current = 0;
    lastMoveWasRotationRef.current = false;
    lastMoveWasWallKickRef.current = false;
    if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
    wellHistoryRef.current = new Set();

    const spawnPos = { x: Math.floor(BOARD_WIDTH / 2) - 1, y: 0 };
    let initialPiece: ReturnType<typeof createRandomTetromino>;
    let nextPiece: ReturnType<typeof createRandomTetromino>;

    if (hatetrisMode) {
      // First piece is S (worst piece on empty board)
      initialPiece = createTetrominoOfType('S', spawnPos);
      // Next piece is determined by worst piece algorithm
      const worstType = findWorstPiece(createEmptyBoard(), wellHistoryRef.current);
      nextPiece = createTetrominoOfType(worstType, spawnPos);
      wellHistoryRef.current.add(JSON.stringify(createEmptyBoard()));
    } else {
      initialPiece = createRandomTetromino(spawnPos);
      nextPiece = createRandomTetromino(spawnPos);
    }

    lastDropTimeRef.current = 0;
    setGameState((prev) => ({
      ...prev,
      board: createEmptyBoard(),
      currentPiece: initialPiece,
      nextPiece: hatetrisMode ? null : nextPiece,
      holdPiece: null,
      holdUsed: false,
      hintEnabled: false,
      autoMode: false,
      technicalAutoMode: false,
      score: 0,
      level: 1,
      lines: 0,
      combo: 0,
      backToBack: false,
      perfectClearCombo: 0,
      lastMessage: '',
      phase: 'playing',
      hatetrisMode,
    }));
  }, []);

  const endGame = useCallback(() => {
    setGameState((prev) => {
      const newHighScore = Math.max(prev.score, prev.highScore);
      if (newHighScore > prev.highScore) {
        saveHighScore(newHighScore);
      }
      return {
        ...prev,
        phase: 'gameover',
        highScore: newHighScore,
      };
    });
  }, []);

  // ── STRICTMODE RULE ──────────────────────────────────────────────────
  // React StrictMode calls setGameState updaters TWICE (dev only).
  // Any side-effect inside the updater that is NOT idempotent will fire
  // twice, corrupting mutable state. Specifically:
  //   • createRandomTetromino() pops from the module-level bag —
  //     calling it inside the updater pops TWICE per logical lock.
  //   • "first grounded" detection (isGroundedRef true + return prev)
  //     is NOT idempotent — the 2nd invocation sees the ref mutation
  //     from the 1st and takes the wrong branch.
  //
  // Therefore: compute all non-idempotent values (next-piece, grounded
  // state) OUTSIDE the updater, then pass them in via closure.
  // Inside the updater, only idempotent ref writes (e.g. = false) are
  // allowed. This applies to moveDown, hardDrop, rotatePiece, and hold.
  // ─────────────────────────────────────────────────────────────────────
  const moveDown = useCallback((isSoftDrop = false) => {
    const state = gameStateRef.current;
    if (state.phase !== 'playing' || !state.currentPiece) return;
    // In standard mode, require nextPiece; in Hatetris mode, it's generated at lock time
    if (!state.hatetrisMode && !state.nextPiece) return;

    const newY = state.currentPiece.position.y + 1;
    const canMoveDown = !checkCollision(state.board, state.currentPiece.shape, { ...state.currentPiece.position, y: newY });

    if (canMoveDown) {
      isGroundedRef.current = false;
    } else if (!isGroundedRef.current) {
      isGroundedRef.current = true;
      lockDelayTimerRef.current = performance.now();
      lockResetsRef.current = 0;
      return;
    }

    const shouldLock = !canMoveDown && isGroundedRef.current;

    // Pre-compute next piece: in Hatetris mode, it's determined after lock
    const preComputedNextPiece = shouldLock
      ? generateNextPiece(state.board, state.hatetrisMode, wellHistoryRef.current)
      : null;

    setGameState((prev) => {
      if (prev.phase !== 'playing' || !prev.currentPiece) return prev;

      if (!shouldLock) {
        return {
          ...prev,
          score: prev.score + (isSoftDrop ? 1 : 0),
          currentPiece: { ...prev.currentPiece, position: { ...prev.currentPiece.position, y: prev.currentPiece.position.y + 1 } },
        };
      }

      // Lock the piece
      isGroundedRef.current = false;
      const lockedBoard = lockPiece(prev.board, prev.currentPiece);
      const { board: clearedBoard, linesCleared } = clearLines(lockedBoard);

      // Hatetris: track well states for loop prevention
      if (prev.hatetrisMode) {
        wellHistoryRef.current.add(JSON.stringify(clearedBoard));
      }

      const newLines = prev.lines + linesCleared;
      const newLevel = Math.floor(newLines / 10) + 1;
      const { addedScore: baseScore, message, isDifficultClear, perfectClearCombo } = calculateLockResult(
        prev.board, prev.currentPiece, linesCleared, prev.level, 0,
        lastMoveWasRotationRef.current, lastMoveWasWallKickRef.current, prev.backToBack,
        clearedBoard, prev.perfectClearCombo,
      );
      lastMoveWasRotationRef.current = false;
      lastMoveWasWallKickRef.current = false;

      const newCombo = linesCleared > 0 ? prev.combo + 1 : 0;
      const comboBonus = newCombo > 0 ? 50 * newCombo * prev.level : 0;
      const addedScore = baseScore + comboBonus;
      const comboMsg = newCombo > 1 ? ` COMBO x${newCombo}` : '';
      const fullMessage = message + comboMsg;

      if (fullMessage) {
        if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
        messageTimerRef.current = setTimeout(() => {
          setGameState((p) => ({ ...p, lastMessage: '' }));
        }, 2000);

        // Spawn new piece
        let currentPiece: Tetromino;
        let nextPiece: Tetromino | null;
        if (prev.hatetrisMode) {
          const worstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
          currentPiece = createTetrominoOfType(worstType, SPAWN_POS);
          const nextWorstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
          nextPiece = createTetrominoOfType(nextWorstType, SPAWN_POS);
        } else {
          currentPiece = prev.nextPiece!;
          nextPiece = preComputedNextPiece!;
        }

        if (checkCollision(clearedBoard, currentPiece.shape, currentPiece.position)) {
          const finalScore = prev.score + addedScore;
          const newHighScore = Math.max(finalScore, prev.highScore);
          if (newHighScore > prev.highScore) saveHighScore(newHighScore);
          return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: finalScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, phase: 'gameover', highScore: newHighScore, lastMessage: fullMessage };
        }

        return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: prev.score + addedScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, lastMessage: fullMessage };
      }

      // Spawn new piece
      let currentPiece: Tetromino;
      let nextPiece: Tetromino | null;
      if (prev.hatetrisMode) {
        const worstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
        currentPiece = createTetrominoOfType(worstType, SPAWN_POS);
        const nextWorstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
        nextPiece = createTetrominoOfType(nextWorstType, SPAWN_POS);
      } else {
        currentPiece = prev.nextPiece!;
        nextPiece = preComputedNextPiece!;
      }

      if (checkCollision(clearedBoard, currentPiece.shape, currentPiece.position)) {
        const finalScore = prev.score + addedScore;
        const newHighScore = Math.max(finalScore, prev.highScore);
        if (newHighScore > prev.highScore) {
          saveHighScore(newHighScore);
        }
        return {
          ...prev,
          board: clearedBoard,
          currentPiece,
          nextPiece,
          holdUsed: false,
          score: finalScore,
          lines: newLines,
          level: newLevel,
          combo: newCombo,
          backToBack: isDifficultClear,
          perfectClearCombo,
          phase: 'gameover',
          highScore: newHighScore,
        };
      }

      return {
        ...prev,
        board: clearedBoard,
        currentPiece,
        nextPiece,
        holdUsed: false,
        score: prev.score + addedScore,
        lines: newLines,
        level: newLevel,
        combo: newCombo,
        backToBack: isDifficultClear,
        perfectClearCombo,
      };
    });
  }, []);

  const moveLeft = useCallback(() => {
    setGameState((prev) => {
      const cur = gameStateRef.current.currentPiece;
      if (prev.phase !== 'playing' || !cur) return prev;
      const newX = cur.position.x - 1;
      if (!checkCollision(prev.board, cur.shape, { ...cur.position, x: newX })) {
        lastMoveWasRotationRef.current = false;
        if (isGroundedRef.current && lockResetsRef.current < MAX_LOCK_RESETS) {
          lockDelayTimerRef.current = performance.now();
          lockResetsRef.current++;
        }
        return { ...prev, currentPiece: { ...cur, position: { ...cur.position, x: newX } } };
      }
      return prev;
    });
  }, []);

  const moveRight = useCallback(() => {
    setGameState((prev) => {
      const cur = gameStateRef.current.currentPiece;
      if (prev.phase !== 'playing' || !cur) return prev;
      const newX = cur.position.x + 1;
      if (!checkCollision(prev.board, cur.shape, { ...cur.position, x: newX })) {
        lastMoveWasRotationRef.current = false;
        if (isGroundedRef.current && lockResetsRef.current < MAX_LOCK_RESETS) {
          lockDelayTimerRef.current = performance.now();
          lockResetsRef.current++;
        }
        return { ...prev, currentPiece: { ...cur, position: { ...cur.position, x: newX } } };
      }
      return prev;
    });
  }, []);

  // [STRICTMODE] preComputedNextPiece must be outside updater — see moveDown comment.
  const rotatePiece = useCallback(() => {
    const state = gameStateRef.current;
    const preComputedNextPiece = generateNextPiece(state.board, state.hatetrisMode, wellHistoryRef.current);
    setGameState((prev) => {
      const cur = gameStateRef.current.currentPiece;
      if (prev.phase !== 'playing' || !cur) return prev;
      const rotatedShape = rotate(cur.shape);
      const fromState = cur.rotation;
      const toState = (fromState + 1) % 4;
      const kicks = getWallKicks(cur.type, fromState, toState);

      for (const [dx, dy] of kicks) {
        const kickPos = { x: cur.position.x + dx, y: cur.position.y + dy };
        if (!checkCollision(prev.board, rotatedShape, kickPos)) {
          lastMoveWasRotationRef.current = true;
          lastMoveWasWallKickRef.current = dx !== 0 || dy !== 0;
          if (isGroundedRef.current && lockResetsRef.current < MAX_LOCK_RESETS) {
            lockDelayTimerRef.current = performance.now();
            lockResetsRef.current++;
          }

          const rotatedPiece = { ...cur, shape: rotatedShape, position: kickPos, rotation: toState };

          if (isGroundedRef.current && (isTSpin(prev.board, rotatedPiece) || isTSpinMini(prev.board, rotatedPiece))) {
            const { board: clearedBoard, linesCleared } = clearLines(lockPiece(prev.board, rotatedPiece));

            // Hatetris: track well states for loop prevention
            if (prev.hatetrisMode) {
              wellHistoryRef.current.add(JSON.stringify(clearedBoard));
            }

            const newLines = prev.lines + linesCleared;
            const newLevel = Math.floor(newLines / 10) + 1;
            const { addedScore: baseAdded, message, isDifficultClear, perfectClearCombo } = calculateLockResult(
              prev.board, rotatedPiece, linesCleared, prev.level, 0,
              true, lastMoveWasWallKickRef.current, prev.backToBack,
              clearedBoard, prev.perfectClearCombo,
            );

            const newCombo = linesCleared > 0 ? prev.combo + 1 : 0;
            const comboBonus = newCombo > 0 ? 50 * newCombo * prev.level : 0;
            const added = baseAdded + comboBonus;
            const comboMsg = newCombo > 1 ? ` COMBO x${newCombo}` : '';
            const fullMessage = message + comboMsg;

            if (fullMessage) {
              if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
              messageTimerRef.current = setTimeout(() => {
                setGameState((p) => ({ ...p, lastMessage: '' }));
              }, 2000);

              isGroundedRef.current = false;
              let currentPiece: Tetromino;
              let nextPiece: Tetromino | null;
              if (prev.hatetrisMode) {
                const worstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
                currentPiece = createTetrominoOfType(worstType, SPAWN_POS);
                const nextWorstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
                nextPiece = createTetrominoOfType(nextWorstType, SPAWN_POS);
              } else {
                currentPiece = prev.nextPiece!;
                nextPiece = preComputedNextPiece;
              }

              if (checkCollision(clearedBoard, currentPiece.shape, currentPiece.position)) {
                const finalScore = prev.score + added;
                const newHighScore = Math.max(finalScore, prev.highScore);
                if (newHighScore > prev.highScore) saveHighScore(newHighScore);
                return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: finalScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, phase: 'gameover', highScore: newHighScore, lastMessage: fullMessage };
              }

              return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: prev.score + added, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, lastMessage: fullMessage };
            }
          }

          isGroundedRef.current = false;
          return { ...prev, currentPiece: rotatedPiece };
        }
      }
      return prev;
    });
  }, []);

  // [STRICTMODE] preComputedNextPiece must be outside updater — see moveDown comment.
  const hardDrop = useCallback(() => {
    const state = gameStateRef.current;
    // In standard mode, pre-compute outside updater; in Hatetris, compute inside after lock
    const preComputedNextPiece = state.hatetrisMode
      ? null
      : generateNextPiece(state.board, false, wellHistoryRef.current);
    setGameState((prev) => {
      const cur = gameStateRef.current.currentPiece;
      if (prev.phase !== 'playing' || !cur) return prev;

      isGroundedRef.current = false;
      lockResetsRef.current = 0;

      let dropDistance = 0;
      while (!checkCollision(prev.board, cur.shape, { ...cur.position, y: cur.position.y + dropDistance + 1 })) {
        dropDistance++;
      }

      const droppedPiece = {
        ...cur,
        position: { ...cur.position, y: cur.position.y + dropDistance },
      };

      const lockedBoard = lockPiece(prev.board, droppedPiece);
      const { board: clearedBoard, linesCleared } = clearLines(lockedBoard);

      // Hatetris: track well states for loop prevention
      if (prev.hatetrisMode) {
        wellHistoryRef.current.add(JSON.stringify(clearedBoard));
      }

      const newLines = prev.lines + linesCleared;
      const newLevel = Math.floor(newLines / 10) + 1;
      const { addedScore: baseScore, message, isDifficultClear, perfectClearCombo } = calculateLockResult(
        prev.board, droppedPiece, linesCleared, prev.level, dropDistance,
        lastMoveWasRotationRef.current, lastMoveWasWallKickRef.current, prev.backToBack,
        clearedBoard, prev.perfectClearCombo,
      );
      lastMoveWasRotationRef.current = false;
      lastMoveWasWallKickRef.current = false;

      const newCombo = linesCleared > 0 ? prev.combo + 1 : 0;
      const comboBonus = newCombo > 0 ? 50 * newCombo * prev.level : 0;
      const addedScore = baseScore + comboBonus;
      const comboMsg = newCombo > 1 ? ` COMBO x${newCombo}` : '';
      const fullMessage = message + comboMsg;

      if (fullMessage) {
        if (messageTimerRef.current) clearTimeout(messageTimerRef.current);
        messageTimerRef.current = setTimeout(() => {
          setGameState((p) => ({ ...p, lastMessage: '' }));
        }, 2000);

        // Spawn new piece
        let currentPiece: Tetromino;
        let nextPiece: Tetromino | null;
        if (prev.hatetrisMode) {
          const worstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
          currentPiece = createTetrominoOfType(worstType, SPAWN_POS);
          const nextWorstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
          nextPiece = createTetrominoOfType(nextWorstType, SPAWN_POS);
        } else {
          currentPiece = prev.nextPiece!;
          nextPiece = preComputedNextPiece;
        }

        if (checkCollision(clearedBoard, currentPiece.shape, currentPiece.position)) {
          const finalScore = prev.score + addedScore;
          const newHighScore = Math.max(finalScore, prev.highScore);
          if (newHighScore > prev.highScore) saveHighScore(newHighScore);
          return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: finalScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, phase: 'gameover', highScore: newHighScore, lastMessage: fullMessage };
        }

        return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: prev.score + addedScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, lastMessage: fullMessage };
      }

      // Spawn new piece
      let currentPiece: Tetromino;
      let nextPiece: Tetromino | null;
      if (prev.hatetrisMode) {
        const worstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
        currentPiece = createTetrominoOfType(worstType, SPAWN_POS);
        const nextWorstType = findWorstPiece(clearedBoard, wellHistoryRef.current);
        nextPiece = createTetrominoOfType(nextWorstType, SPAWN_POS);
      } else {
        currentPiece = prev.nextPiece!;
        nextPiece = preComputedNextPiece;
      }

      if (checkCollision(clearedBoard, currentPiece.shape, currentPiece.position)) {
        const finalScore = prev.score + addedScore;
        const newHighScore = Math.max(finalScore, prev.highScore);
        if (newHighScore > prev.highScore) {
          saveHighScore(newHighScore);
        }
        return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: finalScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo, phase: 'gameover', highScore: newHighScore };
      }

      return { ...prev, board: clearedBoard, currentPiece, nextPiece, holdUsed: false, score: prev.score + addedScore, lines: newLines, level: newLevel, combo: newCombo, backToBack: isDifficultClear, perfectClearCombo };
    });
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev.phase !== 'playing' && prev.phase !== 'paused') return prev;
      return { ...prev, phase: prev.phase === 'playing' ? 'paused' : 'playing' };
    });
  }, []);

  const hold = useCallback(() => {
    const spawnPos = { x: Math.floor(BOARD_WIDTH / 2) - 1, y: 0 };
    const preComputedCurrent = createRandomTetromino(spawnPos);
    const preComputedNextPiece = createRandomTetromino(spawnPos);
    setGameState((prev) => {
      if (prev.phase !== 'playing' || !prev.currentPiece || prev.holdUsed) return prev;
      // Hold is disabled in Hatetris mode
      if (prev.hatetrisMode) return prev;
      isGroundedRef.current = false;
      lockResetsRef.current = 0;
      lastMoveWasRotationRef.current = false;
      lastMoveWasWallKickRef.current = false;

      const currentType = prev.currentPiece.type;

      if (prev.holdPiece) {
        // Swap: held piece becomes current, current type goes to hold
        const held = prev.holdPiece;
        const newCurrent: Tetromino = {
          type: held,
          shape: TETROMINOS[held].shape.map((r) => [...r]),
          position: { ...spawnPos },
          color: TETROMINOS[held].color,
          rotation: 0,
        };

        if (checkCollision(prev.board, newCurrent.shape, newCurrent.position)) {
          return prev;
        }

        return {
          ...prev,
          currentPiece: newCurrent,
          holdPiece: currentType,
          holdUsed: true,
        };
      } else {
        // No held piece: put current in hold, get next piece
        const newCurrent = prev.nextPiece || preComputedCurrent;
        const nextPiece = preComputedNextPiece;

        if (checkCollision(prev.board, newCurrent.shape, newCurrent.position)) {
          return { ...prev, currentPiece: newCurrent, nextPiece, holdPiece: currentType, holdUsed: true, phase: 'gameover' };
        }

        return {
          ...prev,
          currentPiece: newCurrent,
          nextPiece,
          holdPiece: currentType,
          holdUsed: true,
        };
      }
    });
  }, []);

  const toggleHint = useCallback(() => {
    setGameState((prev) => {
      if (prev.phase !== 'playing' && prev.phase !== 'paused') return prev;
      return { ...prev, hintEnabled: !prev.hintEnabled };
    });
  }, []);

  const toggleAuto = useCallback(() => {
    setGameState((prev) => {
      if (prev.phase !== 'playing' && prev.phase !== 'paused') return prev;
      return { ...prev, autoMode: !prev.autoMode, technicalAutoMode: false };
    });
  }, []);

  const toggleTechnicalAuto = useCallback(() => {
    setGameState((prev) => {
      if (prev.phase !== 'playing' && prev.phase !== 'paused') return prev;
      return { ...prev, technicalAutoMode: !prev.technicalAutoMode, autoMode: false };
    });
  }, []);

  const getGhostY = useCallback(() => {
    const { currentPiece, board } = gameStateRef.current;
    if (!currentPiece) return 0;

    let ghostY = currentPiece.position.y;
    while (!checkCollision(board, currentPiece.shape, { ...currentPiece.position, y: ghostY + 1 })) {
      ghostY++;
    }
    return ghostY;
  }, []);

  // Game loop
  useEffect(() => {
    const gameLoop = (timestamp: number) => {
      const state = gameStateRef.current;
      if (state.phase === 'playing' && state.currentPiece) {
        if (isGroundedRef.current) {
          if (timestamp - lockDelayTimerRef.current >= LOCK_DELAY) {
            moveDown();
            isGroundedRef.current = false;
          }
        } else {
          const dropInterval = Math.max(100, 1000 - (state.level - 1) * 80);
          if (timestamp - lastDropTimeRef.current > dropInterval) {
            moveDown();
            lastDropTimeRef.current = timestamp;
          }
        }
      }
      animFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [moveDown]);

  useAutoPlay(gameStateRef, hold, rotatePiece, moveLeft, moveRight, hardDrop);
  useTechnicalAutoPlay(gameStateRef, hold, rotatePiece, moveLeft, moveRight, hardDrop);
  useKeyboard(gameStateRef, startGame, moveLeft, moveRight, moveDown, rotatePiece, hardDrop, togglePause, hold, toggleHint, toggleAuto, toggleTechnicalAuto);

  const resetHighScore = useCallback(() => {
    removeHighScore();
    setGameState((prev) => ({ ...prev, highScore: 0 }));
  }, []);

  return { gameState, startGame, moveLeft, moveRight, moveDown, rotatePiece, hardDrop, togglePause, hold, toggleHint, toggleAuto, toggleTechnicalAuto, getGhostY, resetHighScore };
}
