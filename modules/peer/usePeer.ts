import {
  acceptConnection,
  disconnect,
  onConnected,
  onDisconnected,
  onInvitationReceived,
  onPeerFound,
  onPeerLost,
  onTextReceived,
  rejectConnection,
  requestConnection,
  sendText,
  startAdvertise,
  startDiscovery,
  stopAdvertise,
  stopDiscovery,
} from 'expo-nearby-connections'
import * as Haptics from 'expo-haptics'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDraftStore } from '@/games/snake-draft/store'

export type PeerMessage = { type: string; [key: string]: unknown }

export interface DiscoveredHost {
  peerId: string
  displayName: string
  draftCode: string
}

/** Encodes host name so peers can parse the draft code. */
export const encodeHostName = (displayName: string, draftCode: string) =>
  `LMHOST:${draftCode}:${displayName}`

/** Returns null if the name is not a Loiter Maxx host advertisement. */
export const parseHostName = (
  rawName: string
): { draftCode: string; displayName: string } | null => {
  if (!rawName.startsWith('LMHOST:')) return null
  const parts = rawName.split(':')
  if (parts.length < 3) return null
  return { draftCode: parts[1], displayName: parts.slice(2).join(':') }
}

const noop = () => {}
const noopBroadcast = (_msg: PeerMessage) => {}
const noopSendTo = (_peerId: string, _msg: PeerMessage) => {}
const noopSetHandler = (_handler: unknown) => {}
const noopDisconnect = (_peerId?: string) => {}

// ─── Host hook ────────────────────────────────────────────────────────────────

/**
 * Manages advertising and receiving messages as the host.
 *
 * Pass `advertise: false` on the draft board — the draft has already started,
 * all players are connected, and re-advertising would interfere with the lobby
 * screen's cleanup cycle.
 */
export function useHostPeer(
  draftCode: string,
  hostDisplayName: string,
  { advertise = true }: { advertise?: boolean } = {}
) {
  const [connectedPeerIds, setConnectedPeerIds] = useState<string[]>([])
  const onMessageRef = useRef<((msg: PeerMessage, fromPeerId: string) => void) | null>(null)

  useEffect(() => {
    if (!advertise || !draftCode || !hostDisplayName) return

    const advertiseName = encodeHostName(hostDisplayName, draftCode)
    startAdvertise(advertiseName)

    const unsubs = [
      onInvitationReceived(({ peerId }) => acceptConnection(peerId)),
      onConnected(({ peerId }) =>
        setConnectedPeerIds((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]))
      ),
      onDisconnected(({ peerId }) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        setConnectedPeerIds((prev) => prev.filter((id) => id !== peerId))
        useDraftStore.getState().markPlayerDisconnected(peerId)
      }),
      onTextReceived(({ peerId, text }) => {
        try {
          const msg = JSON.parse(text) as PeerMessage
          onMessageRef.current?.(msg, peerId)
        } catch {
          // ignore malformed messages
        }
      }),
    ]

    return () => {
      unsubs.forEach((unsub) => unsub())
      stopAdvertise()
    }
  }, [draftCode, hostDisplayName, advertise])

  // When not advertising, still wire up message receiving so draft board
  // can handle incoming peer actions after the lobby has handed off.
  useEffect(() => {
    if (advertise) return
    const unsubs = [
      onConnected(({ peerId }) =>
        setConnectedPeerIds((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]))
      ),
      onDisconnected(({ peerId }) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        setConnectedPeerIds((prev) => prev.filter((id) => id !== peerId))
        useDraftStore.getState().markPlayerDisconnected(peerId)
      }),
      onTextReceived(({ peerId, text }) => {
        try {
          const msg = JSON.parse(text) as PeerMessage
          onMessageRef.current?.(msg, peerId)
        } catch {
          // ignore malformed messages
        }
      }),
    ]
    return () => unsubs.forEach((unsub) => unsub())
  }, [advertise])

  const broadcast = useCallback(
    (msg: PeerMessage) => {
      const text = JSON.stringify(msg)
      connectedPeerIds.forEach((peerId) => sendText(peerId, text))
    },
    [connectedPeerIds]
  )

  const sendTo = useCallback((peerId: string, msg: PeerMessage) => {
    sendText(peerId, JSON.stringify(msg))
  }, [])

  const setOnMessage = useCallback(
    (handler: (msg: PeerMessage, fromPeerId: string) => void) => {
      onMessageRef.current = handler
    },
    []
  )

  const disconnectPeer = useCallback((peerId?: string) => disconnect(peerId), [])

  return { connectedPeerIds, broadcast, sendTo, setOnMessage, disconnectPeer }
}

// ─── Peer hook ────────────────────────────────────────────────────────────────

/**
 * Manages discovery and communication as a non-host player.
 *
 * Pass `discover: false` on the draft board — discovery is only needed on the
 * join screen. On the draft board we just need to send/receive messages.
 */
export function usePeerClient(
  myDisplayName: string,
  { discover = true }: { discover?: boolean } = {}
) {
  const [discoveredHosts, setDiscoveredHosts] = useState<DiscoveredHost[]>([])
  const [connectedHostId, setConnectedHostId] = useState<string | null>(null)
  const onMessageRef = useRef<((msg: PeerMessage) => void) | null>(null)

  useEffect(() => {
    if (!discover || !myDisplayName) return

    startDiscovery(myDisplayName)

    const unsubs = [
      onPeerFound(({ peerId, name }) => {
        const parsed = parseHostName(name)
        if (!parsed) return
        setDiscoveredHosts((prev) => {
          if (prev.some((h) => h.peerId === peerId)) return prev
          return [...prev, { peerId, ...parsed }]
        })
      }),
      onPeerLost(({ peerId }) =>
        setDiscoveredHosts((prev) => prev.filter((h) => h.peerId !== peerId))
      ),
      onConnected(({ peerId }) => setConnectedHostId(peerId)),
      onDisconnected(() => setConnectedHostId(null)),
      onTextReceived(({ text }) => {
        try {
          const msg = JSON.parse(text) as PeerMessage
          onMessageRef.current?.(msg)
        } catch {
          // ignore malformed messages
        }
      }),
    ]

    return () => {
      unsubs.forEach((unsub) => unsub())
      stopDiscovery()
    }
  }, [myDisplayName, discover])

  // When not discovering, still wire up message receiving for the draft board.
  useEffect(() => {
    if (discover) return
    const unsubs = [
      onConnected(({ peerId }) => setConnectedHostId(peerId)),
      onDisconnected(() => setConnectedHostId(null)),
      onTextReceived(({ text }) => {
        try {
          const msg = JSON.parse(text) as PeerMessage
          onMessageRef.current?.(msg)
        } catch {
          // ignore malformed messages
        }
      }),
    ]
    return () => unsubs.forEach((unsub) => unsub())
  }, [discover])

  const connectToHost = useCallback((peerId: string) => requestConnection(peerId), [])

  const rejectHost = useCallback((peerId: string) => rejectConnection(peerId), [])

  const sendToHost = useCallback(
    (msg: PeerMessage) => {
      if (!connectedHostId) return
      sendText(connectedHostId, JSON.stringify(msg))
    },
    [connectedHostId]
  )

  const setOnMessage = useCallback((handler: (msg: PeerMessage) => void) => {
    onMessageRef.current = handler
  }, [])

  const leave = useCallback(() => disconnect(), [])

  return {
    discoveredHosts,
    connectedHostId,
    connectToHost,
    rejectHost,
    sendToHost,
    setOnMessage,
    leave,
  }
}
