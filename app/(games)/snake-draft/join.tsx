import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useEffect, useRef, useState } from 'react'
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { setJoinedAsPeer } = useDraftStore()
  const { discoveredHosts, connectedHostId, connectToHost, sendToHost, setOnMessage, leave } =
    usePeerClient(myName || 'Player')

  const matchingHosts = discoveredHosts.filter((h) => h.draftCode === code)

  // Wire up the message handler once so it survives re-renders.
  useEffect(() => {
    setOnMessage((msg) => {
      const broadcast = msg as HostBroadcast
      if (broadcast.type === 'JOIN_ACCEPTED') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current)
        setJoinedAsPeer(broadcast.playerId, broadcast.state)
        router.replace('/(games)/snake-draft/lobby')
      } else if (broadcast.type === 'STATE_UPDATE') {
        useDraftStore.getState().applyRemoteState(broadcast.state)
      } else if (broadcast.type === 'JOIN_REJECTED') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
        if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current)
        setConnecting(false)
        setPendingJoinName(null)
        setErrorMessage("Couldn't get in — the host may have closed the lobby.")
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setConnecting(true)
    setErrorMessage(null)
    setPendingJoinName(myName.trim())
    connectToHost(hostPeerId)
    if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current)
    connectTimeoutRef.current = setTimeout(() => {
      setConnecting((stillConnecting) => {
        if (stillConnecting) {
          setErrorMessage("Couldn't connect — is someone nearby?")
          setPendingJoinName(null)
          return false
        }
        return stillConnecting
      })
    }, 10000)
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
          <Animated.View entering={(() => { const { damping, stiffness, mass } = getSpringForComponent('NAVIGATION'); return FadeInDown.springify().damping(damping).stiffness(stiffness).mass(mass) })()}>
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

          {errorMessage && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}

          {code.length === 4 && myName.trim().length > 0 && (
            <View>
              {connecting ? (
                <Text style={styles.searching}>Getting you in…</Text>
              ) : matchingHosts.length === 0 ? (
                <Text style={styles.searching}>
                  Hunting for a nearby draft with code {code}…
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
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.semantic.color.surface.base },
  scroll: { paddingHorizontal: t.semantic.spacing.lg, paddingBottom: t.semantic.spacing.xxl },
  backRow: { paddingTop: t.semantic.spacing.md, marginBottom: t.semantic.spacing.lg },
  back: { color: t.semantic.color.action.primary, fontSize: t.semantic.typography.size.base },
  heading: {
    fontSize: t.semantic.typography.size['2xl'],
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xl,
  },
  label: {
    fontSize: t.semantic.typography.size.xs,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xs,
    marginTop: t.semantic.spacing.md,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wide,
  },
  input: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    color: t.semantic.color.text.primary,
    fontSize: t.semantic.typography.size.base,
    marginBottom: t.semantic.spacing.sm,
  },
  codeInput: {
    fontSize: t.semantic.typography.size['2xl'],
    fontWeight: '700',
    letterSpacing: t.semantic.typography.letterSpacing.code,
    textAlign: 'center',
    marginBottom: t.semantic.spacing.xl,
  },
  searching: {
    fontSize: t.semantic.typography.size.md,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
    marginTop: t.semantic.spacing.lg,
  },
  foundLabel: {
    fontSize: t.semantic.typography.size.xs,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wide,
    marginBottom: t.semantic.spacing.sm,
  },
  hostCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.sm,
  },
  hostName: {
    fontSize: t.semantic.typography.size.lg,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  hostJoin: { fontSize: t.semantic.typography.size.md, color: t.semantic.color.action.primary },
  errorText: {
    fontSize: t.semantic.typography.size.md,
    color: t.semantic.color.feedback.danger,
    textAlign: 'center',
    marginTop: t.semantic.spacing.md,
    marginBottom: t.semantic.spacing.sm,
    paddingHorizontal: t.semantic.spacing.sm,
  },
})
