export type DraftMode = 'free-text' | 'pool'
export type DraftStatus = 'lobby' | 'drafting' | 'complete'
export type GameMode = 'online' | 'pass-and-play'

export interface Position {
  id: string
  name: string
  order: number
}

export interface Player {
  id: string
  name: string
  isHost: boolean
  peerId: string
  connected: boolean
}

export interface Pick {
  id: string
  positionId: string
  value: string
  pickedBy: string
  pickOrder: number
}

export interface DraftState {
  id: string
  code: string
  name: string
  mode: DraftMode
  gameMode: GameMode
  pool: string[]
  positions: Position[]
  players: Player[]
  picks: Pick[]
  /** Pre-built player-id sequence for all positions. Length === positions.length. */
  snakeSequence: string[]
  currentPickIndex: number
  status: DraftStatus
  /** Increments on every host mutation. Peers ignore broadcasts with lower versions. */
  version: number
}

// ─── Message types ────────────────────────────────────────────────────────────

export type PeerAction =
  | { type: 'JOIN_REQUEST'; playerName: string }
  | { type: 'MAKE_PICK'; positionId: string; value: string }
  | { type: 'MOVE_PICK'; fromPositionId: string; toPositionId: string }
  | { type: 'REMOVE_PICK'; positionId: string }
  | { type: 'START_DRAFT' }

export type HostBroadcast =
  | { type: 'JOIN_ACCEPTED'; playerId: string; state: DraftState }
  | { type: 'STATE_UPDATE'; state: DraftState }
  | { type: 'JOIN_REJECTED'; reason: string }
