import React, { useRef } from 'react';

interface GestureHandlers {
  onLeft: () => void;
  onRight: () => void;
  onTap: () => void;
}

const SWIPE_THRESHOLD_PX = 24;
const SWIPE_COOLDOWN_MS = 120;

export function useTouchGesture({ onLeft, onRight, onTap }: GestureHandlers) {
  const startRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastActionRef = useRef(0);
  const longPressRef = useRef<number | null>(null);
  const movedRef = useRef(false);

  const onTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    startRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    movedRef.current = false;
    longPressRef.current = window.setTimeout(() => {
      // Long press acts as a tap (e.g. hold)
      if (!movedRef.current) {
        onTap();
      }
    }, 450);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!startRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startRef.current.x;
    const dy = touch.clientY - startRef.current.y;
    const now = Date.now();

    if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      if (longPressRef.current) {
        window.clearTimeout(longPressRef.current);
        longPressRef.current = null;
      }
      if (now - lastActionRef.current > SWIPE_COOLDOWN_MS) {
        if (dx > 0) {
          onRight();
        } else {
          onLeft();
        }
        lastActionRef.current = now;
        startRef.current = { x: touch.clientX, y: touch.clientY, time: now };
      }
    }
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedRef.current = true;
    }
  };

  const onTouchEnd = () => {
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    startRef.current = null;
  };

  return {
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
  };
}
