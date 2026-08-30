import React, { useEffect, useState } from 'react';
import { TETROMINOS, TETROMINO_TYPES } from '../tetrominos';

interface StartScreenProps {
  onStart: (hatetrisMode?: boolean) => void;
  highScore: number;
  onResetHighScore: () => void;
}

const LOGO_PATTERNS: { shape: number[][]; type: typeof TETROMINO_TYPES[number] }[] = [
  { shape: [[1, 1, 1, 1]], type: 'I' },
  { shape: [[1, 1], [1, 1]], type: 'O' },
  { shape: [[0, 1, 0], [1, 1, 1]], type: 'T' },
  { shape: [[0, 1, 1], [1, 1, 0]], type: 'S' },
  { shape: [[1, 1, 0], [0, 1, 1]], type: 'Z' },
  { shape: [[1, 0, 0], [1, 1, 1]], type: 'J' },
  { shape: [[0, 0, 1], [1, 1, 1]], type: 'L' },
];

const StartScreen: React.FC<StartScreenProps> = ({ onStart, highScore, onResetHighScore }) => {
  const [flash, setFlash] = useState(false);
  const [logoIndex, setLogoIndex] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [hatetrisMode, setHatetrisMode] = useState(false);

  useEffect(() => {
    const flashTimer = setInterval(() => setFlash((f) => !f), 600);
    const logoTimer = setInterval(() => setLogoIndex((i) => (i + 1) % LOGO_PATTERNS.length), 800);
    return () => {
      clearInterval(flashTimer);
      clearInterval(logoTimer);
    };
  }, []);

  const currentLogo = LOGO_PATTERNS[logoIndex];
  const logoColor = TETROMINOS[currentLogo.type].color;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#0a0a0a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
      }}
    >
      {/* Rotating tetromino logo */}
      <div style={{ marginBottom: 24, height: 52, display: 'flex', alignItems: 'center' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${currentLogo.shape[0].length}, 24px)`, gridTemplateRows: `repeat(2, 24px)`, gap: 2 }}>
          {currentLogo.shape.map((row, y) =>
            row.map((cell, x) => (
              <div
                key={`${y}-${x}`}
                style={{
                  width: 24,
                  height: 24,
                  backgroundColor: cell ? logoColor : 'transparent',
                  border: cell ? '1px solid rgba(255,255,255,0.3)' : 'none',
                  transition: 'background-color 0.3s',
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* Title */}
      <h1
        style={{
          fontSize: 64,
          fontWeight: 'bold',
          letterSpacing: 16,
          marginBottom: 8,
          background: 'linear-gradient(180deg, #f0f000, #f0a000, #f00000, #a000f0, #0000f0, #00f0f0)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        TETRIS
      </h1>

      <div style={{ color: '#666', fontSize: 14, marginBottom: 40, letterSpacing: 4 }}>
        REACT + TYPESCRIPT
      </div>

      {/* High score */}
      {highScore > 0 && (
        <div style={{ marginBottom: 24, textAlign: 'center' }}>
          <div style={{ color: '#888', fontSize: 14 }}>HIGH SCORE</div>
          <div style={{ color: '#ff0', fontSize: 28, fontWeight: 'bold' }}>{highScore}</div>
          <button
            onClick={() => setShowConfirm(true)}
            style={{
              marginTop: 8,
              padding: '4px 12px',
              fontSize: 11,
              color: '#666',
              backgroundColor: 'transparent',
              border: '1px solid #333',
              borderRadius: 4,
              cursor: 'pointer',
            }}
          >
            リセット
          </button>
        </div>
      )}

      {/* Reset confirmation dialog */}
      {showConfirm && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 300,
          }}
        >
          <div style={{ color: '#fff', fontSize: 18, marginBottom: 8 }}>ハイスコアをリセットしますか？</div>
          <div style={{ color: '#888', fontSize: 13, marginBottom: 24 }}>{highScore.toLocaleString()}Point</div>
          <div style={{ display: 'flex', gap: 16 }}>
            <button
              onClick={() => {
                onResetHighScore();
                setShowConfirm(false);
              }}
              style={{
                padding: '10px 32px',
                fontSize: 14,
                fontWeight: 'bold',
                color: '#fff',
                backgroundColor: '#a00',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              リセットする
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              style={{
                padding: '10px 32px',
                fontSize: 14,
                color: '#ccc',
                backgroundColor: '#333',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              キャンセル
            </button>
          </div>
        </div>
      )}

      {/* Start prompt */}
      <div
        style={{
          fontSize: 20,
          color: flash ? '#fff' : '#555',
          transition: 'color 0.15s',
          marginBottom: 48,
          letterSpacing: 4,
        }}
      >
        PRESS ENTER TO START
      </div>

      {/* Controls info */}
      <div
        style={{
          color: '#555',
          fontSize: 13,
          lineHeight: 2,
          textAlign: 'center',
        }}
      >
        <div><span style={{ color: '#888' }}>← →</span> Move</div>
        <div><span style={{ color: '#888' }}>↑</span> Rotate</div>
        <div><span style={{ color: '#888' }}>↓</span> Soft Drop</div>
        <div><span style={{ color: '#888' }}>Space</span> Hard Drop</div>
        <div><span style={{ color: '#888' }}>P / Esc</span> Pause</div>
      </div>

      {/* Hatetris mode toggle */}
      <div
        style={{
          marginBottom: 24,
          padding: '10px 24px',
          fontSize: 14,
          color: hatetrisMode ? '#f44' : '#666',
          border: `2px solid ${hatetrisMode ? '#f44' : '#444'}`,
          borderRadius: 8,
          cursor: 'pointer',
          userSelect: 'none',
          textAlign: 'center',
          transition: 'all 0.2s',
        }}
        onClick={() => setHatetrisMode((m) => !m)}
      >
        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>HATETRIS</div>
        <div style={{ fontSize: 11, color: hatetrisMode ? '#fcc' : '#555' }}>
          {hatetrisMode ? '最悪のピースが届く' : 'OFF'}
        </div>
      </div>

      {/* Start button for touch devices */}
      <button
        onClick={() => onStart(hatetrisMode)}
        style={{
          marginTop: 32,
          padding: '14px 48px',
          fontSize: 18,
          fontWeight: 'bold',
          backgroundColor: '#222',
          color: '#fff',
          border: '2px solid #555',
          borderRadius: 8,
          cursor: 'pointer',
          letterSpacing: 4,
        }}
      >
        START
      </button>
    </div>
  );
};

export default React.memo(StartScreen);
