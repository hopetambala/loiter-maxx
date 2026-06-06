import { router } from 'expo-router'
import { motion } from 'framer-motion'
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
import type { DraftMode } from '@/games/snake-draft/types'

const t = getTokens('light')

export default function HostSetupScreen() {
  const [draftName, setDraftName] = useState('')
  const [hostName, setHostName] = useState('')
  const [mode, setMode] = useState<DraftMode>('free-text')
  const [positions, setPositions] = useState<string[]>([''])
  const [poolItem, setPoolItem] = useState('')
  const [poolItems, setPoolItems] = useState<string[]>([])

  const { createDraft, addPosition, addPoolItem } = useDraftStore()

  const canContinue = draftName.trim().length > 0 && hostName.trim().length > 0 &&
    positions.filter((p) => p.trim().length > 0).length > 0

  const handleContinue = () => {
    createDraft(draftName.trim(), hostName.trim(), mode)
    positions.filter((p) => p.trim()).forEach((name) => addPosition(name))
    poolItems.forEach((item) => addPoolItem(item))
    router.push('/(games)/snake-draft/host/lobby')
  }

  const addToPool = (item: string) => {
    const trimmed = item.trim()
    if (trimmed) {
      setPoolItems((prev) => [...prev, trimmed])
      setPoolItem('')
    }
  }

  const updatePosition = (index: number, value: string) => {
    setPositions((prev) => prev.map((p, i) => (i === index ? value : p)))
  }

  const addPositionField = () => setPositions((prev) => [...prev, ''])

  const removePosition = (index: number) =>
    setPositions((prev) => prev.filter((_, i) => i !== index))

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.backRow}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.heading}>Create Draft</Text>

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

          {/* Draft mode */}
          <Text style={styles.label}>Pick mode</Text>
          <View style={styles.modeRow}>
            {(['free-text', 'pool'] as DraftMode[]).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                onPress={() => setMode(m)}
              >
                <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                  {m === 'free-text' ? 'Free text' : 'Shared pool'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Pool items (if pool mode) */}
          {mode === 'pool' && (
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
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => addToPool(poolItem)}
                >
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
              {poolItems.map((item) => (
                <View key={item} style={styles.chipRow}>
                  <Text style={styles.chip}>{item}</Text>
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
                <TouchableOpacity style={styles.removeBtn} onPress={() => removePosition(i)}>
                  <Text style={styles.removeBtnText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}

          <TouchableOpacity style={styles.addPositionBtn} onPress={addPositionField}>
            <Text style={styles.addPositionText}>+ Add position</Text>
          </TouchableOpacity>

          {/* Continue */}
          <motion.div
            whileTap={{ scale: MOTION_TOKENS.scale.press }}
            transition={getSpringForComponent('BUTTON')}
          >
            <TouchableOpacity
              style={[styles.continueBtn, !canContinue && styles.continueBtnDisabled]}
              onPress={handleContinue}
              disabled={!canContinue}
            >
              <Text style={styles.continueBtnText}>Continue to Lobby</Text>
            </TouchableOpacity>
          </motion.div>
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
  hint: {
    fontSize: 13,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.sm,
  },
  input: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    padding: t.semantic.spacing.md,
    color: t.semantic.color.text.primary,
    fontSize: 16,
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
  chipRow: { marginBottom: t.semantic.spacing.xs },
  chip: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.full,
    paddingHorizontal: t.semantic.spacing.sm,
    paddingVertical: t.semantic.spacing.xs,
    color: t.semantic.color.text.primary,
    alignSelf: 'flex-start',
    fontSize: 14,
  },
  removeBtn: {
    padding: t.semantic.spacing.sm,
  },
  removeBtnText: { color: t.semantic.color.feedback.danger, fontSize: 16 },
  addPositionBtn: {
    marginTop: t.semantic.spacing.xs,
    marginBottom: t.semantic.spacing.xl,
  },
  addPositionText: { color: t.semantic.color.action.primary, fontSize: 15, fontWeight: '500' },
  continueBtn: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
    marginTop: t.semantic.spacing.md,
  },
  continueBtnDisabled: { opacity: MOTION_TOKENS.opacity.disabled },
  continueBtnText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: 16 },
})
