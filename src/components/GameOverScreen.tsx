import React, { useEffect, useState } from 'react';

interface GameOverScreenProps {
  score: number;
  level: number;
  lines: number;
  highScore: number;
  onRestart: (hatetrisMode?: boolean) => void;
  hatetrisMode: boolean;
}

const GameOverScreen: React.FC<GameOverScreenProps> = ({ score, level, lines, highScore, onRestart, hatetrisMode: initialHatetrisMode }) => {
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState(false);
  const [selectedHatetris, setSelectedHatetris] = useState(initialHatetrisMode);
  const isNewRecord = score >= highScore && score > 0;

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setFlash((f) => !f), 600);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onRestart(selectedHatetris);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onRestart, selectedHatetris]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.85)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.5s',
      }}
    >
      {/* GAME OVER title */}
      <div
        style={{
          fontSize: 56,
          fontWeight: 'bold',
          color: '#f44',
          letterSpacing: 8,
          marginBottom: 32,
          textShadow: '0 0 20px rgba(255,68,68,0.5)',
        }}
      >
        GAME OVER
      </div>

      {/* Score card */}
      <div
        style={{
          backgroundColor: '#151515',
          border: '1px solid #333',
          borderRadius: 12,
          padding: '24px 40px',
          minWidth: 260,
          marginBottom: 16,
        }}
      >
        {/* New record badge */}
        {isNewRecord && (
          <div
            style={{
              textAlign: 'center',
              color: '#ff0',
              fontSize: 16,
              fontWeight: 'bold',
              marginBottom: 16,
              letterSpacing: 4,
              textShadow: '0 0 10px rgba(255,255,0,0.5)',
            }}
          >
            ★ NEW RECORD ★
          </div>
        )}

        <div style={{ marginBottom: 20 }}>
          <div style={{ color: '#888', fontSize: 13, marginBottom: 4 }}>FINAL SCORE</div>
          <div style={{ color: '#fff', fontSize: 36, fontWeight: 'bold', textAlign: 'right' }}>{score}</div>
        </div>

        <div style={{ display: 'flex', gap: 32, justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#888', fontSize: 12 }}>LEVEL</div>
            <div style={{ color: '#0af', fontSize: 22, fontWeight: 'bold' }}>{level}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#888', fontSize: 12 }}>LINES</div>
            <div style={{ color: '#0f0', fontSize: 22, fontWeight: 'bold' }}>{lines}</div>
          </div>
        </div>
      </div>

      {/* High score */}
      <div style={{ color: '#888', fontSize: 13, marginBottom: 24 }}>
        HIGH SCORE: <span style={{ color: '#ff0', fontWeight: 'bold' }}>{highScore}</span>
      </div>

      {/* Hatetris mode toggle */}
      <div
        style={{
          marginBottom: 24,
          padding: '8px 20px',
          fontSize: 13,
          color: selectedHatetris ? '#f44' : '#666',
          border: `2px solid ${selectedHatetris ? '#f44' : '#444'}`,
          borderRadius: 8,
          cursor: 'pointer',
          userSelect: 'none',
          textAlign: 'center',
          transition: 'all 0.2s',
        }}
        onClick={() => setSelectedHatetris((m) => !m)}
      >
        <div style={{ fontWeight: 'bold', marginBottom: 2 }}>HATETRIS</div>
        <div style={{ fontSize: 10, color: selectedHatetris ? '#fcc' : '#555' }}>
          {selectedHatetris ? '最悪のピースが届く' : 'OFF'}
        </div>
      </div>

      {/* Restart prompt */}
      <div
        style={{
          fontSize: 18,
          color: flash ? '#fff' : '#555',
          transition: 'color 0.15s',
          marginBottom: 16,
          letterSpacing: 4,
        }}
      >
        PRESS ENTER TO RETRY
      </div>

      {/* Start button for touch devices */}
      <button
        onClick={() => onRestart(selectedHatetris)}
        style={{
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
        RETRY
      </button>
    </div>
  );
};

export default React.memo(GameOverScreen);
