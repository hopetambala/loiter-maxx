import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { usePeerClient } from '@/modules/peer/usePeer'
import { useDraftStore } from '@/games/snake-draft/store'
import type { HostBroadcast } from '@/games/snake-draft/types'

const t = getTokens('light')

export default function JoinScreen() {
  const [myName, setMyName] = useState('')
  const [code, setCode] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [pendingJoinName, setPendingJoinName] = useState<string | null>(null)

  const { setJoinedAsPeer } = useDraftStore()
  const { discoveredHosts, connectedHostId, connectToHost, sendToHost, setOnMessage, leave } =
    usePeerClient(myName || 'Player')

  const matchingHosts = discoveredHosts.filter((h) => h.draftCode === code)

  // Wire up the message handler once so it survives re-renders.
  useEffect(() => {
    setOnMessage((msg) => {
      const broadcast = msg as HostBroadcast
      if (broadcast.type === 'JOIN_ACCEPTED') {
        setJoinedAsPeer(broadcast.playerId, broadcast.state)
        router.replace('/(games)/snake-draft/lobby')
      } else if (broadcast.type === 'STATE_UPDATE') {
        useDraftStore.getState().applyRemoteState(broadcast.state)
      } else if (broadcast.type === 'JOIN_REJECTED') {
        setConnecting(false)
        setPendingJoinName(null)
      }
    })
  }, [setOnMessage, setJoinedAsPeer])

  // Send JOIN_REQUEST only after the physical connection is established.
  useEffect(() => {
    if (connectedHostId && pendingJoinName) {
      sendToHost({ type: 'JOIN_REQUEST', playerName: pendingJoinName })
      setPendingJoinName(null)
    }
  }, [connectedHostId, pendingJoinName, sendToHost])

  const handleConnect = (hostPeerId: string) => {
    if (!myName.trim() || connecting) return
    setConnecting(true)
    setPendingJoinName(myName.trim())
    connectToHost(hostPeerId)
  }

  const handleBack = () => {
    leave()
    router.back()
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={handleBack} style={styles.backRow}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.heading}>Join Draft</Text>

          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={myName}
            onChangeText={setMyName}
            placeholder="e.g. Jordan"
            placeholderTextColor={t.semantic.color.text.tertiary}
            editable={!connecting}
          />

          <Text style={styles.label}>4-digit code</Text>
          <TextInput
            style={[styles.input, styles.codeInput]}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 4))}
            placeholder="1234"
            placeholderTextColor={t.semantic.color.text.tertiary}
            keyboardType="number-pad"
            maxLength={4}
            editable={!connecting}
          />

          {code.length === 4 && myName.trim().length > 0 && (
            <View>
              {connecting ? (
                <Text style={styles.searching}>Connecting…</Text>
              ) : matchingHosts.length === 0 ? (
                <Text style={styles.searching}>
                  Searching for nearby draft with code {code}…
                </Text>
              ) : (
                <>
                  <Text style={styles.foundLabel}>Found nearby</Text>
                  {matchingHosts.map((host, i) => {
                    const { damping, stiffness, mass } = getSpringForComponent('CARD')
                    return (
                      <Animated.View
                        key={host.peerId}
                        entering={FadeInDown
                          .delay(i * getStaggerDelay(matchingHosts.length))
                          .springify()
                          .damping(damping)
                          .stiffness(stiffness)
                          .mass(mass)}
                      >
                        <TouchableOpacity
                          style={styles.hostCard}
                          onPress={() => handleConnect(host.peerId)}
                        >
                          <Text style={styles.hostName}>{host.displayName}'s draft</Text>
                          <Text style={styles.hostJoin}>Tap to join →</Text>
                        </TouchableOpacity>
                      </Animated.View>
                    )
                  })}
                </>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.semantic.color.surface.base },
  scroll: { paddingHorizontal: t.semantic.spacing.lg, paddingBottom: t.semantic.spacing.xxl },
  backRow: { paddingTop: t.semantic.spacing.md, marginBottom: t.semantic.spacing.lg },
  back: { color: t.semantic.color.action.primary, fontSize: 16 },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xl,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xs,
    marginTop: t.semantic.spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    color: t.semantic.color.text.primary,
    fontSize: 16,
    marginBottom: t.semantic.spacing.sm,
  },
  codeInput: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: t.semantic.spacing.xl,
  },
  searching: {
    fontSize: 14,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
    marginTop: t.semantic.spacing.lg,
  },
  foundLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: t.semantic.spacing.sm,
  },
  hostCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.sm,
  },
  hostName: {
    fontSize: 18,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  hostJoin: { fontSize: 14, color: t.semantic.color.action.primary },
})
