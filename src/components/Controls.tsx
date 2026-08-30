import React from 'react';

interface ControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onHardDrop: () => void;
  onSoftDrop: () => void;
  onTogglePause: () => void;
  onHold: () => void;
}

const wrapperStyle: React.CSSProperties = {
  width: 'var(--ctrl-width, 198px)',
};

const buttonStyle: React.CSSProperties = {
  width: 'var(--ctrl-btn, 60px)',
  height: 'var(--ctrl-btn-h, 50px)',
  fontSize: 20,
  backgroundColor: '#333',
  color: '#fff',
  border: '1px solid #555',
  borderRadius: 6,
  cursor: 'pointer',
  userSelect: 'none',
  touchAction: 'manipulation',
};

const Controls: React.FC<ControlsProps> = ({ onMoveLeft, onMoveRight, onRotate, onHardDrop, onSoftDrop, onTogglePause, onHold }) => {
  return (
    <div style={wrapperStyle} className="controls">
      {/* Desktop layout: arrows + HOLD/DROP/PAUSE in a row below */}
      <div className="controls-desktop">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, var(--ctrl-btn))', gap: 'var(--ctrl-gap, 6px)', justifyItems: 'center' }}>
          <div />
          <button style={buttonStyle} onClick={onRotate}>▲</button>
          <div />
          <button style={buttonStyle} onClick={onMoveLeft}>◄</button>
          <button style={buttonStyle} onClick={onSoftDrop}>▼</button>
          <button style={buttonStyle} onClick={onMoveRight}>►</button>
        </div>
        <div style={{ display: 'flex', gap: 'var(--ctrl-gap, 6px)', marginTop: 'var(--ctrl-gap, 6px)' }}>
          <button style={{ ...buttonStyle, width: '100%' }} onClick={onHold}>HOLD</button>
          <button style={{ ...buttonStyle, width: '100%' }} onClick={onHardDrop}>DROP</button>
          <button style={{ ...buttonStyle, width: '100%' }} onClick={onTogglePause}>PAUSE</button>
        </div>
      </div>

      {/* Mobile layout: arrows with HOLD/DROP/PAUSE stacked on the right */}
      <div className="controls-mobile" style={{ display: 'flex', gap: 'var(--ctrl-gap, 6px)', alignItems: 'stretch' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, var(--ctrl-btn))',
            gridTemplateRows: `repeat(2, var(--ctrl-btn-h))`,
            gap: 'var(--ctrl-gap, 6px)',
            justifyItems: 'center',
          }}
        >
          <div />
          <button style={buttonStyle} onClick={onRotate}>▲</button>
          <div />
          <button style={buttonStyle} onClick={onMoveLeft}>◄</button>
          <button style={buttonStyle} onClick={onSoftDrop}>▼</button>
          <button style={buttonStyle} onClick={onMoveRight}>►</button>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--ctrl-gap, 6px)' }}>
          <button style={{ ...buttonStyle, width: '100%', flex: 1 }} onClick={onHold}>HOLD</button>
          <button style={{ ...buttonStyle, width: '100%', flex: 1 }} onClick={onHardDrop}>DROP</button>
          <button style={{ ...buttonStyle, width: '100%', flex: 1 }} onClick={onTogglePause}>PAUSE</button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(Controls);
