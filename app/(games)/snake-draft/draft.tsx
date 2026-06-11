import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  FadeIn,
  FadeOut,
  FadeInDown,
} from 'react-native-reanimated'
import { useEffect, useRef, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { useHostPeer, usePeerClient } from '@/modules/peer/usePeer'
import {
  useDraftStore,
  handlePeerAction,
  makeStateUpdate,
} from '@/games/snake-draft/store'
import { currentPicker } from '@/games/snake-draft/logic'
import { saveDraftToHistory } from '@/modules/storage/draftHistory'
import type { HostBroadcast, PeerAction, Position } from '@/games/snake-draft/types'
import AnimatedPressable from '@/components/AnimatedPressable'

const t = getTokens('light')

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message }: { message: string }) {
  const opacity = useSharedValue(0)
  const opStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  useEffect(() => {
    opacity.value = withTiming(1, { duration: MOTION_TOKENS.duration.quick })
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: MOTION_TOKENS.duration.quick })
    }, MOTION_TOKENS.duration.slow * 2)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Animated.View style={[styles.toast, opStyle]}>
      <Text style={styles.toastText}>{message}</Text>
    </Animated.View>
  )
}

// ─── Pick Modal ───────────────────────────────────────────────────────────────

interface PickModalProps {
  position: Position
  existingValue?: string
  pool: string[]
  availablePool: string[]
  mode: 'free-text' | 'pool'
  onPick: (value: string) => void
  onMove: () => void
  onRemove: () => void
  onClose: () => void
  isFilled: boolean
  isMyTurn: boolean
  onNotMyTurn: () => void
}

function PickModal({
  position, existingValue, availablePool, mode,
  onPick, onMove, onRemove, onClose, isFilled, isMyTurn, onNotMyTurn,
}: PickModalProps) {
  const [text, setText] = useState('')
  const slideY = useSharedValue(300)
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slideY.value }] }))

  useEffect(() => {
    slideY.value = withSpring(0, MOTION_TOKENS.spring.smooth)
  }, [])

  const handlePick = (value: string) => {
    if (!isMyTurn) { onNotMyTurn(); return }
    onPick(value)
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={[styles.modalSheet, slideStyle]}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{position.name}</Text>

          {!isMyTurn && !isFilled && (
            <View style={styles.notYourTurnBanner}>
              <Text style={styles.notYourTurnText}>Hold up — it's {currentPickerName ? `${currentPickerName}'s` : "someone else's"} pick.</Text>
            </View>
          )}

          {isFilled ? (
            <>
              <Text style={styles.modalCurrentPick}>{existingValue}</Text>
              <TouchableOpacity style={styles.modalAction} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onMove() }}>
                <Text style={styles.modalActionText}>Move to another position</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalAction, styles.modalActionDanger]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); onRemove() }}
              >
                <Text style={styles.modalActionDangerText}>Remove pick</Text>
              </TouchableOpacity>
            </>
          ) : mode === 'pool' ? (
            availablePool.length === 0 ? (
              <Text style={styles.emptyPool}>🫙 That's everyone — pool is empty!</Text>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                {availablePool.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={styles.poolItem}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handlePick(item) }}
                  >
                    <Text style={styles.poolItemText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )
          ) : (
            <View style={styles.freeTextRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={text}
                onChangeText={setText}
                placeholder="Type your pick…"
                placeholderTextColor={t.semantic.color.text.tertiary}
                autoFocus
              />
              <AnimatedPressable
                style={[styles.pickBtn, (!text.trim() || !isMyTurn) && styles.pickBtnDisabled]}
                onPress={() => { if (text.trim()) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handlePick(text.trim()) } }}
                disabled={!text.trim()}
              >
                <Text style={styles.pickBtnText}>Lock It In</Text>
              </AnimatedPressable>
            </View>
          )}

          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Never Mind</Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// ─── Turn Badge ───────────────────────────────────────────────────────────────

function TurnBadge({ isMyTurn, pickerName }: { isMyTurn: boolean; pickerName?: string }) {
  const pulseScale = useSharedValue(1)
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulseScale.value }] }))

  useEffect(() => {
    if (isMyTurn) {
      pulseScale.value = withRepeat(
        withSequence(
          withSpring(MOTION_TOKENS.scale.pulse, MOTION_TOKENS.spring.tight),
          withSpring(1, MOTION_TOKENS.spring.tight)
        ),
        -1,
        false
      )
    } else {
      pulseScale.value = 1
    }
  }, [isMyTurn])

  return (
    <View style={styles.turnBadge}>
      {isMyTurn ? (
        <Animated.View style={pulseStyle}>
          <Text style={styles.myTurnText}>Your turn!</Text>
        </Animated.View>
      ) : (
        <Text style={styles.otherTurnText}>{pickerName}'s turn</Text>
      )}
    </View>
  )
}

// ─── Pass-and-Play Handoff Screen ─────────────────────────────────────────────

function HandoffScreen({ pickerName, onReady }: { pickerName: string; onReady: () => void }) {
  const scale = useSharedValue(0.9)
  const opacity = useSharedValue(0)
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  const opacityStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  useEffect(() => {
    scale.value = withSpring(1, MOTION_TOKENS.spring.smooth)
    opacity.value = withTiming(1, { duration: MOTION_TOKENS.duration.base })
  }, [])

  return (
    <Animated.View style={[styles.handoffOverlay, opacityStyle]}>
      <Animated.View style={[styles.handoffCard, scaleStyle]}>
        <Text style={styles.handoffLabel}>Pass the phone to</Text>
        <Text style={styles.handoffName}>{pickerName}</Text>
        <Text style={styles.handoffHint}>When they're ready, tap below.</Text>
        <AnimatedPressable style={styles.handoffBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onReady() }} springType="snappy">
          <Text style={styles.handoffBtnText}>I'm Ready →</Text>
        </AnimatedPressable>
      </Animated.View>
    </Animated.View>
  )
}

// ─── Main Draft Board ─────────────────────────────────────────────────────────

export default function DraftBoardScreen() {
  const { draft, localPlayerId, isHost, makePick, movePick, removePick } = useDraftStore()
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null)
  const [movingFromId, setMovingFromId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showHandoff, setShowHandoff] = useState(false)
  const [draftComplete, setDraftComplete] = useState(false)
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevPickIndex = useRef<number>(draft?.currentPickIndex ?? 0)

  // Animate the last-picked card: track which positionId was just filled.
  const [justPickedId, setJustPickedId] = useState<string | null>(null)
  const pickScale = useSharedValue(1)
  const pickScaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: pickScale.value }] }))

  const isPassAndPlay = draft?.gameMode === 'pass-and-play'

  const hostPeer = useHostPeer(draft?.code ?? '', draft?.players[0]?.name ?? '', {
    advertise: false,
  })
  const peerClient = usePeerClient(
    draft?.players.find((p) => p.id === localPlayerId)?.name ?? '',
    { discover: false }
  )

  // Wire up online peer messaging.
  useEffect(() => {
    if (isPassAndPlay) return
    if (isHost) {
      hostPeer.setOnMessage((msg, fromPeerId) => {
        const action = msg as PeerAction
        const updated = handlePeerAction(action, fromPeerId)
        if (updated) hostPeer.broadcast(makeStateUpdate(updated))
      })
    } else {
      peerClient.setOnMessage((msg) => {
        const broadcast = msg as HostBroadcast
        if (broadcast.type === 'STATE_UPDATE') {
          useDraftStore.getState().applyRemoteState(broadcast.state)
        }
      })
    }
  }, [isHost, isPassAndPlay])

  // Save to history and navigate to results when draft completes.
  useEffect(() => {
    if (draft?.status === 'complete') {
      saveDraftToHistory(draft).catch(() => {})
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setDraftComplete(true)
      setTimeout(() => {
        router.replace('/(games)/snake-draft/results')
      }, 2500)
    }
  }, [draft?.status])

  // Show handoff screen in pass-and-play when the pick index advances.
  useEffect(() => {
    if (!isPassAndPlay || !draft) return
    if (draft.currentPickIndex !== prevPickIndex.current && draft.status === 'drafting') {
      prevPickIndex.current = draft.currentPickIndex
      setShowHandoff(true)
    }
  }, [draft?.currentPickIndex, isPassAndPlay])

  // Compute isMyTurn above the guard so hooks don't run conditionally.
  const safeCurrentPickerId = draft ? currentPicker(draft) : null
  const isMyTurn = safeCurrentPickerId === localPlayerId

  // Fire haptic when it becomes this player's turn.
  const prevIsMyTurn = useRef<boolean>(false)
  useEffect(() => {
    if (isMyTurn && !prevIsMyTurn.current && draft?.status === 'drafting') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    }
    prevIsMyTurn.current = isMyTurn
  }, [isMyTurn, draft?.status])

  const showToast = (msg: string) => {
    if (toastTimeout.current) clearTimeout(toastTimeout.current)
    setToast(msg)
    toastTimeout.current = setTimeout(() => setToast(null), MOTION_TOKENS.duration.slow * 2)
  }

  if (!draft) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.semantic.spacing.xl }}>
          <Text style={{ fontSize: t.semantic.typography.size.lg, fontWeight: '600', color: t.semantic.color.text.primary, marginBottom: t.semantic.spacing.sm, textAlign: 'center' }}>
            Something went wrong loading the draft.
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: t.semantic.color.surface.raised, borderRadius: t.semantic.borderRadius.lg, paddingVertical: t.semantic.spacing.md, paddingHorizontal: t.semantic.spacing.xl, marginTop: t.semantic.spacing.md }}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); router.back() }}
          >
            <Text style={{ color: t.semantic.color.action.primary, fontWeight: '700', fontSize: t.semantic.typography.size.base }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const currentPickerId = safeCurrentPickerId

  const currentPickerName = draft.players.find((p) => p.id === currentPickerId)?.name

  const pickedValues = new Set(draft.picks.map((p) => p.value))
  const availablePool = draft.pool.filter((item) => !pickedValues.has(item))

  const sendAction = (action: PeerAction) => {
    if (isPassAndPlay) return
    if (isHost) {
      const updated = handlePeerAction(action, 'local')
      if (updated) hostPeer.broadcast(makeStateUpdate(updated))
    } else {
      peerClient.sendToHost(action)
    }
  }

  const handlePositionTap = (position: Position) => {
    if (movingFromId) {
      if (movingFromId !== position.id) {
        const filled = draft.picks.find((p) => p.positionId === position.id)
        if (!filled) {
          sendAction({ type: 'MOVE_PICK', fromPositionId: movingFromId, toPositionId: position.id })
          movePick(movingFromId, position.id)
        }
      }
      setMovingFromId(null)
      return
    }
    setSelectedPosition(position)
  }

  const handlePick = (value: string) => {
    if (!selectedPosition) return
    if (!isMyTurn) {
      showToast(`Sit tight — ${currentPickerName}'s got this one.`)
      setSelectedPosition(null)
      return
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    sendAction({ type: 'MAKE_PICK', positionId: selectedPosition.id, value })
    makePick(selectedPosition.id, value)
    // Trigger scale pop on the just-picked card.
    setJustPickedId(selectedPosition.id)
    pickScale.value = withSequence(
      withSpring(MOTION_TOKENS.scale.pulse, MOTION_TOKENS.spring.tight),
      withSpring(1, MOTION_TOKENS.spring.snappy)
    )
    setSelectedPosition(null)
  }

  const handleMoveStart = () => {
    if (!selectedPosition) return
    setMovingFromId(selectedPosition.id)
    setSelectedPosition(null)
  }

  const handleRemove = () => {
    if (!selectedPosition) return
    sendAction({ type: 'REMOVE_PICK', positionId: selectedPosition.id })
    removePick(selectedPosition.id)
    setSelectedPosition(null)
  }

  const sortedPositions = [...draft.positions].sort((a, b) => a.order - b.order)

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.draftName}>{draft.name}</Text>
          {draft.status !== 'complete' && (
            <TurnBadge isMyTurn={isMyTurn} pickerName={currentPickerName} />
          )}
        </View>

        {/* Snake order strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.snakeStrip}>
          {draft.snakeSequence.map((pid, idx) => {
            const player = draft.players.find((p) => p.id === pid)
            const isPast = idx < draft.currentPickIndex
            const isCurrent = idx === draft.currentPickIndex
            return (
              <View
                key={idx}
                style={[
                  styles.snakeDot,
                  isPast && styles.snakeDotPast,
                  isCurrent && styles.snakeDotCurrent,
                ]}
              >
                <Text style={[styles.snakeDotText, isCurrent && styles.snakeDotTextCurrent]}>
                  {player?.name.charAt(0)}
                  {player && !player.connected && !isPassAndPlay ? '⚡' : ''}
                </Text>
              </View>
            )
          })}
        </ScrollView>

        {/* Position cards */}
        <ScrollView style={styles.board} contentContainerStyle={styles.boardContent}>
          {sortedPositions.map((position, i) => {
            const pick = draft.picks.find((p) => p.positionId === position.id)
            const picker = pick ? draft.players.find((pl) => pl.id === pick.pickedBy) : null
            const isMovingFrom = movingFromId === position.id
            const isMovingTarget = !!movingFromId && !pick
            const { damping, stiffness, mass } = getSpringForComponent('CARD')

            return (
              <Animated.View
                key={position.id}
                entering={FadeInDown
                  .delay(i * getStaggerDelay(sortedPositions.length))
                  .springify()
                  .damping(damping)
                  .stiffness(stiffness)
                  .mass(mass)}
                style={justPickedId === position.id ? pickScaleStyle : undefined}
              >
                <TouchableOpacity
                  style={[
                    styles.positionCard,
                    pick && styles.positionCardFilled,
                    isMovingFrom && styles.positionCardMoving,
                    isMovingTarget && styles.positionCardTarget,
                  ]}
                  onPress={() => handlePositionTap(position)}
                  activeOpacity={MOTION_TOKENS.opacity.interactive}
                  accessibilityLabel={
                    pick
                      ? `${position.name}, picked by ${picker?.name}: ${pick.value}. Tap to edit.`
                      : isMyTurn
                        ? `${position.name}, empty — tap to draft`
                        : `${position.name}, waiting for ${currentPickerName}`
                  }
                >
                  <Text style={styles.positionName}>{position.name}</Text>
                  {pick ? (
                    <View>
                      <Text style={styles.pickValue}>{pick.value}</Text>
                      <Text style={styles.pickerName}>by {picker?.name}</Text>
                    </View>
                  ) : (
                    <Text style={styles.emptySlot}>
                      {isMovingTarget ? 'Move here →' : 'Empty — tap to draft'}
                    </Text>
                  )}
                </TouchableOpacity>
              </Animated.View>
            )
          })}
        </ScrollView>

        {movingFromId && (
          <View style={styles.moveHint}>
            <Text style={styles.moveHintText}>
              Tap an empty position to move there, or tap the same card to cancel.
            </Text>
          </View>
        )}
      </View>

      {/* Toast */}
      {toast && <Toast key={toast + Date.now()} message={toast} />}

      {/* Pick modal */}
      {selectedPosition && (
        <PickModal
          position={selectedPosition}
          existingValue={draft.picks.find((p) => p.positionId === selectedPosition.id)?.value}
          pool={draft.pool}
          availablePool={availablePool}
          mode={draft.mode}
          isFilled={!!draft.picks.find((p) => p.positionId === selectedPosition.id)}
          isMyTurn={isMyTurn}
          onNotMyTurn={() => {
            setSelectedPosition(null)
            showToast(`Sit tight — ${currentPickerName}'s got this one.`)
          }}
          onPick={handlePick}
          onMove={handleMoveStart}
          onRemove={handleRemove}
          onClose={() => setSelectedPosition(null)}
        />
      )}

      {/* Pass-and-play handoff */}
      {showHandoff && isPassAndPlay && currentPickerName && (
        <HandoffScreen
          pickerName={currentPickerName}
          onReady={() => setShowHandoff(false)}
        />
      )}

      {/* Draft complete celebration overlay */}
      {draftComplete && (
        <Animated.View entering={FadeIn.duration(MOTION_TOKENS.duration.base)} style={styles.completeOverlay}>
          <Animated.View entering={FadeInDown.duration(MOTION_TOKENS.duration.base).delay(MOTION_TOKENS.duration.micro)} style={styles.completeCard}>
            <Text style={styles.completeEmoji}>🤌</Text>
            <Text style={styles.completeHeading}>Draft locked in!</Text>
            <Text style={styles.completeBody}>Time to see who won the board.</Text>
          </Animated.View>
        </Animated.View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.semantic.color.surface.base },
  container: { flex: 1, paddingTop: t.semantic.spacing.md },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.sm,
  },
  draftName: {
    fontSize: t.semantic.typography.size.lg,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    flex: 1,
  },
  turnBadge: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.full,
    paddingHorizontal: t.semantic.spacing.sm,
    paddingVertical: t.semantic.spacing.xs,
  },
  myTurnText: { color: t.semantic.color.action.primary, fontWeight: '700', fontSize: t.semantic.typography.size.xs },
  otherTurnText: { color: t.semantic.color.text.secondary, fontSize: t.semantic.typography.size.xs },
  snakeStrip: {
    paddingLeft: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.md,
    flexGrow: 0,
  },
  snakeDot: {
    width: 30,
    height: 30,
    borderRadius: t.semantic.borderRadius.full,
    backgroundColor: t.semantic.color.surface.raised,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: t.semantic.spacing.xs,
  },
  snakeDotPast: { backgroundColor: t.semantic.color.surface.sunken },
  snakeDotCurrent: { backgroundColor: t.semantic.color.action.primary },
  snakeDotText: { fontSize: t.semantic.typography.size.xs, fontWeight: '600', color: t.semantic.color.text.secondary },
  snakeDotTextCurrent: { color: t.semantic.color.text.onPrimary },
  board: { flex: 1 },
  boardContent: {
    paddingHorizontal: t.semantic.spacing.lg,
    paddingBottom: t.semantic.spacing.xl,
    gap: t.semantic.spacing.sm,
  },
  positionCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    borderWidth: 2,
    borderColor: 'transparent', /* TODO(dlite): use token once t.semantic.color.transparent exists */
  },
  positionCardFilled: { borderColor: t.semantic.color.action.primary },
  positionCardMoving: { borderColor: t.semantic.color.feedback.warning, opacity: MOTION_TOKENS.opacity.interactive },
  positionCardTarget: { borderColor: t.semantic.color.feedback.success, borderStyle: 'dashed' },
  positionName: {
    fontSize: t.semantic.typography.size.xs,
    fontWeight: '700',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wide,
    marginBottom: t.semantic.spacing.xs,
  },
  pickValue: { fontSize: t.semantic.typography.size.lg, fontWeight: '600', color: t.semantic.color.text.primary },
  pickerName: { fontSize: t.semantic.typography.size.xs, color: t.semantic.color.text.tertiary, marginTop: t.semantic.spacing.xxxs },
  emptySlot: { fontSize: t.semantic.typography.size.sm, color: t.semantic.color.text.tertiary, fontStyle: 'italic' },
  moveHint: {
    backgroundColor: t.semantic.color.surface.raised,
    padding: t.semantic.spacing.sm,
    paddingHorizontal: t.semantic.spacing.lg,
  },
  moveHintText: { color: t.semantic.color.text.secondary, fontSize: t.semantic.typography.size.xs, textAlign: 'center' },
  // Toast
  toast: {
    position: 'absolute',
    top: t.semantic.spacing.xl,
    alignSelf: 'center',
    backgroundColor: t.semantic.color.surface.overlay,
    borderRadius: t.semantic.borderRadius.full,
    paddingHorizontal: t.semantic.spacing.lg,
    paddingVertical: t.semantic.spacing.sm,
  },
  toastText: { color: t.semantic.color.text.primary, fontSize: t.semantic.typography.size.sm, fontWeight: '500' },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: `rgba(0,0,0,${MOTION_TOKENS.opacity.backdrop})`, /* TODO(dlite): t.semantic.color.surface.overlay alpha-channel variant missing — needs upstream fix */
  },
  modalSheet: {
    backgroundColor: t.semantic.color.surface.base,
    borderTopLeftRadius: t.semantic.borderRadius.lg,
    borderTopRightRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    paddingBottom: t.semantic.spacing.xxl,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: t.semantic.borderRadius.full,
    backgroundColor: t.semantic.color.border,
    alignSelf: 'center',
    marginBottom: t.semantic.spacing.lg,
  },
  modalTitle: {
    fontSize: t.semantic.typography.size.xl,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.md,
  },
  notYourTurnBanner: {
    backgroundColor: t.semantic.color.surface.sunken,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.sm,
    marginBottom: t.semantic.spacing.md,
  },
  notYourTurnText: { color: t.semantic.color.text.secondary, fontSize: t.semantic.typography.size.xs, textAlign: 'center' },
  modalCurrentPick: {
    fontSize: t.semantic.typography.size['2xl'],
    fontWeight: '600',
    color: t.semantic.color.action.primary,
    marginBottom: t.semantic.spacing.lg,
  },
  modalAction: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    marginBottom: t.semantic.spacing.sm,
  },
  modalActionText: { color: t.semantic.color.text.primary, fontSize: t.semantic.typography.size.base, fontWeight: '500' },
  modalActionDanger: { backgroundColor: t.semantic.color.surface.raised },
  modalActionDangerText: { color: t.semantic.color.feedback.danger, fontSize: t.semantic.typography.size.base, fontWeight: '500' },
  freeTextRow: {
    flexDirection: 'row',
    gap: t.semantic.spacing.sm,
    marginBottom: t.semantic.spacing.md,
  },
  input: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    color: t.semantic.color.text.primary,
    fontSize: t.semantic.typography.size.base,
  },
  pickBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  pickBtnDisabled: { opacity: MOTION_TOKENS.opacity.disabled },
  pickBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: t.semantic.typography.size['md-lg'] },
  poolItem: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    marginBottom: t.semantic.spacing.xs,
  },
  poolItemText: { color: t.semantic.color.text.primary, fontSize: t.semantic.typography.size.base },
  emptyPool: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
    marginVertical: t.semantic.spacing.lg,
  },
  closeBtn: {
    marginTop: t.semantic.spacing.md,
    alignItems: 'center',
    padding: t.semantic.spacing.sm,
  },
  closeBtnText: { color: t.semantic.color.text.secondary, fontSize: t.semantic.typography.size['md-lg'] },
  // Handoff overlay
  handoffOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: t.semantic.color.surface.base,
    justifyContent: 'center',
    alignItems: 'center',
    padding: t.semantic.spacing.xl,
  },
  handoffCard: {
    alignItems: 'center',
    gap: t.semantic.spacing.md,
  },
  handoffLabel: {
    fontSize: t.semantic.typography.size.base,
    color: t.semantic.color.text.secondary,
    fontWeight: '500',
  },
  handoffName: {
    fontSize: t.semantic.typography.size['4xl'],
    fontWeight: '800',
    color: t.semantic.color.text.primary,
    textAlign: 'center',
  },
  handoffHint: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
    marginBottom: t.semantic.spacing.lg,
  },
  handoffBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.lg,
    paddingVertical: t.semantic.spacing.md,
    paddingHorizontal: t.semantic.spacing.xxl,
    alignItems: 'center',
  },
  handoffBtnText: {
    color: t.semantic.color.text.onPrimary,
    fontWeight: '700',
    fontSize: t.semantic.typography.size.lg,
  },
  // Draft complete overlay
  completeOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: t.semantic.color.surface.base,
    justifyContent: 'center',
    alignItems: 'center',
    padding: t.semantic.spacing.xl,
  },
  completeCard: {
    alignItems: 'center',
    gap: t.semantic.spacing.md,
  },
  completeEmoji: {
    fontSize: t.semantic.typography.size['4xl'],
    marginBottom: t.semantic.spacing.sm,
  },
  completeHeading: {
    fontSize: t.semantic.typography.size['3xl'],
    fontWeight: '800',
    color: t.semantic.color.text.primary,
    textAlign: 'center',
  },
  completeBody: {
    fontSize: t.semantic.typography.size.base,
    color: t.semantic.color.text.secondary,
    textAlign: 'center',
  },
})
