import { useEffect, useRef } from 'react';
import { GameState } from '../types';
import { findBestMove } from './useHint';

export function useAutoPlay(
  gameStateRef: React.MutableRefObject<GameState>,
  hold: () => void,
  rotatePiece: () => void,
  moveLeft: () => void,
  moveRight: () => void,
  hardDrop: () => void,
) {
  const autoStepRef = useRef<number>(0);
  const autoPlanRef = useRef<{ rotations: number; targetX: number; shouldHold: boolean } | null>(null);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoHoldDoneRef = useRef<boolean>(false);

  useEffect(() => {
    const state = gameStateRef.current;
    if (!state.autoMode || state.phase !== 'playing' || !state.currentPiece) {
      autoPlanRef.current = null;
      autoStepRef.current = 0;
      autoHoldDoneRef.current = false;
      return;
    }

    if (!autoPlanRef.current) {
      const nextType = state.nextPiece?.type;
      if (!nextType) return;
      const move = findBestMove(
        state.board,
        state.currentPiece.type,
        state.holdPiece,
        nextType,
        state.holdUsed,
      );
      if (!move) return;
      autoPlanRef.current = move;
      autoStepRef.current = 0;
      autoHoldDoneRef.current = false;
    }

    const plan = autoPlanRef.current;

    const executeStep = () => {
      const s = gameStateRef.current;
      if (!s.autoMode || s.phase !== 'playing' || !s.currentPiece || !plan) return;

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
  }, [gameStateRef.current.phase, gameStateRef.current.currentPiece, gameStateRef.current.autoMode, gameStateRef.current.holdPiece, gameStateRef.current.nextPiece, hold, rotatePiece, moveLeft, moveRight, hardDrop]);
}
