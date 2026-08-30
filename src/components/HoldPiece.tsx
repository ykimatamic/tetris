import React from 'react';
import { TetrominoType } from '../types';
import { TETROMINOS } from '../tetrominos';

interface HoldPieceProps {
  type: TetrominoType | null;
}

const HoldPiece: React.FC<HoldPieceProps> = ({ type }) => {
  if (!type) {
    return (
    <div>
      <div style={{ color: '#aaa', fontSize: 14, marginBottom: 8 }}>HOLD</div>
      <div
        style={{
          width: 'calc(var(--preview-size) * 4 + 16px)',
          height: 'calc(var(--preview-size) * 2 + 16px)',
          backgroundColor: '#111',
          padding: 8,
          border: '1px solid #333',
          boxSizing: 'border-box',
        }}
      />
    </div>
    );
  }

  const tetromino = TETROMINOS[type];
  const shape = tetromino.shape;

  return (
    <div>
      <div style={{ color: '#aaa', fontSize: 14, marginBottom: 8 }}>HOLD</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, var(--preview-size))',
          gridTemplateRows: 'repeat(2, var(--preview-size))',
          justifyItems: 'center',
          alignItems: 'center',
          backgroundColor: '#111',
          padding: 8,
          border: '1px solid #333',
          width: 'calc(var(--preview-size) * 4 + 16px)',
          height: 'calc(var(--preview-size) * 2 + 16px)',
          boxSizing: 'border-box',
        }}
      >
        {Array.from({ length: 2 }, (_, y) =>
          Array.from({ length: 4 }, (_, x) => {
            const cell = shape[y]?.[x] ?? 0;
            return (
              <div
                key={`${y}-${x}`}
                style={{
                  width: 'var(--preview-size)',
                  height: 'var(--preview-size)',
                  backgroundColor: cell ? tetromino.color : 'transparent',
                  border: cell ? '1px solid rgba(255,255,255,0.3)' : 'none',
                  boxSizing: 'border-box',
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

export default React.memo(HoldPiece);
