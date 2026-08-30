import { useEffect } from 'react';
import { GameState } from '../types';

export function useKeyboard(
  gameStateRef: React.MutableRefObject<GameState>,
  startGame: (hatetrisMode?: boolean) => void,
  moveLeft: () => void,
  moveRight: () => void,
  moveDown: (isSoftDrop?: boolean) => void,
  rotatePiece: () => void,
  hardDrop: () => void,
  togglePause: () => void,
  hold: () => void,
  toggleHint: () => void,
  toggleAuto: () => void,
  toggleTechnicalAuto: () => void,
) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current;

      if (state.phase === 'gameover') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame(state.hatetrisMode);
        }
        return;
      }

      if (state.phase === 'start') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          moveLeft();
          break;
        case 'ArrowRight':
          e.preventDefault();
          moveRight();
          break;
        case 'ArrowDown':
          e.preventDefault();
          moveDown(true);
          break;
        case 'ArrowUp':
          e.preventDefault();
          rotatePiece();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'Escape':
          e.preventDefault();
          togglePause();
          break;
        case 'c':
        case 'Shift':
          e.preventDefault();
          hold();
          break;
        case 'h':
          if (!e.repeat) {
            e.preventDefault();
            toggleHint();
          }
          break;
        case 'a':
          if (!e.repeat) {
            e.preventDefault();
            toggleAuto();
          }
          break;
        case 't':
          if (!e.repeat) {
            e.preventDefault();
            toggleTechnicalAuto();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStateRef, startGame, moveLeft, moveRight, moveDown, rotatePiece, hardDrop, togglePause, hold, toggleHint, toggleAuto, toggleTechnicalAuto]);
}
