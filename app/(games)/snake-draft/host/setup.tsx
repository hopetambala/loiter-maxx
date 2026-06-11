import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useState } from 'react'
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
import { MOTION_TOKENS, getSpringForComponent } from '@/modules/utils/animations'
import { useDraftStore } from '@/games/snake-draft/store'
import type { DraftMode, GameMode } from '@/games/snake-draft/types'
import AnimatedPressable from '@/components/AnimatedPressable'

const t = getTokens('light')

export default function HostSetupScreen() {
  const [draftName, setDraftName] = useState('')
  const [hostName, setHostName] = useState('')
  const [draftMode, setDraftMode] = useState<DraftMode>('free-text')
  const [gameMode, setGameMode] = useState<GameMode>('online')
  const [positions, setPositions] = useState<string[]>([''])
  const [poolItem, setPoolItem] = useState('')
  const [poolItems, setPoolItems] = useState<string[]>([])
  const [playerNames, setPlayerNames] = useState<string[]>([''])

  const { createDraft, addPosition, addPoolItem } = useDraftStore()

  const filledPositions = positions.filter((p) => p.trim().length > 0)
  const filledPlayers = playerNames.filter((n) => n.trim().length > 0)

  const canContinue =
    draftName.trim().length > 0 &&
    hostName.trim().length > 0 &&
    filledPositions.length > 0 &&
    (gameMode === 'online' || filledPlayers.length >= 1)

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    const passAndPlayNames =
      gameMode === 'pass-and-play' ? filledPlayers : undefined
    createDraft(draftName.trim(), hostName.trim(), draftMode, gameMode, passAndPlayNames)
    filledPositions.forEach((name) => addPosition(name))
    poolItems.forEach((item) => addPoolItem(item))
    if (gameMode === 'pass-and-play') {
      router.push('/(games)/snake-draft/host/lobby')
    } else {
      router.push('/(games)/snake-draft/host/lobby')
    }
  }

  const addToPool = (item: string) => {
    const trimmed = item.trim()
    if (trimmed && !poolItems.includes(trimmed)) {
      setPoolItems((prev) => [...prev, trimmed])
    }
    setPoolItem('')
  }

  const removeFromPool = (item: string) =>
    setPoolItems((prev) => prev.filter((i) => i !== item))

  const updatePosition = (index: number, value: string) =>
    setPositions((prev) => prev.map((p, i) => (i === index ? value : p)))

  const addPositionField = () => setPositions((prev) => [...prev, ''])

  const removePosition = (index: number) =>
    setPositions((prev) => prev.filter((_, i) => i !== index))

  const updatePlayerName = (index: number, value: string) =>
    setPlayerNames((prev) => prev.map((n, i) => (i === index ? value : n)))

  const addPlayerField = () => setPlayerNames((prev) => [...prev, ''])

  const removePlayerField = (index: number) =>
    setPlayerNames((prev) => prev.filter((_, i) => i !== index))

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View entering={(() => { const { damping, stiffness, mass } = getSpringForComponent('NAVIGATION'); return FadeInDown.springify().damping(damping).stiffness(stiffness).mass(mass) })()}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backRow}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.heading}>Create Draft</Text>

          {/* Game mode toggle */}
          <Text style={styles.label}>Play mode</Text>
          <View style={styles.modeRow}>
            {(['online', 'pass-and-play'] as GameMode[]).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.modeBtn, gameMode === m && styles.modeBtnActive]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setGameMode(m) }}
              >
                <Text style={[styles.modeBtnText, gameMode === m && styles.modeBtnTextActive]}>
                  {m === 'online' ? 'Online (nearby)' : 'Pass & Play'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.hint}>
            {gameMode === 'online'
              ? 'Others join via Bluetooth/WiFi using a 4-digit code.'
              : 'One device, multiple players. Pass the phone on each turn.'}
          </Text>

          {/* Draft name */}
          <Text style={styles.label}>Draft name</Text>
          <TextInput
            style={styles.input}
            value={draftName}
            onChangeText={setDraftName}
            placeholder="e.g. Fashion Draft 2024"
            placeholderTextColor={t.semantic.color.text.tertiary}
          />

          {/* Host name */}
          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={hostName}
            onChangeText={setHostName}
            placeholder="e.g. Alex"
            placeholderTextColor={t.semantic.color.text.tertiary}
          />

          {/* Pass-and-play player names */}
          {gameMode === 'pass-and-play' && (
            <View style={styles.section}>
              <Text style={styles.label}>Other players</Text>
              <Text style={styles.hint}>Enter everyone who will be drafting (excluding yourself).</Text>
              {playerNames.map((name, i) => (
                <View key={i} style={styles.inlineRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={name}
                    onChangeText={(v) => updatePlayerName(i, v)}
                    placeholder={`Player ${i + 2}`}
                    placeholderTextColor={t.semantic.color.text.tertiary}
                  />
                  {playerNames.length > 1 && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); removePlayerField(i) }}>
                      <Text style={styles.removeBtnText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              <TouchableOpacity style={styles.addPositionBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addPlayerField() }}>
                <Text style={styles.addPositionText}>+ Add player</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Pick mode */}
          <Text style={styles.label}>Pick mode</Text>
          <View style={styles.modeRow}>
            {(['free-text', 'pool'] as DraftMode[]).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.modeBtn, draftMode === m && styles.modeBtnActive]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setDraftMode(m) }}
              >
                <Text style={[styles.modeBtnText, draftMode === m && styles.modeBtnTextActive]}>
                  {m === 'free-text' ? 'Free text' : 'Shared pool'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Pool items */}
          {draftMode === 'pool' && (
            <View style={styles.section}>
              <Text style={styles.label}>Pool items</Text>
              <View style={styles.inlineRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={poolItem}
                  onChangeText={setPoolItem}
                  placeholder="Add a person or item"
                  placeholderTextColor={t.semantic.color.text.tertiary}
                  onSubmitEditing={() => addToPool(poolItem)}
                />
                <TouchableOpacity style={styles.addBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addToPool(poolItem) }}>
                  <Text style={styles.addBtnText}>Add to Pool</Text>
                </TouchableOpacity>
              </View>
              {poolItems.map((item) => (
                <View key={item} style={styles.chipRow}>
                  <Text style={styles.chip}>{item}</Text>
                  <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); removeFromPool(item) }} hitSlop={8}>
                    <Text style={styles.chipRemove}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Positions */}
          <Text style={styles.label}>Positions</Text>
          <Text style={styles.hint}>
            These are the slots players will fill (e.g. "Best Dressed", "Worst Dressed").
          </Text>
          {positions.map((pos, i) => (
            <View key={i} style={styles.inlineRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={pos}
                onChangeText={(v) => updatePosition(i, v)}
                placeholder={`Position ${i + 1}`}
                placeholderTextColor={t.semantic.color.text.tertiary}
              />
              {positions.length > 1 && (
                <TouchableOpacity style={styles.removeBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); removePosition(i) }}>
                  <Text style={styles.removeBtnText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}

          <TouchableOpacity style={styles.addPositionBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addPositionField() }}>
            <Text style={styles.addPositionText}>+ Add position</Text>
          </TouchableOpacity>

          <AnimatedPressable
            style={[styles.continueBtn, !canContinue && styles.continueBtnDisabled]}
            onPress={handleContinue}
            disabled={!canContinue}
          >
            <Text style={styles.continueBtnText}>
              {gameMode === 'pass-and-play' ? 'Start Draft' : 'Continue to Lobby'}
            </Text>
          </AnimatedPressable>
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
  hint: {
    fontSize: t.semantic.typography.size.xs,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.sm,
  },
  input: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    color: t.semantic.color.text.primary,
    fontSize: t.semantic.typography.size.base,
    marginBottom: t.semantic.spacing.sm,
  },
  modeRow: { flexDirection: 'row', gap: t.semantic.spacing.sm, marginBottom: t.semantic.spacing.sm },
  modeBtn: {
    flex: 1,
    padding: t.semantic.spacing.sm,
    borderRadius: t.semantic.borderRadius.md,
    backgroundColor: t.semantic.color.surface.raised,
    alignItems: 'center',
  },
  modeBtnActive: { backgroundColor: t.semantic.color.action.primary },
  modeBtnText: { color: t.semantic.color.text.secondary, fontWeight: '500' },
  modeBtnTextActive: { color: t.semantic.color.text.onPrimary },
  section: { marginTop: t.semantic.spacing.xs },
  inlineRow: { flexDirection: 'row', gap: t.semantic.spacing.sm, alignItems: 'center' },
  addBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.md,
    paddingHorizontal: t.semantic.spacing.md,
    paddingVertical: t.semantic.spacing.sm,
  },
  addBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '600' },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.full,
    paddingHorizontal: t.semantic.spacing.sm,
    paddingVertical: t.semantic.spacing.xs,
    marginBottom: t.semantic.spacing.xs,
    alignSelf: 'flex-start',
    gap: t.semantic.spacing.sm,
    minWidth: 100,
  },
  chip: { color: t.semantic.color.text.primary, fontSize: t.semantic.typography.size.md },
  chipRemove: { color: t.semantic.color.feedback.danger, fontSize: t.semantic.typography.size.md, fontWeight: '600' },
  removeBtn: { padding: t.semantic.spacing.sm },
  removeBtnText: { color: t.semantic.color.feedback.danger, fontSize: t.semantic.typography.size.base },
  addPositionBtn: { marginTop: t.semantic.spacing.xs, marginBottom: t.semantic.spacing.xl },
  addPositionText: { color: t.semantic.color.action.primary, fontSize: t.semantic.typography.size['md-lg'], fontWeight: '500' },
  continueBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
    marginTop: t.semantic.spacing.md,
  },
  continueBtnDisabled: { opacity: MOTION_TOKENS.opacity.disabled },
  continueBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: t.semantic.typography.size.base },
})
