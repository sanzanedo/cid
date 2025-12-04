export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback: string;
}

export interface Scenario {
  title: string;
  narrativeText: string;
  question: string;
  options: Option[];
}

export interface PlayerStats {
  honor: number;
  mesnada: number; // Troops
}

export interface Episode {
  id: number;
  title: string;
  topic: string; // The prompt topic for Gemini
}