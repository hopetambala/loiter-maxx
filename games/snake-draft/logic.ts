import type { DraftState, Pick, Position } from './types'

/** Builds the full snake pick order for all positions before the draft starts. */
export function buildSnakeSequence(playerIds: string[], totalPositions: number): string[] {
  const seq: string[] = []
  let round = 0
  while (seq.length < totalPositions) {
    const order = round % 2 === 0 ? playerIds : [...playerIds].reverse()
    for (const id of order) {
      if (seq.length >= totalPositions) break
      seq.push(id)
    }
    round++
  }
  return seq
}

/** Returns the player ID whose turn it is, or null if the draft is complete. */
export function currentPicker(state: DraftState): string | null {
  if (state.currentPickIndex >= state.snakeSequence.length) return null
  return state.snakeSequence[state.currentPickIndex] ?? null
}

/** Applies MAKE_PICK: fills an empty position, advances the pick index. */
export function applyMakePick(
  state: DraftState,
  positionId: string,
  value: string,
  pickedByPlayerId: string,
  newPickId: string
): DraftState {
  const existingPick = state.picks.find((p) => p.positionId === positionId)
  if (existingPick) return state

  const newPick: Pick = {
    id: newPickId,
    positionId,
    value,
    pickedBy: pickedByPlayerId,
    pickOrder: state.picks.length,
  }

  const nextIndex = state.currentPickIndex + 1
  const status =
    nextIndex >= state.snakeSequence.length && state.picks.length + 1 >= state.positions.length
      ? 'complete'
      : 'drafting'

  return {
    ...state,
    picks: [...state.picks, newPick],
    currentPickIndex: nextIndex,
    status,
    version: state.version + 1,
  }
}

/**
 * Applies MOVE_PICK: moves the pick from fromPositionId to toPositionId.
 * The fromPositionId must have a pick, toPositionId must be empty.
 * Does NOT advance the pick index — a MAKE_PICK must follow to fill the freed slot.
 */
export function applyMovePick(
  state: DraftState,
  fromPositionId: string,
  toPositionId: string
): DraftState {
  const pickToMove = state.picks.find((p) => p.positionId === fromPositionId)
  if (!pickToMove) return state
  const targetOccupied = state.picks.some((p) => p.positionId === toPositionId)
  if (targetOccupied) return state

  return {
    ...state,
    picks: state.picks.map((p) =>
      p.id === pickToMove.id ? { ...p, positionId: toPositionId } : p
    ),
    version: state.version + 1,
  }
}

/** Applies REMOVE_PICK: removes a pick, rolls the pick index back by 1. */
export function applyRemovePick(state: DraftState, positionId: string): DraftState {
  const pick = state.picks.find((p) => p.positionId === positionId)
  if (!pick) return state

  return {
    ...state,
    picks: state.picks.filter((p) => p.positionId !== positionId),
    currentPickIndex: Math.max(0, state.currentPickIndex - 1),
    status: 'drafting',
    version: state.version + 1,
  }
}

/** Reorders positions by dragging (updates order field). */
export function reorderPositions(positions: Position[], fromIndex: number, toIndex: number): Position[] {
  const reordered = [...positions]
  const [moved] = reordered.splice(fromIndex, 1)
  reordered.splice(toIndex, 0, moved)
  return reordered.map((p, i) => ({ ...p, order: i }))
}
