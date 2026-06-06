import { router } from 'expo-router'
import { motion } from 'framer-motion'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { MOTION_TOKENS, getSpringForComponent } from '@/modules/utils/animations'
import { getTokens } from '@/modules/theme/tokens'
import { useDraftStore } from '@/games/snake-draft/store'

const t = getTokens('light')

export default function SnakeDraftLandingScreen() {
  const reset = useDraftStore((s) => s.reset)

  const handleCreate = () => {
    reset()
    router.push('/(games)/snake-draft/host/setup')
  }

  const handleJoin = () => {
    reset()
    router.push('/(games)/snake-draft/join')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Snake Draft</Text>
        <Text style={styles.description}>
          Create custom positions — "best dressed", "worst dressed", anything you want — then draft
          picks in snake order with friends nearby. No internet required.
        </Text>

        <View style={styles.actions}>
          <motion.div
            whileTap={{ scale: MOTION_TOKENS.scale.press }}
            transition={getSpringForComponent('BUTTON')}
          >
            <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleCreate}>
              <Text style={styles.btnPrimaryText}>Create Draft</Text>
            </TouchableOpacity>
          </motion.div>

          <motion.div
            whileTap={{ scale: MOTION_TOKENS.scale.press }}
            transition={getSpringForComponent('BUTTON')}
          >
            <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={handleJoin}>
              <Text style={styles.btnSecondaryText}>Join Draft</Text>
            </TouchableOpacity>
          </motion.div>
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
  backRow: { marginBottom: t.semantic.spacing.xl },
  back: { color: t.semantic.color.action.primary, fontSize: t.semantic.typography.size.base ?? 16 },
  title: {
    fontSize: t.semantic.typography.size['3xl'] ?? 32,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.md,
  },
  description: {
    fontSize: t.semantic.typography.size.base ?? 16,
    color: t.semantic.color.text.secondary,
    lineHeight: 24,
    marginBottom: t.semantic.spacing.xxl,
  },
  actions: { gap: t.semantic.spacing.md },
  btn: {
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: t.semantic.color.action.primary },
  btnPrimaryText: { color: t.semantic.color.text.onPrimary, fontWeight: '600', fontSize: 16 },
  btnSecondary: { backgroundColor: t.semantic.color.surface.raised },
  btnSecondaryText: { color: t.semantic.color.text.primary, fontWeight: '600', fontSize: 16 },
})
