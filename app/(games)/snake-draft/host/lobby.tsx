import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { SlideInLeft, SlideOutLeft } from 'react-native-reanimated'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { useHostPeer } from '@/modules/peer/usePeer'
import { useDraftStore, handlePeerAction, makeJoinAccepted, makeStateUpdate } from '@/games/snake-draft/store'
import type { PeerAction } from '@/games/snake-draft/types'
import AnimatedPressable from '@/components/AnimatedPressable'

const t = getTokens('light')

export default function HostLobbyScreen() {
  const { draft, startDraft } = useDraftStore()
  const { connectedPeerIds, broadcast, sendTo, setOnMessage } = useHostPeer(
    draft?.code ?? '',
    draft?.players[0]?.name ?? 'Host'
  )
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    setOnMessage((msg, fromPeerId) => {
      const action = msg as PeerAction
      if (action.type === 'JOIN_REQUEST') {
        const updatedState = handlePeerAction(action, fromPeerId)
        if (!updatedState) return
        const player = updatedState.players.find((p) => p.peerId === fromPeerId)
        if (player) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          sendTo(fromPeerId, makeJoinAccepted(player.id, updatedState))
          broadcast(makeStateUpdate(updatedState))
        }
      }
    })
  }, [setOnMessage, sendTo, broadcast])

  const handleStartDraft = async () => {
    if (starting) return
    setStarting(true)
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    await new Promise((r) => setTimeout(r, 300))
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    await new Promise((r) => setTimeout(r, 300))
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
    startDraft()
    const updated = useDraftStore.getState().draft
    if (updated) broadcast(makeStateUpdate(updated))
    router.replace('/(games)/snake-draft/draft')
  }

  const [copied, setCopied] = useState(false)

  const handleCopyCode = async () => {
    if (!draft) return
    await Clipboard.setStringAsync(draft.code)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const canStart = (draft?.players.length ?? 0) >= 2

  if (!draft) return null

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.heading}>The Lobby</Text>
        <Text style={styles.subheading}>{draft.name}</Text>

        {/* Draft code — tap to copy */}
        <TouchableOpacity
          style={styles.codeCard}
          onPress={handleCopyCode}
          activeOpacity={MOTION_TOKENS.opacity.interactive}
        >
          <Text style={styles.codeLabel}>Share this code</Text>
          <Text style={styles.code}>{draft.code}</Text>
          <Text style={styles.codeHint}>{copied ? '✓ Copied!' : 'Tap to copy'}</Text>
        </TouchableOpacity>

        {/* Draft info */}
        <Text style={styles.draftName}>{draft.name}</Text>
        <Text style={styles.draftMeta}>
          {draft.positions.length} positions · {draft.mode === 'pool' ? 'shared pool' : 'free text'}
        </Text>

        {/* Players */}
        <Text style={styles.sectionLabel}>Players ({draft.players.length})</Text>
        {draft.players.map((player, i) => {
          const { damping, stiffness, mass } = getSpringForComponent('LIST_ITEM')
          return (
            <Animated.View
              key={player.id}
              entering={SlideInLeft
                .delay(i * getStaggerDelay(draft.players.length))
                .springify()
                .damping(damping)
                .stiffness(stiffness)
                .mass(mass)}
              exiting={SlideOutLeft.springify().damping(damping).stiffness(stiffness)}
            >
              <View style={styles.playerRow}>
                <View style={styles.playerAvatar}>
                  <Text style={styles.playerAvatarText}>{player.name.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.playerName}>
                  {player.name}
                  {player.isHost ? ' (you)' : ''}
                </Text>
              </View>
            </Animated.View>
          )
        })}

        {connectedPeerIds.length === 0 && draft.players.length === 1 && (
          <Text style={styles.waiting}>👀 Waiting for the crew — share the code and they'll show up</Text>
        )}

        {/* Start button */}
        <View style={styles.startBtnWrapper}>
          <AnimatedPressable
            style={[styles.startBtn, (!canStart || starting) && styles.startBtnDisabled]}
            onPress={handleStartDraft}
            disabled={!canStart || starting}
          >
            <Text style={styles.startBtnText}>{starting ? 'Draft starting...' : 'Start Draft'}</Text>
          </AnimatedPressable>

          {!canStart && !starting && (
            <Text style={styles.startHint}>Need at least 2 players to start</Text>
          )}
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.semantic.color.surface.base },
  container: {
    flex: 1,
    paddingHorizontal: t.semantic.spacing.lg,
    paddingTop: t.semantic.spacing.md,
  },
  heading: {
    fontSize: t.semantic.typography.size['2xl'],
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  subheading: {
    fontSize: t.semantic.typography.size['md-lg'],
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.lg,
  },
  codeCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    alignItems: 'center',
    marginBottom: t.semantic.spacing.lg,
  },
  codeLabel: {
    fontSize: t.semantic.typography.size.xs,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wider,
    marginBottom: t.semantic.spacing.sm,
  },
  code: {
    fontSize: t.semantic.typography.size['5xl'],
    fontWeight: '800',
    color: t.semantic.color.action.primary,
    letterSpacing: t.semantic.typography.letterSpacing.code,
    marginBottom: t.semantic.spacing.sm,
  },
  codeHint: { fontSize: t.semantic.typography.size.xs, color: t.semantic.color.text.tertiary },
  draftName: {
    fontSize: t.semantic.typography.size.lg,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  draftMeta: {
    fontSize: t.semantic.typography.size.xs,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.lg,
  },
  sectionLabel: {
    fontSize: t.semantic.typography.size.xs,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wide,
    marginBottom: t.semantic.spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.semantic.spacing.sm,
    marginBottom: t.semantic.spacing.sm,
  },
  playerAvatar: {
    width: 36,
    height: 36,
    borderRadius: t.semantic.borderRadius.full,
    backgroundColor: t.semantic.color.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerAvatarText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: t.semantic.typography.size.base },
  playerName: { fontSize: t.semantic.typography.size.base, color: t.semantic.color.text.primary },
  waiting: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
    marginTop: t.semantic.spacing.lg,
  },
  startBtnWrapper: { marginTop: 'auto', paddingBottom: t.semantic.spacing.md },
  startBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
    marginBottom: t.semantic.spacing.sm,
  },
  startBtnDisabled: { opacity: MOTION_TOKENS.opacity.disabled },
  startBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: t.semantic.typography.size.base },
  startHint: {
    fontSize: t.semantic.typography.size.xs,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
  },
})
