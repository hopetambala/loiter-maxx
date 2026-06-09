import { File, Paths } from 'expo-file-system'
import type { DraftState } from '@/games/snake-draft/types'

export interface HistoryEntry {
  id: string
  name: string
  completedAt: string
  playerCount: number
  positionCount: number
  snapshot: DraftState
}

const MAX_ENTRIES = 10

function getHistoryFile(): File {
  return new File(Paths.document, 'draft-history.json')
}

async function readHistory(): Promise<HistoryEntry[]> {
  try {
    const file = getHistoryFile()
    if (!file.exists) return []
    const raw = await file.text()
    return JSON.parse(raw) as HistoryEntry[]
  } catch {
    return []
  }
}

export async function saveDraftToHistory(state: DraftState): Promise<void> {
  const entry: HistoryEntry = {
    id: state.id,
    name: state.name,
    completedAt: new Date().toISOString(),
    playerCount: state.players.length,
    positionCount: state.positions.length,
    snapshot: state,
  }
  const existing = await readHistory()
  const filtered = existing.filter((e) => e.id !== state.id)
  const updated = [entry, ...filtered].slice(0, MAX_ENTRIES)
  const file = getHistoryFile()
  file.write(JSON.stringify(updated))
}

export async function loadDraftHistory(): Promise<HistoryEntry[]> {
  return readHistory()
}

export async function clearHistory(): Promise<void> {
  const file = getHistoryFile()
  if (file.exists) file.delete()
}
