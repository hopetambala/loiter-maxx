import { randomUUID } from 'expo-crypto'
import { create } from 'zustand'
import {
  applyMakePick,
  applyMovePick,
  applyRemovePick,
  buildSnakeSequence,
  reorderPositions,
} from './logic'
import type {
  DraftMode,
  DraftState,
  GameMode,
  HostBroadcast,
  PeerAction,
  Player,
  Position,
} from './types'

function generateCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

interface DraftStore {
  draft: DraftState | null
  localPlayerId: string | null
  isHost: boolean

  // ─── Host actions ─────────────────────────────────────────────────────────
  createDraft: (
    draftName: string,
    hostName: string,
    mode: DraftMode,
    gameMode: GameMode,
    passAndPlayNames?: string[]
  ) => DraftState
  addPosition: (name: string) => void
  removePosition: (positionId: string) => void
  reorderPositions: (fromIndex: number, toIndex: number) => void
  addPoolItem: (value: string) => void
  removePoolItem: (value: string) => void
  addPlayer: (playerName: string, peerId: string) => Player
  markPlayerDisconnected: (peerId: string) => void
  markPlayerConnected: (peerId: string, newPeerId: string) => void
  startDraft: () => void

  // ─── Shared actions ───────────────────────────────────────────────────────
  makePick: (positionId: string, value: string) => void
  movePick: (fromPositionId: string, toPositionId: string) => void
  removePick: (positionId: string) => void

  // ─── Sync ─────────────────────────────────────────────────────────────────
  /** Peer: apply a full state from host broadcast (ignores stale versions). */
  applyRemoteState: (state: DraftState) => void
  /** Peer: set identity after JOIN_ACCEPTED. */
  setJoinedAsPeer: (playerId: string, state: DraftState) => void

  reset: () => void
}

export const useDraftStore = create<DraftStore>((set, get) => ({
  draft: null,
  localPlayerId: null,
  isHost: false,

  createDraft: (draftName, hostName, mode, gameMode, passAndPlayNames) => {
    const hostId = randomUUID()
    const hostPlayer: Player = {
      id: hostId,
      name: hostName,
      isHost: true,
      peerId: 'local',
      connected: true,
    }

    const extraPlayers: Player[] = (passAndPlayNames ?? []).map((name) => ({
      id: randomUUID(),
      name,
      isHost: false,
      peerId: 'local',
      connected: true,
    }))

    const draft: DraftState = {
      id: randomUUID(),
      code: generateCode(),
      name: draftName,
      mode,
      gameMode,
      pool: [],
      positions: [],
      players: [hostPlayer, ...extraPlayers],
      picks: [],
      snakeSequence: [],
      currentPickIndex: 0,
      status: 'lobby',
      version: 1,
    }
    set({ draft, localPlayerId: hostId, isHost: true })
    return draft
  },

  addPosition: (name) =>
    set((s) => {
      if (!s.draft) return s
      const position: Position = {
        id: randomUUID(),
        name,
        order: s.draft.positions.length,
      }
      return {
        draft: {
          ...s.draft,
          positions: [...s.draft.positions, position],
          version: s.draft.version + 1,
        },
      }
    }),

  removePosition: (positionId) =>
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          positions: s.draft.positions.filter((p) => p.id !== positionId),
          picks: s.draft.picks.filter((p) => p.positionId !== positionId),
          version: s.draft.version + 1,
        },
      }
    }),

  reorderPositions: (fromIndex, toIndex) =>
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          positions: reorderPositions(s.draft.positions, fromIndex, toIndex),
          version: s.draft.version + 1,
        },
      }
    }),

  addPoolItem: (value) =>
    set((s) => {
      if (!s.draft || s.draft.pool.includes(value)) return s
      return {
        draft: { ...s.draft, pool: [...s.draft.pool, value], version: s.draft.version + 1 },
      }
    }),

  removePoolItem: (value) =>
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          pool: s.draft.pool.filter((v) => v !== value),
          version: s.draft.version + 1,
        },
      }
    }),

  addPlayer: (playerName, peerId) => {
    const player: Player = {
      id: randomUUID(),
      name: playerName,
      isHost: false,
      peerId,
      connected: true,
    }
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          players: [...s.draft.players, player],
          version: s.draft.version + 1,
        },
      }
    })
    return player
  },

  markPlayerDisconnected: (peerId) =>
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          players: s.draft.players.map((p) =>
            p.peerId === peerId ? { ...p, connected: false } : p
          ),
          version: s.draft.version + 1,
        },
      }
    }),

  markPlayerConnected: (peerId, newPeerId) =>
    set((s) => {
      if (!s.draft) return s
      return {
        draft: {
          ...s.draft,
          players: s.draft.players.map((p) =>
            p.peerId === peerId ? { ...p, peerId: newPeerId, connected: true } : p
          ),
          version: s.draft.version + 1,
        },
      }
    }),

  startDraft: () =>
    set((s) => {
      if (!s.draft || s.draft.status !== 'lobby') return s
      const playerIds = s.draft.players.map((p) => p.id)
      return {
        draft: {
          ...s.draft,
          snakeSequence: buildSnakeSequence(playerIds, s.draft.positions.length),
          currentPickIndex: 0,
          status: 'drafting',
          version: s.draft.version + 1,
        },
      }
    }),

  makePick: (positionId, value) =>
    set((s) => {
      if (!s.draft || !s.localPlayerId) return s
      return { draft: applyMakePick(s.draft, positionId, value, s.localPlayerId, randomUUID()) }
    }),

  movePick: (fromPositionId, toPositionId) =>
    set((s) => {
      if (!s.draft) return s
      return { draft: applyMovePick(s.draft, fromPositionId, toPositionId) }
    }),

  removePick: (positionId) =>
    set((s) => {
      if (!s.draft) return s
      return { draft: applyRemovePick(s.draft, positionId) }
    }),

  applyRemoteState: (state) =>
    set((s) => {
      if (s.draft && state.version <= s.draft.version) return s
      return { draft: state }
    }),

  setJoinedAsPeer: (playerId, state) =>
    set({ draft: state, localPlayerId: playerId, isHost: false }),

  reset: () => set({ draft: null, localPlayerId: null, isHost: false }),
}))

// ─── Host message handler factory ─────────────────────────────────────────────

export function handlePeerAction(action: PeerAction, fromPeerId: string): DraftState | null {
  const store = useDraftStore.getState()
  const { draft, addPlayer, makePick, movePick, removePick, startDraft } = store
  if (!draft) return null

  switch (action.type) {
    case 'JOIN_REQUEST': {
      // Check for an existing player with the same name — that's a rejoin.
      const existing = draft.players.find((p) => p.name === action.playerName)
      if (existing) {
        // Re-associate the slot with the new peerId and mark connected.
        useDraftStore.getState().markPlayerConnected(existing.peerId, fromPeerId)
      } else {
        addPlayer(action.playerName, fromPeerId)
      }
      return useDraftStore.getState().draft
    }
    case 'MAKE_PICK':
      makePick(action.positionId, action.value)
      return useDraftStore.getState().draft
    case 'MOVE_PICK':
      movePick(action.fromPositionId, action.toPositionId)
      return useDraftStore.getState().draft
    case 'REMOVE_PICK':
      removePick(action.positionId)
      return useDraftStore.getState().draft
    case 'START_DRAFT':
      startDraft()
      return useDraftStore.getState().draft
    default:
      return null
  }
}

export function makeJoinAccepted(playerId: string, state: DraftState): HostBroadcast {
  return { type: 'JOIN_ACCEPTED', playerId, state }
}

export function makeStateUpdate(state: DraftState): HostBroadcast {
  return { type: 'STATE_UPDATE', state }
}
