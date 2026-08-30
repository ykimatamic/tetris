import { useGame } from './hooks/useGame';
import { useHint } from './hooks/useHint';
import { useTouchGesture } from './hooks/useTouchGesture';
import Board from './components/Board';
import NextPiece from './components/NextPiece';
import HoldPiece from './components/HoldPiece';
import Controls from './components/Controls';
import StartScreen from './components/StartScreen';
import GameOverScreen from './components/GameOverScreen';

function App() {
  const { gameState, startGame, moveLeft, moveRight, moveDown, rotatePiece, hardDrop, togglePause, hold, toggleHint, toggleAuto, toggleTechnicalAuto, getGhostY, resetHighScore } = useGame();
  const hint = useHint(
    gameState.board,
    gameState.hintEnabled ? gameState.currentPiece : null,
    gameState.holdPiece,
    gameState.nextPiece?.type ?? null,
    gameState.holdUsed,
  );

  const { phase } = gameState;

  // Touch gestures: swipe left/right = move, tap = rotate, long-press = hold
  const boardGesture = useTouchGesture({
    onLeft: moveLeft,
    onRight: moveRight,
    onTap: rotatePiece,
  });

  const messageOverlay = (
    <div
      style={{
        position: 'absolute',
        top: '40%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        color: '#fff',
        fontSize: 22,
        fontWeight: 'bold',
        textShadow: '0 0 10px rgba(255,255,255,0.8), 0 0 20px rgba(255,0,255,0.5)',
        letterSpacing: 3,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {gameState.lastMessage}
    </div>
  );

  const boardArea = (
    <div style={{ position: 'relative' }} {...boardGesture.handlers}>
      <Board gameState={gameState} getGhostY={getGhostY} hint={hint} />
      {gameState.lastMessage && messageOverlay}
    </div>
  );

  const statBox = (label: string, value: React.ReactNode, color?: string, small = false) => (
    <div style={{ textAlign: 'center' }}>
      <div style={{ color: '#aaa', fontSize: small ? 11 : 14 }}>{label}</div>
      <div style={{ fontSize: small ? 18 : 24, fontWeight: 'bold', color }}>{value}</div>
    </div>
  );

  const leftPanel = (
    <div style={{ width: 140, flexShrink: 0 }}>
      {!gameState.hatetrisMode && (
        <>
          <HoldPiece type={gameState.holdPiece} />
          {hint?.shouldHold && (
            <div
              style={{
                marginTop: 6,
                padding: '3px 6px',
                fontSize: 11,
                color: '#0ff',
                border: '1px solid #0ff',
                borderRadius: 4,
                textAlign: 'center',
                animation: 'pulse 1s infinite',
              }}
            >
              HOLD がおすすめ
            </div>
          )}
        </>
      )}
      {gameState.hatetrisMode && (
        <div
          style={{
            padding: '6px 8px',
            fontSize: 11,
            color: '#f44',
            border: '1px solid #f44',
            borderRadius: 4,
            textAlign: 'center',
            marginBottom: 8,
          }}
        >
          HOLD: OFF
        </div>
      )}
      <div style={{ marginTop: 16 }}>{statBox('SCORE', gameState.score)}</div>
      <div style={{ marginTop: 8 }}>{statBox('HIGH', gameState.highScore, '#ff0')}</div>
      <div style={{ marginTop: 8 }}>{statBox('LEVEL', gameState.level)}</div>
      <div style={{ marginTop: 8 }}>{statBox('LINES', gameState.lines)}</div>
    </div>
  );

  const toggle = (label: string, active: boolean, activeColor: string, onClick: () => void) => (
    <div
      style={{
        marginTop: 6,
        padding: '4px 8px',
        fontSize: 12,
        color: active ? activeColor : '#666',
        border: `1px solid ${active ? activeColor : '#333'}`,
        borderRadius: 4,
        textAlign: 'center',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      onClick={onClick}
    >
      {label}: {active ? 'ON' : 'OFF'}
    </div>
  );

  const rightPanel = (
    <div style={{ width: 140, flexShrink: 0 }}>
      {!gameState.hatetrisMode ? (
        <NextPiece piece={gameState.nextPiece} />
      ) : (
        <div
          style={{
            padding: '12px 8px',
            fontSize: 11,
            color: '#f44',
            border: '1px solid #f44',
            borderRadius: 4,
            textAlign: 'center',
          }}
        >
          NEXT: ???
        </div>
      )}
      {toggle('HINT', gameState.hintEnabled, '#0f0', toggleHint)}
      {toggle('AUTO', gameState.autoMode, '#f0a', toggleAuto)}
      {toggle('TECH', gameState.technicalAutoMode, '#0ff', toggleTechnicalAuto)}
      <div style={{ marginTop: 12 }}>
        <Controls
          onMoveLeft={moveLeft}
          onMoveRight={moveRight}
          onRotate={rotatePiece}
          onHardDrop={hardDrop}
          onSoftDrop={moveDown}
          onTogglePause={togglePause}
          onHold={hold}
        />
      </div>
      <div style={{ marginTop: 16, color: '#666', fontSize: 11, lineHeight: 1.8 }}>
        <div>← → : Move</div>
        <div>↑ : Rotate</div>
        <div>↓ : Soft Drop</div>
        <div>Space : Hard Drop</div>
        <div>C / Shift : Hold</div>
        <div>H : Hint Toggle</div>
        <div>A : Auto Mode</div>
        <div>T : Tech Auto</div>
        <div>P / Esc : Pause</div>
      </div>
    </div>
  );

  const title = (
    <h1 style={{ marginBottom: 16, fontSize: 32, letterSpacing: 8 }}>
      {gameState.hatetrisMode ? (
        <span style={{ color: '#f44' }}>HATETRIS</span>
      ) : (
        'TETRIS'
      )}
    </h1>
  );

  // Portrait (mobile) layout: info top, board center, controls bottom
  const portraitLayout = (
    <div
      className="game-screen-portrait"
      style={{ display: 'none', flexDirection: 'column', alignItems: 'center', gap: 12, width: '100%', maxWidth: 480 }}
    >
      {/* Top info row */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', width: 'calc(var(--board-width) + 4px)', margin: '0 auto' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          {!gameState.hatetrisMode ? (
            <HoldPiece type={gameState.holdPiece} />
          ) : (
            <div
              style={{
                padding: '6px 8px',
                fontSize: 11,
                color: '#f44',
                border: '1px solid #f44',
                borderRadius: 4,
                textAlign: 'center',
              }}
            >
              HOLD: OFF
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, width: '100%' }}>
            {statBox('SCORE', gameState.score, undefined, true)}
            {statBox('LEVEL', gameState.level, undefined, true)}
            {statBox('HIGH', gameState.highScore, '#ff0', true)}
            {statBox('LINES', gameState.lines, undefined, true)}
          </div>
        </div>
        <div style={{ flexShrink: 0 }}>
          {!gameState.hatetrisMode ? (
            <NextPiece piece={gameState.nextPiece} />
          ) : (
            <div
              style={{
                padding: '12px 8px',
                fontSize: 11,
                color: '#f44',
                border: '1px solid #f44',
                borderRadius: 4,
                textAlign: 'center',
              }}
            >
              NEXT: ???
            </div>
          )}
        </div>
      </div>

      {/* Board */}
      {boardArea}

      {/* Toggles */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        {toggle('HINT', gameState.hintEnabled, '#0f0', toggleHint)}
        {toggle('AUTO', gameState.autoMode, '#f0a', toggleAuto)}
        {toggle('TECH', gameState.technicalAutoMode, '#0ff', toggleTechnicalAuto)}
      </div>

      {/* Touch controls */}
      <Controls
        onMoveLeft={moveLeft}
        onMoveRight={moveRight}
        onRotate={rotatePiece}
        onHardDrop={hardDrop}
        onSoftDrop={moveDown}
        onTogglePause={togglePause}
        onHold={hold}
      />
      <div style={{ color: '#666', fontSize: 10, lineHeight: 1.6, textAlign: 'center' }}>
        <div>スワイプ: 左右移動 / タップ: 回転 / 長押し: HOLD</div>
      </div>
    </div>
  );

  // Landscape (desktop) layout: three columns
  const landscapeLayout = (
    <div className="game-screen-landscape">
      {title}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        {leftPanel}
        {boardArea}
        {rightPanel}
      </div>
    </div>
  );

  return (
    <div
      className="app-root"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#0a0a0a',
        color: '#fff',
        fontFamily: '"Courier New", monospace',
      }}
    >
      {/* Start screen */}
      {phase === 'start' && <StartScreen onStart={startGame} highScore={gameState.highScore} onResetHighScore={resetHighScore} />}

      {/* Game board (visible during playing, paused, and behind gameover overlay) */}
      {phase !== 'start' && (
        <div className="game-screen-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {landscapeLayout}
          {portraitLayout}
        </div>
      )}

      {/* Pause overlay */}
      {phase === 'paused' && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div style={{ fontSize: 48, fontWeight: 'bold', color: '#ff0', letterSpacing: 8, marginBottom: 16 }}>
            PAUSED
          </div>
          <div style={{ color: '#888', fontSize: 14 }}>Press P or Esc to resume</div>
        </div>
      )}

      {/* Game over overlay */}
      {phase === 'gameover' && (
        <GameOverScreen
          score={gameState.score}
          level={gameState.level}
          lines={gameState.lines}
          highScore={gameState.highScore}
          onRestart={startGame}
          hatetrisMode={gameState.hatetrisMode}
        />
      )}
    </div>
  );
}

export default App;
