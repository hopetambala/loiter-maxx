import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { SlideInLeft, SlideOutLeft } from 'react-native-reanimated'
import { useEffect, useRef } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { usePeerClient } from '@/modules/peer/usePeer'
import { useDraftStore } from '@/games/snake-draft/store'
import type { HostBroadcast } from '@/games/snake-draft/types'

const t = getTokens('light')

export default function PeerLobbyScreen() {
  const { draft, applyRemoteState } = useDraftStore()
  const { setOnMessage, leave } = usePeerClient('', { discover: false })
  const prevPlayerCount = useRef<number>(draft?.players.length ?? 0)

  useEffect(() => {
    setOnMessage((msg) => {
      const broadcast = msg as HostBroadcast
      if (broadcast.type === 'STATE_UPDATE') {
        const incoming = broadcast.state
        if (incoming.players.length > prevPlayerCount.current) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        }
        prevPlayerCount.current = incoming.players.length
        applyRemoteState(incoming)
        if (incoming.status === 'drafting') {
          router.replace('/(games)/snake-draft/draft')
        }
      }
    })
  }, [setOnMessage, applyRemoteState])

  const handleBack = () => {
    leave()
    router.back()
  }

  if (!draft) return null

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.backRow} onPress={handleBack}>
          <Text style={styles.back}>← Leave</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Lobby</Text>
        <Text style={styles.draftName}>{draft.name}</Text>
        <Text style={styles.waiting}>Waiting for host to start the draft…</Text>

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
                  <Text style={styles.playerAvatarText}>
                    {player.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.playerName}>
                  {player.name}
                  {player.isHost ? ' (host)' : ''}
                </Text>
              </View>
            </Animated.View>
          )
        })}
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
  backRow: { marginBottom: t.semantic.spacing.sm },
  back: { color: t.semantic.color.feedback.danger, fontSize: t.semantic.typography.size.base, fontWeight: '500' },
  heading: {
    fontSize: t.semantic.typography.size['2xl'],
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.sm,
  },
  draftName: {
    fontSize: t.semantic.typography.size.lg,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.lg,
  },
  waiting: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.xl,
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
})
