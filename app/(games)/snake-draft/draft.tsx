import { router } from 'expo-router'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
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
import { useHostPeer, usePeerClient } from '@/modules/peer/usePeer'
import {
  useDraftStore,
  handlePeerAction,
  makeStateUpdate,
} from '@/games/snake-draft/store'
import { currentPicker } from '@/games/snake-draft/logic'
import type { HostBroadcast, PeerAction, Position } from '@/games/snake-draft/types'

const t = getTokens('light')

// ─── Pick Modal ───────────────────────────────────────────────────────────────

interface PickModalProps {
  position: Position
  existingValue?: string
  pool: string[]
  mode: 'free-text' | 'pool'
  onPick: (value: string) => void
  onMove: () => void
  onRemove: () => void
  onClose: () => void
  isFilled: boolean
}

function PickModal({ position, existingValue, pool, mode, onPick, onMove, onRemove, onClose, isFilled }: PickModalProps) {
  const [text, setText] = useState('')

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={getSpringForComponent('MODAL')}
          style={styles.modalSheet}
        >
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{position.name}</Text>

          {isFilled ? (
            <>
              <Text style={styles.modalCurrentPick}>{existingValue}</Text>
              <TouchableOpacity style={styles.modalAction} onPress={onMove}>
                <Text style={styles.modalActionText}>Move to another position</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalAction, styles.modalActionDanger]} onPress={onRemove}>
                <Text style={styles.modalActionDangerText}>Remove pick</Text>
              </TouchableOpacity>
            </>
          ) : mode === 'pool' ? (
            <ScrollView style={{ maxHeight: 300 }}>
              {pool.map((item) => (
                <TouchableOpacity key={item} style={styles.poolItem} onPress={() => onPick(item)}>
                  <Text style={styles.poolItemText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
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
              <motion.div
                whileTap={{ scale: MOTION_TOKENS.scale.press }}
                transition={getSpringForComponent('BUTTON')}
              >
                <TouchableOpacity
                  style={styles.pickBtn}
                  onPress={() => text.trim() && onPick(text.trim())}
                  disabled={!text.trim()}
                >
                  <Text style={styles.pickBtnText}>Pick</Text>
                </TouchableOpacity>
              </motion.div>
            </View>
          )}

          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>Cancel</Text>
          </TouchableOpacity>
        </motion.div>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// ─── Main Draft Board ─────────────────────────────────────────────────────────

export default function DraftBoardScreen() {
  const { draft, localPlayerId, isHost, makePick, movePick, removePick } = useDraftStore()
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null)
  const [movingFromId, setMovingFromId] = useState<string | null>(null)

  // Draft board: connections are already established from the lobby screens.
  // advertise/discover are disabled here — we only need to send/receive messages.
  const hostPeer = useHostPeer(draft?.code ?? '', draft?.players[0]?.name ?? '', {
    advertise: false,
  })
  const peerClient = usePeerClient(
    draft?.players.find((p) => p.id === localPlayerId)?.name ?? '',
    { discover: false }
  )

  // Sync: host listens for actions, peers listen for state updates
  useEffect(() => {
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
  }, [isHost])

  if (!draft) return null

  const currentPickerId = currentPicker(draft)
  const isMyTurn = currentPickerId === localPlayerId
  const currentPickerName = draft.players.find((p) => p.id === currentPickerId)?.name

  const sendAction = (action: PeerAction) => {
    if (isHost) {
      const updated = handlePeerAction(action, 'local')
      if (updated) hostPeer.broadcast(makeStateUpdate(updated))
    } else {
      peerClient.sendToHost(action)
    }
  }

  const handlePositionTap = (position: Position) => {
    if (movingFromId) {
      // Second tap: complete the move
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
    sendAction({ type: 'MAKE_PICK', positionId: selectedPosition.id, value })
    makePick(selectedPosition.id, value)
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
          {draft.status === 'complete' ? (
            <motion.div
              animate={{ scale: [1, MOTION_TOKENS.scale.celebrate, 1] }}
              transition={getSpringForComponent('SUCCESS')}
            >
              <Text style={styles.completeLabel}>Draft complete!</Text>
            </motion.div>
          ) : (
            <View style={styles.turnBadge}>
              {isMyTurn ? (
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ ...getSpringForComponent('BADGE'), repeat: Infinity, repeatDelay: 1 }}
                >
                  <Text style={styles.myTurnText}>Your turn!</Text>
                </motion.div>
              ) : (
                <Text style={styles.otherTurnText}>{currentPickerName}'s turn</Text>
              )}
            </View>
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
                <Text
                  style={[
                    styles.snakeDotText,
                    isCurrent && styles.snakeDotTextCurrent,
                  ]}
                >
                  {player?.name.charAt(0)}
                </Text>
              </View>
            )
          })}
        </ScrollView>

        {/* Position cards */}
        <ScrollView style={styles.board} contentContainerStyle={styles.boardContent}>
          <AnimatePresence>
            {sortedPositions.map((position, i) => {
              const pick = draft.picks.find((p) => p.positionId === position.id)
              const picker = pick ? draft.players.find((pl) => pl.id === pick.pickedBy) : null
              const isMovingFrom = movingFromId === position.id
              const isMovingTarget = !!movingFromId && !pick

              return (
                <motion.div
                  key={position.id}
                  initial={{ opacity: MOTION_TOKENS.opacity.entrance, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    ...getSpringForComponent('CARD'),
                    delay: i * getStaggerDelay(sortedPositions.length),
                  }}
                  whileTap={{ scale: MOTION_TOKENS.scale.press }}
                >
                  <TouchableOpacity
                    style={[
                      styles.positionCard,
                      pick && styles.positionCardFilled,
                      isMovingFrom && styles.positionCardMoving,
                      isMovingTarget && styles.positionCardTarget,
                    ]}
                    onPress={() => handlePositionTap(position)}
                    activeOpacity={1}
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
                </motion.div>
              )
            })}
          </AnimatePresence>
        </ScrollView>

        {movingFromId && (
          <View style={styles.moveHint}>
            <Text style={styles.moveHintText}>
              Tap an empty position to move there, or tap the same card to cancel.
            </Text>
          </View>
        )}
      </View>

      {selectedPosition && (
        <PickModal
          position={selectedPosition}
          existingValue={draft.picks.find((p) => p.positionId === selectedPosition.id)?.value}
          pool={draft.pool}
          mode={draft.mode}
          isFilled={!!draft.picks.find((p) => p.positionId === selectedPosition.id)}
          onPick={handlePick}
          onMove={handleMoveStart}
          onRemove={handleRemove}
          onClose={() => setSelectedPosition(null)}
        />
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
    fontSize: 18,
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
  myTurnText: { color: t.semantic.color.action.primary, fontWeight: '700', fontSize: 13 },
  otherTurnText: { color: t.semantic.color.text.secondary, fontSize: 13 },
  completeLabel: {
    color: t.semantic.color.feedback.success,
    fontWeight: '700',
    fontSize: 16,
  },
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
  snakeDotText: { fontSize: 12, fontWeight: '600', color: t.semantic.color.text.secondary },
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
    borderColor: 'transparent',
  },
  positionCardFilled: { borderColor: t.semantic.color.action.primary },
  positionCardMoving: { borderColor: t.semantic.color.feedback.warning, opacity: 0.7 },
  positionCardTarget: { borderColor: t.semantic.color.feedback.success, borderStyle: 'dashed' },
  positionName: {
    fontSize: 11,
    fontWeight: '700',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: t.semantic.spacing.xs,
  },
  pickValue: { fontSize: 18, fontWeight: '600', color: t.semantic.color.text.primary },
  pickerName: { fontSize: 12, color: t.semantic.color.text.tertiary, marginTop: 2 },
  emptySlot: { fontSize: 14, color: t.semantic.color.text.tertiary, fontStyle: 'italic' },
  moveHint: {
    backgroundColor: t.semantic.color.surface.raised,
    padding: t.semantic.spacing.sm,
    paddingHorizontal: t.semantic.spacing.lg,
  },
  moveHintText: { color: t.semantic.color.text.secondary, fontSize: 13, textAlign: 'center' },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: `rgba(0,0,0,${MOTION_TOKENS.opacity.backdrop})`,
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
    fontSize: 22,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.md,
  },
  modalCurrentPick: {
    fontSize: 24,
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
  modalActionText: { color: t.semantic.color.text.primary, fontSize: 16, fontWeight: '500' },
  modalActionDanger: { backgroundColor: t.semantic.color.surface.raised },
  modalActionDangerText: { color: t.semantic.color.feedback.danger, fontSize: 16, fontWeight: '500' },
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
    fontSize: 16,
  },
  pickBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  pickBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: 15 },
  poolItem: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    marginBottom: t.semantic.spacing.xs,
  },
  poolItemText: { color: t.semantic.color.text.primary, fontSize: 16 },
  closeBtn: {
    marginTop: t.semantic.spacing.md,
    alignItems: 'center',
    padding: t.semantic.spacing.sm,
  },
  closeBtnText: { color: t.semantic.color.text.secondary, fontSize: 15 },
})
