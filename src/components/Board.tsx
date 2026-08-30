import React, { useMemo } from 'react';
import { GameState, TetrominoType } from '../types';
import { BOARD_WIDTH, BOARD_HEIGHT } from '../tetrominos';
import Cell from './Cell';

interface HintData {
  x: number;
  y: number;
  shape: number[][];
  type: TetrominoType;
}

interface BoardProps {
  gameState: GameState;
  getGhostY: () => number;
  hint: HintData | null;
}

const Board: React.FC<BoardProps> = ({ gameState, getGhostY, hint }) => {
  const { board, currentPiece } = gameState;

  const { displayBoard, ghostMap, hintMap } = useMemo(() => {
    const displayBoard = board.map((row) => [...row]);
    const ghostMap = new Map<string, TetrominoType>();
    const hintMap = new Map<string, TetrominoType>();

    // Draw hint (only if not overlapping with current piece)
    if (hint) {
      for (let y = 0; y < hint.shape.length; y++) {
        for (let x = 0; x < hint.shape[y].length; x++) {
          if (hint.shape[y][x]) {
            const boardY = hint.y + y;
            const boardX = hint.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH && !displayBoard[boardY][boardX]) {
              hintMap.set(`${boardY}-${boardX}`, hint.type);
            }
          }
        }
      }
    }

    if (currentPiece) {
      // Ghost piece
      const ghostY = getGhostY();
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const boardY = ghostY + y;
            const boardX = currentPiece.position.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH && !displayBoard[boardY][boardX]) {
              ghostMap.set(`${boardY}-${boardX}`, currentPiece.type);
            }
          }
        }
      }

      // Current piece
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x]) {
            const boardY = currentPiece.position.y + y;
            const boardX = currentPiece.position.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              displayBoard[boardY][boardX] = currentPiece.type;
              // Clear hint/hintMap at this position since current piece takes priority
              hintMap.delete(`${boardY}-${boardX}`);
              ghostMap.delete(`${boardY}-${boardX}`);
            }
          }
        }
      }
    }

    return { displayBoard, ghostMap, hintMap };
  }, [board, currentPiece, getGhostY, hint]);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${BOARD_WIDTH}, var(--cell-size))`,
        gridTemplateRows: `repeat(${BOARD_HEIGHT}, var(--cell-size))`,
        border: '2px solid #555',
        backgroundColor: '#111',
      }}
    >
      {displayBoard.map((row, y) =>
        row.map((cell, x) => {
          const ghostType = ghostMap.get(`${y}-${x}`);
          const hintType = hintMap.get(`${y}-${x}`);
          return (
            <Cell
              key={`${y}-${x}`}
              type={cell}
              ghostType={ghostType || null}
              hintType={hintType || null}
            />
          );
        })
      )}
    </div>
  );
};

export default React.memo(Board);
