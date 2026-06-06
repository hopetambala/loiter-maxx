import { router } from 'expo-router'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { usePeerClient } from '@/modules/peer/usePeer'
import { useDraftStore } from '@/games/snake-draft/store'
import type { HostBroadcast } from '@/games/snake-draft/types'

const t = getTokens('light')

export default function PeerLobbyScreen() {
  const { draft, applyRemoteState } = useDraftStore()
  const { setOnMessage } = usePeerClient('', { discover: false })

  useEffect(() => {
    setOnMessage((msg) => {
      const broadcast = msg as HostBroadcast
      if (broadcast.type === 'STATE_UPDATE') {
        applyRemoteState(broadcast.state)
        if (broadcast.state.status === 'drafting') {
          router.replace('/(games)/snake-draft/draft')
        }
      }
    })
  }, [setOnMessage, applyRemoteState])

  if (!draft) return null

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.heading}>Lobby</Text>
        <Text style={styles.draftName}>{draft.name}</Text>
        <Text style={styles.waiting}>Waiting for host to start the draft…</Text>

        <Text style={styles.sectionLabel}>Players ({draft.players.length})</Text>
        <AnimatePresence>
          {draft.players.map((player, i) => (
            <motion.div
              key={player.id}
              initial={{ opacity: MOTION_TOKENS.opacity.entrance, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                ...getSpringForComponent('LIST_ITEM'),
                delay: i * getStaggerDelay(draft.players.length),
              }}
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
            </motion.div>
          ))}
        </AnimatePresence>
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
    fontSize: 28,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.sm,
  },
  draftName: {
    fontSize: 18,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.lg,
  },
  waiting: {
    fontSize: 14,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.xl,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  playerAvatarText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: 16 },
  playerName: { fontSize: 16, color: t.semantic.color.text.primary },
})
