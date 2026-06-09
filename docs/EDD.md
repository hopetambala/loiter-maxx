# Loiter Maxx — Engineering Design Document

**Version:** 1.0  
**Date:** 2026-06-09  
**Status:** Approved for implementation

---

## 1. Stack (current, locked)

| Layer | Choice |
|---|---|
| Framework | Expo SDK 56 / Expo Router (file-based routing) |
| Language | TypeScript (strict) |
| UI | React Native |
| Animation | react-native-reanimated 4.x — MOTION design system |
| Styling | dlite design tokens via `modules/theme/tokens.ts` |
| State | Zustand |
| Peer networking | expo-nearby-connections (Bluetooth/WiFi, no internet) |
| Native modules | react-native-nitro-modules (required by expo-nearby-connections) |
| Build | Expo dev client + EAS Build |
| Platform | iOS only, portrait, new architecture enabled |

---

## 2. Architecture Overview

```
app/                          expo-router file-based routes
  index.tsx                   home screen (game hub + session history)
  _layout.tsx                 root layout
  (games)/
    _layout.tsx
    snake-draft/
      _layout.tsx
      index.tsx               entry: host or join
      join.tsx                peer join screen
      lobby.tsx               peer lobby (waiting for host to start)
      draft.tsx               shared draft board (online + pass-and-play)
      results.tsx             NEW — draft results (3 tabs + share)
      host/
        _layout.tsx
        setup.tsx             host config (name, positions, pool, mode)
        lobby.tsx             host lobby (show code, manage players)

games/
  snake-draft/
    types.ts                  data types (DraftState, Pick, Player, messages)
    logic.ts                  pure functions (snake seq, pick apply, etc.)
    store.ts                  zustand store + host message handlers

modules/
  peer/
    usePeer.ts                useHostPeer / usePeerClient hooks
  storage/
    draftHistory.ts           NEW — persist/load recent drafts
  theme/
    tokens.ts                 dlite token accessor
  utils/
    animations.ts             MOTION_TOKENS, getSpringForComponent

components/
  AnimatedPressable.tsx       reanimated pressable with spring feedback
```

---

## 3. Data Model Changes

### 3.1 `Pick` — add `pickOrder`

The replay feature requires knowing the order picks were made. Currently `Pick` has no ordering field.

```ts
// Before
export interface Pick {
  id: string
  positionId: string
  value: string
  pickedBy: string
}

// After
export interface Pick {
  id: string
  positionId: string
  value: string
  pickedBy: string
  pickOrder: number  // 0-based index — the nth pick made in the draft
}
```

`applyMakePick` in `logic.ts` sets `pickOrder: state.picks.length` (before appending).

### 3.2 `Player` — add `connected`

Needed for reconnect feature: track whether a peer is currently connected.

```ts
export interface Player {
  id: string
  name: string
  isHost: boolean
  peerId: string
  connected: boolean  // NEW — false when peer has disconnected
}
```

### 3.3 `DraftState` — add `gameMode`

Distinguishes online from pass-and-play so the draft board can render correctly.

```ts
export type GameMode = 'online' | 'pass-and-play'

export interface DraftState {
  // ... existing fields ...
  gameMode: GameMode  // NEW
}
```

### 3.4 `HistoryEntry` — new type for persistence

```ts
// modules/storage/draftHistory.ts
export interface HistoryEntry {
  id: string            // same as DraftState.id
  name: string
  completedAt: string   // ISO date string
  playerCount: number
  positionCount: number
  snapshot: DraftState  // full state for results view
}
```

---

## 4. New Module: `modules/storage/draftHistory.ts`

Uses `expo-file-system` (already bundled with Expo) to write JSON to the app's document directory. No new dependency needed.

```ts
import * as FileSystem from 'expo-file-system'
import type { DraftState } from '@/games/snake-draft/types'
import type { HistoryEntry } from './draftHistory'

const HISTORY_FILE = FileSystem.documentDirectory + 'draft-history.json'
const MAX_ENTRIES = 10

export async function saveDraftToHistory(state: DraftState): Promise<void>
export async function loadDraftHistory(): Promise<HistoryEntry[]>
export async function clearHistory(): Promise<void>
```

**Implementation notes:**
- Read current file → prepend new entry → trim to MAX_ENTRIES → write back.
- Called from the store's `completeDraft` transition (when status flips to 'complete').
- Loaded on home screen mount via `useEffect`.

---

## 5. Feature Implementation Plans

### 5.1 F6: Development Build (do this first)

**Files changed:**
- `package.json` — add `expo-dev-client`
- `app.json` — add `expo-dev-client` to plugins array
- `eas.json` — new file

```json
// eas.json
{
  "cli": { "version": ">= 16.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true }
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {}
  }
}
```

**Run order:**
```bash
npm install expo-dev-client --legacy-peer-deps
npx pod-install
npx expo run:ios
```

---

### 5.2 F1: Session History on Home Screen

**Files changed:**
- `modules/storage/draftHistory.ts` — new
- `games/snake-draft/store.ts` — call `saveDraftToHistory` when status transitions to 'complete'
- `app/index.tsx` — load history, render history section above game cards

**Home screen layout:**
```
[App title]
[Recent Drafts section]   ← hidden if empty
  [HistoryCard] × 3
[Pick your game]
  [Snake Draft card]
```

**`HistoryCard` component (inline in index.tsx):**
- Shows: draft name, "N players · M positions · [date]"
- Tapping navigates to `/(games)/snake-draft/results?id=<id>` with the snapshot serialized via route params or passed via a separate read from storage.

---

### 5.3 F3: Turn Enforcement (soft)

**Files changed:**
- `app/(games)/snake-draft/draft.tsx`

**Changes:**
1. `TurnBadge` already exists. Upgrade it: show a full-width banner rather than a small badge in the header.
2. In `handlePositionTap`: if `!isMyTurn && !isFilled`, show a brief toast ("It's [Name]'s turn") instead of opening the modal.
3. In `PickModal`: the text input submit button (`AnimatedPressable`) and pool item taps check `isMyTurn` at the `handlePick` call site — if not your turn, no-op with a toast.

**Toast implementation:** A simple `useState` string + `useEffect` auto-clear after 2s, rendered as an absolutely-positioned banner at the top of the board. Uses dlite tokens + MOTION_TOKENS for the fade animation (FadeIn/FadeOut).

---

### 5.4 F4: Pass-and-Play Mode

**Files changed:**
- `app/(games)/snake-draft/host/setup.tsx` — add mode toggle
- `games/snake-draft/store.ts` — `createDraft` accepts `gameMode`
- `games/snake-draft/types.ts` — add `GameMode`, update `DraftState`
- `app/(games)/snake-draft/draft.tsx` — handoff screen + no-networking path

**Setup screen changes:**
- Add a segmented control or toggle: `Online` / `Pass & Play`
- When `Pass & Play` is selected, add a player name list input (add/remove names, 2–8).
- "Start Draft" creates the draft with `gameMode: 'pass-and-play'` and navigates directly to `draft.tsx` (skipping lobby entirely).

**Store changes:**
```ts
createDraft: (draftName, hostName, mode, gameMode, passAndPlayNames?) => {
  // if gameMode === 'pass-and-play', create all players from passAndPlayNames
  // no peerId needed — use a generated id as peerId placeholder
}
```

**Draft board handoff screen:**
- A new `HandoffScreen` component renders as a full-screen overlay when `gameMode === 'pass-and-play'` and the current picker changes.
- Shows: large text "Pass to [Name]", a subtext, and a big "I'm Ready →" button.
- On tap: dismiss overlay, reveal board for that player's turn.
- Implemented as `useState<boolean>(showHandoff)` toggled between picks.
- Does NOT use `usePeerClient`/`useHostPeer` hooks at all when `gameMode === 'pass-and-play'`.

---

### 5.5 F2: Reconnect / Rejoin

**Files changed:**
- `games/snake-draft/types.ts` — add `connected` to `Player`
- `games/snake-draft/store.ts` — handle `PLAYER_DISCONNECTED` / rejoin in `handlePeerAction`
- `modules/peer/usePeer.ts` — emit `PLAYER_DISCONNECTED` on `onDisconnected`

**Reconnect flow:**

```
Peer drops
  → host onDisconnected fires
  → host calls store.markPlayerDisconnected(peerId)
     sets player.connected = false, version++
  → host broadcasts STATE_UPDATE
  → remaining peers see player marked disconnected (greyed out in lobby/board)

Peer rejoins
  → peer enters same code on join screen
  → usePeerClient discovers host, connects
  → peer sends JOIN_REQUEST { playerName: "Jordan" }
  → host handlePeerAction('JOIN_REQUEST'):
      existing = draft.players.find(p => p.name === action.playerName)
      if existing:
        update existing.peerId = fromPeerId, existing.connected = true
        send JOIN_ACCEPTED to new peerId with full current state
        broadcast STATE_UPDATE
      else:
        add as new player (existing behavior)
```

**New store actions:**
```ts
markPlayerDisconnected: (peerId: string) => void
```

**New PeerAction type:**
```ts
// No new type needed — JOIN_REQUEST reuse handles rejoin by name match
```

**UX in draft board:** A player row with `connected: false` shows a "⚡ Disconnected" badge next to their name in the snake order strip.

---

### 5.6 F5: Draft Results Screen

**New route:** `app/(games)/snake-draft/results.tsx`

**Navigation into results:**
- `draft.tsx` navigates to `/(games)/snake-draft/results` when `draft.status === 'complete'` (replaces current `showComplete` overlay).
- Home screen history tap navigates to same route with the stored snapshot.

**Three tabs implemented as a horizontal `ScrollView` with tab buttons (no extra library):**

```
[Full Board]  [By Player]  [Replay]
```

**Full Board tab:**
- Sorted positions list, each card shows: position name, pick value, picker name.
- Same card design as draft board but read-only.

**By Player tab:**
- One section per player, ordered by their first snake pick index.
- Each section lists all positions that player picked.

**Replay tab:**
- `picks` sorted by `pickOrder` ascending.
- State: `replayIndex` (0..picks.length), playing (bool).
- `useEffect` on `playing`: advances `replayIndex` every 800ms (`MOTION_TOKENS.duration.substantial`) via `withTiming`.
- Each pick card uses `FadeInDown` with `getSpringForComponent('CARD')` stagger when it appears.
- Play/Pause button at top.

**Share:**
- React Native's built-in `Share.share({ message: text })` — no new dependency.
- Text format:
  ```
  🏆 [Draft Name]
  [date]
  
  Round 1
  · [Position]: [Value] — [Player]
  · [Position]: [Value] — [Player]
  
  Round 2
  ...
  ```

---

## 6. Route Map (complete after implementation)

| Route | Screen | Who sees it |
|---|---|---|
| `/` | Home + history | All |
| `/(games)/snake-draft/` | Entry: Host or Join | All |
| `/(games)/snake-draft/host/setup` | Draft config | Host |
| `/(games)/snake-draft/host/lobby` | Host lobby | Host |
| `/(games)/snake-draft/join` | Join via code | Peer |
| `/(games)/snake-draft/lobby` | Peer lobby | Peer |
| `/(games)/snake-draft/draft` | Draft board | All (online + p&p) |
| `/(games)/snake-draft/results` | Results | All |

---

## 7. Implementation Order

Phase order chosen to unblock each subsequent phase.

| Phase | Feature | Depends on |
|---|---|---|
| 0 | Dev build setup (F6) | Nothing — do this first |
| 1 | Data model changes (types + logic) | Phase 0 |
| 2 | Session history storage module | Phase 1 |
| 3 | Pass-and-play mode (F4) | Phase 1 |
| 4 | Turn enforcement soft warn (F3) | Phase 1 |
| 5 | Reconnect / rejoin (F2) | Phase 1 |
| 6 | Draft results screen (F5) | Phase 1, Phase 2 (for history save) |
| 7 | Home screen history (F1) | Phase 2, Phase 6 (results navigation) |

---

## 8. New Dependencies

| Package | Why | Install flag |
|---|---|---|
| `expo-dev-client` | Development build client | `--legacy-peer-deps` |
| `expo-file-system` | Draft history persistence | Already in Expo SDK — no install |

No new UI libraries. No new state management. `Share` from `react-native` is used for the share sheet (built in).

---

## 9. App.json Changes

```json
{
  "expo": {
    "plugins": [
      "expo-router",
      "expo-dev-client",          // ADD
      "expo-status-bar",
      ["expo-nearby-connections", { ... }],
      ["react-native-permissions", { ... }]
    ]
  }
}
```

---

## 10. Constraints & Decisions

| Decision | Rationale |
|---|---|
| No `react-navigation` tabs for results | Three views on one screen — custom tab bar avoids nav stack complexity, simpler animation control. |
| `FileSystem` over `AsyncStorage` for history | Already available in Expo, no extra dep, JSON file is simple enough for 10 entries. |
| Rejoin matches by player name (not id) | The peer's device-level ID changes on reconnect. Name is the only persistent human-readable identifier. Implication: players must use the same name to rejoin. |
| `Share.share` (built-in) not `expo-sharing` | `expo-sharing` is for files. Plain text goes through `Share.share` which surfaces the native iOS share sheet. |
| Handoff screen as overlay, not a route | Avoids adding another route to the file system and keeps draft state in one screen's scope. |
| `pickOrder` on `Pick`, not a separate log | Keeps the state flat. The replay is derived from sorting by `pickOrder` — no extra data structure needed. |
