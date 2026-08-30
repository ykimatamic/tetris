import React from 'react';
import { CellValue, TetrominoType } from '../types';
import { TETROMINOS } from '../tetrominos';

interface CellProps {
  type: CellValue;
  ghostType: TetrominoType | null;
  hintType: TetrominoType | null;
}

const Cell: React.FC<CellProps> = ({ type, ghostType, hintType }) => {
  const color = type ? TETROMINOS[type].color : '#111';
  const ghostColor = ghostType ? TETROMINOS[ghostType].color : null;
  const hintColor = hintType ? TETROMINOS[hintType].color : null;

  const displayColor = hintColor && !type && !ghostType ? hintColor : ghostColor || color;
  const isHint = !!hintColor && !type && !ghostType;

  return (
    <div
      style={{
        width: 'var(--cell-size)',
        height: 'var(--cell-size)',
        backgroundColor: displayColor,
        border: type
          ? '1px solid rgba(255,255,255,0.3)'
          : isHint
            ? '2px dashed rgba(255,255,255,0.6)'
            : ghostType
              ? '1px solid rgba(255,255,255,0.3)'
              : '1px solid #222',
        boxSizing: 'border-box',
        opacity: isHint ? 0.35 : ghostType && !type ? 0.25 : 1,
      }}
    />
  );
};

export default React.memo(Cell);
