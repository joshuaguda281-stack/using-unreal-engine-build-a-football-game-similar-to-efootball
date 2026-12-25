export type TeamSide = "home" | "away";
export type Difficulty = "amateur" | "professional" | "world";
export type MatchPhase = "kickoff" | "playing" | "goal" | "fulltime";

export interface Team {
  id: string;
  name: string;
  short: string;
  primary: string;
  secondary: string;
  rating: number;
  attack: number;
  defense: number;
  style: string;
}

export interface MatchOptions {
  homeTeam: Team;
  awayTeam: Team;
  difficulty: Difficulty;
  duration: number;
  sound: boolean;
}

export interface PlayerSnapshot {
  id: number;
  x: number;
  z: number;
  team: TeamSide;
  controlled: boolean;
}

export interface HudState {
  homeScore: number;
  awayScore: number;
  clock: string;
  phase: MatchPhase;
  banner: string;
  bannerSub: string;
  toast: string;
  controlledName: string;
  controlledNumber: number;
  controlledRole: string;
  stamina: number;
  shotPower: number;
  possessionHome: number;
  homeShots: number;
  awayShots: number;
  players: PlayerSnapshot[];
  ball: { x: number; z: number };
  paused: boolean;
}

export interface MatchResult {
  homeScore: number;
  awayScore: number;
  homeShots: number;
  awayShots: number;
  possessionHome: number;
  homePasses: number;
  awayPasses: number;
  homeCompletedPasses: number;
  awayCompletedPasses: number;
  homeTackles: number;
  awayTackles: number;
}

export interface EngineCallbacks {
  onHud: (state: HudState) => void;
  onFullTime: (result: MatchResult) => void;
  onPauseToggle: () => void;
}
