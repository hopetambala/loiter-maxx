# Loiter Maxx

A casual multi-game iOS app for playing draft-style games with friends — no internet required. Players connect peer-to-peer over Bluetooth and local Wi-Fi using Apple's Multipeer Connectivity.

**Snake draft** is the first game. A host generates a 4-digit code, friends join by entering it, and everyone picks in snake-draft order on a shared real-time board.

---

## Requirements

- macOS with Xcode 16+
- iOS 16+ device or simulator
- Node.js 20+
- CocoaPods

---

## Setup

**First time (or after adding native modules):**
```bash
npm install
npm run ios        # builds native app, installs on simulator, starts Metro
```

**After that (Metro only — app already installed):**
```bash
npm run start          # connect to installed dev build
npm run start:clear    # same, but clears Metro cache
```

> `npm run start` requires the dev build to already be on the simulator. If you get  
> "No development build installed", run `npm run ios` first.

---

## Project Structure

```
app/                          # Expo Router screens
├── index.tsx                 # Home — game catalog
└── (games)/
    └── snake-draft/
        ├── index.tsx         # Create or join entry point
        ├── join.tsx          # Enter 4-digit code + name
        ├── lobby.tsx         # Peer lobby — waiting for host
        ├── draft.tsx         # Main draft board
        └── host/
            ├── setup.tsx     # Name draft, add pool items
            └── lobby.tsx     # Host lobby — see joiners, start

games/
└── snake-draft/
    ├── types.ts              # DraftState, Player, Pick, message types
    ├── logic.ts              # Snake sequence builder, pick validation
    └── store.ts              # Zustand store

modules/
├── peer/usePeer.ts           # expo-nearby-connections abstraction
├── theme/tokens.ts           # dlite design token wrapper
└── utils/animations.ts       # MOTION_TOKENS, spring presets, stagger helpers

components/
└── AnimatedPressable.tsx     # Press-scale animation wrapper
```

---

## Architecture

**Host-authoritative state.** All actions flow peer → host → broadcast. The host is the single source of truth. Every broadcast carries a version number; stale messages are dropped.

**P2P connection.** The host advertises as `LMHOST:<code>:<name>`. Peers discover nearby hosts, filter by the 4-digit code, and connect. No server, no internet.

**Message protocol:**

```
Peer → Host   JOIN_REQUEST | MAKE_PICK | MOVE_PICK | REMOVE_PICK
Host → Peers  JOIN_ACCEPTED | JOIN_REJECTED | STATE_UPDATE
```

---

## Build & Deploy

```bash
# Local simulator — build + install + launch
npm run ios

# TestFlight (internal preview)
npm run build:preview

# App Store
npm run build:prod
npm run submit
```

---

## Tech Stack

| Concern | Package |
|---|---|
| Framework | Expo SDK 56 (dev build) |
| Navigation | Expo Router |
| State | Zustand |
| Animations | moti + react-native-reanimated v4 |
| P2P networking | expo-nearby-connections v1.1.0 |
| Design tokens | style-dictionary-dlite-tokens |
| Language | TypeScript |

---

## Adding a New Game

1. Add `games/<game-name>/` with its own `types.ts`, `logic.ts`, `store.ts`
2. Add screens under `app/(games)/<game-name>/`
3. Register it in the catalog on `app/index.tsx`

The peer networking layer (`modules/peer/usePeer.ts`) is game-agnostic — it only sends and receives JSON.
