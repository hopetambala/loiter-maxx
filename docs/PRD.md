# Loiter Maxx — Product Requirements Document

**Version:** 1.0  
**Date:** 2026-06-09  
**Status:** Approved for implementation

---

## 1. Product Overview

Loiter Maxx is an iOS app for groups of people physically in the same room. It provides local-multiplayer games that run over Bluetooth/WiFi — no internet account required. Players join games by being nearby, not by signing in.

The first (and v1-complete) game is **Snake Draft**: a classic fantasy-sports style snake-order pick draft that works completely offline between devices in the same room.

**Bundle ID:** `com.loitermaxx.app`  
**Target platform:** iOS only (iPhone, portrait)  
**Distribution:** App Store public release

---

## 2. Users

| Persona | Description |
|---|---|
| **Host** | Sets up the draft, chooses the format (online or pass-and-play), manages the lobby, starts the draft. Always owns one device. |
| **Peer (online)** | Joins via nearby discovery using a 4-digit code. Has their own device. |
| **Peer (pass-and-play)** | Shares the host's device with other players. Their name is entered by the host upfront; they receive the phone on their turn. |

---

## 3. User Stories

### 3.1 Home Screen
- As a user, I want to see my recent drafts at the top of the home screen so I can quickly review results from the last session.
- As a user, I want to tap a recent draft to view its results.
- As a user, I want to start a new Snake Draft from the home screen.

### 3.2 Online Multiplayer (existing flow)
- As a host, I want to create a draft with a name, set up positions, choose free-text or pool mode, and get a shareable 4-digit code.
- As a peer, I want to enter the code and join the host's lobby automatically via nearby discovery.
- As a host, I want to start the draft once enough players have joined.
- As any player, I want to see the draft board with all positions, the snake order strip, and a clear indicator of whose turn it is.
- As the current picker, I want to tap a position and make my pick.
- As a non-current picker, I want a clear soft warning that it's not my turn — but I am not hard-blocked.
- As any player, I want to move or remove my own existing picks.
- As any player who drops connection mid-draft, I want to re-enter the code and rejoin — my slot and past picks are preserved.

### 3.3 Pass-and-Play (new)
- As a host, I want to set up a draft for pass-and-play: enter all player names upfront, then draft on one device.
- As the current picker in pass-and-play, I want to see a "hand off" prompt clearly telling me whose turn it is.
- As any player in pass-and-play, I want the phone passed to me when it's my turn, and to pick in privacy (other players' boards not visible without their turn).

### 3.4 Draft Results (new)
- As any participant, I want to see the full draft board when the draft completes (all positions, all pickers, all values).
- As any participant, I want to see a per-player summary — my picks grouped together.
- As any participant, I want to replay the draft in snake order — an animated pick-by-pick replay.
- As any participant, I want to share a text summary of results via the iOS share sheet.

---

## 4. Feature Requirements

### F1 — Home Screen: Session History

**Priority:** P1  
**State:** Not built

| # | Requirement |
|---|---|
| F1.1 | The home screen shows the 3 most recent completed drafts above the game card list. |
| F1.2 | Each history entry shows: draft name, date, player count, number of positions. |
| F1.3 | Tapping a history entry navigates to the Results screen for that draft (read-only). |
| F1.4 | If no history exists, the history section is hidden — only the game card shows. |
| F1.5 | Draft history is persisted locally (survives app kill/relaunch). |
| F1.6 | History is ordered by completion time, newest first. |

---

### F2 — Online Multiplayer: Reconnect / Rejoin

**Priority:** P1  
**State:** Not built

| # | Requirement |
|---|---|
| F2.1 | When a peer disconnects mid-draft, the host retains their player slot (name, picks, snake position). |
| F2.2 | The host broadcasts a `PLAYER_DISCONNECTED` state update so remaining peers see the player marked as "away." |
| F2.3 | A disconnected player can re-enter the same 4-digit code on the join screen and rejoin. |
| F2.4 | On JOIN_REQUEST, if a player with the same name already exists in the draft, the host re-associates that player slot with the new peerId (no duplicate created). |
| F2.5 | On successful rejoin, the host sends the full current state to the reconnecting peer. |
| F2.6 | If it was the disconnected player's turn when they rejoined, their turn resumes normally. |
| F2.7 | A player slot is never permanently removed while the draft is in "drafting" status. |

---

### F3 — Online Multiplayer: Turn Enforcement (soft)

**Priority:** P1  
**State:** Partially built (TurnBadge exists, no submission guard)

| # | Requirement |
|---|---|
| F3.1 | A prominent banner shows the current picker's name at all times during the draft. |
| F3.2 | When it is NOT a player's turn, tapping a position shows a brief toast/hint: "It's [Name]'s turn." |
| F3.3 | The pick submission button/action is disabled (visually and functionally) when it is not the local player's turn. |
| F3.4 | The current picker's avatar is highlighted in the snake order strip. |
| F3.5 | These rules do NOT apply to move/remove actions on existing picks — players can reorder their own picks anytime. |

---

### F4 — Pass-and-Play Mode

**Priority:** P1  
**State:** Not built

| # | Requirement |
|---|---|
| F4.1 | On the host setup screen, a mode toggle lets the user choose "Online" or "Pass-and-Play." |
| F4.2 | In pass-and-play mode, the lobby/join networking screens are skipped entirely. |
| F4.3 | The host enters all player names (2–8) in a list before starting. |
| F4.4 | The draft board in pass-and-play shows a "hand-off screen" between picks: full screen prompt with the next picker's name and a "I'm ready" button before revealing the board. |
| F4.5 | All snake draft logic (positions, pool/free-text, snake order) applies identically to pass-and-play. |
| F4.6 | Draft results from pass-and-play are saved to session history like online drafts. |
| F4.7 | No networking (expo-nearby-connections) is used in pass-and-play mode. |

---

### F5 — Draft Results Screen

**Priority:** P1  
**State:** Not built

| # | Requirement |
|---|---|
| F5.1 | After the draft completes (status: 'complete'), all players are navigated to a Results screen. |
| F5.2 | The Results screen has three tab views: **Full Board**, **By Player**, **Replay**. |
| F5.3 | **Full Board**: Shows all positions in order with the pick value and the name of who picked it. |
| F5.4 | **By Player**: A section per player showing their picks. Players shown in their draft order (first overall pick first). |
| F5.5 | **Replay**: Animated pick-by-pick playback showing each pick in the order it was made. Tapping play/pause controls it. Each pick card animates in using the MOTION system. |
| F5.6 | A **Share** button triggers the iOS share sheet with a formatted plain-text summary of all picks. |
| F5.7 | Share text format: header line (draft name, date), then each pick in snake order: `Round X · [Position]: [Value] (Picked by [Name])`. |
| F5.8 | The Results screen is accessible from session history (read-only, no share for old results... actually yes, share is available). |
| F5.9 | A "New Draft" button from Results navigates back to the Snake Draft entry screen. |

---

### F6 — Development Build (not a user feature — required infra)

**Priority:** P0  
**State:** Not configured

| # | Requirement |
|---|---|
| F6.1 | `expo-dev-client` is installed and configured as a plugin in `app.json`. |
| F6.2 | `eas.json` is configured with `development`, `preview`, and `production` build profiles. |
| F6.3 | The app builds and runs via `expo run:ios` on a physical device and simulator. |
| F6.4 | `expo-nearby-connections` native module loads successfully (NitroModules error resolved). |

---

## 5. Out of Scope for v1

- Android support
- Internet-based multiplayer (server, accounts, matchmaking)
- Push notifications
- In-app purchases or monetization
- Any game other than Snake Draft
- Dark mode (deferred — dlite tokens are wired for it, but light-only for v1 launch)
- Draft spectator mode (watching without participating)

---

## 6. Acceptance Criteria Summary

The app is shippable to the App Store when:

1. A development build runs on a physical iOS device without NitroModules errors.
2. An online multiplayer snake draft can be completed end-to-end: host creates → peers join → draft runs → results shown.
3. A disconnected peer can rejoin a draft in progress and resume their turn.
4. A pass-and-play draft can be completed on a single device.
5. Draft results show all three views (Full Board, By Player, Replay) and the share sheet works.
6. Completed drafts appear in the home screen history on next app open.
7. The soft turn warning is visible and the pick action is blocked when it's not your turn.
8. The app passes App Store Review guidelines for Bluetooth/LocalNetwork usage descriptions.
