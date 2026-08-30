export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type CellValue = TetrominoType | null;

export type BoardGrid = CellValue[][];

export type GamePhase = 'start' | 'playing' | 'paused' | 'gameover';

export interface Position {
  x: number;
  y: number;
}

export interface Tetromino {
  type: TetrominoType;
  shape: number[][];
  position: Position;
  color: string;
  rotation: number;
}

export interface GameState {
  board: BoardGrid;
  currentPiece: Tetromino | null;
  nextPiece: Tetromino | null;
  holdPiece: TetrominoType | null;
  holdUsed: boolean;
  score: number;
  level: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  perfectClearCombo: number;
  phase: GamePhase;
  highScore: number;
  hintEnabled: boolean;
  autoMode: boolean;
  technicalAutoMode: boolean;
  lastMessage: string;
  hatetrisMode: boolean;
}
