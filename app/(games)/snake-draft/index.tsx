import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getSpringForComponent } from '@/modules/utils/animations'
import { getTokens } from '@/modules/theme/tokens'
import { useDraftStore } from '@/games/snake-draft/store'
import AnimatedPressable from '@/components/AnimatedPressable'

const t = getTokens('light')

export default function SnakeDraftLandingScreen() {
  const reset = useDraftStore((s) => s.reset)

  const handleCreate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    reset()
    router.push('/(games)/snake-draft/host/setup')
  }

  const handleJoin = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    reset()
    router.push('/(games)/snake-draft/join')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Animated.View style={styles.container} entering={(() => { const { damping, stiffness, mass } = getSpringForComponent('NAVIGATION'); return FadeInDown.springify().damping(damping).stiffness(stiffness).mass(mass) })()}>
        <TouchableOpacity style={styles.backRow} onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Custom Draft</Text>
        <Text style={styles.description}>
          Create custom positions — "goon lord", "frame mogger", anything you want — then draft
          picks in snake order with friends nearby. No internet required.
        </Text>

        <View style={styles.actions}>
          <AnimatedPressable style={styles.btnPrimary} onPress={handleCreate}>
            <Text style={styles.btnPrimaryText}>Create Draft</Text>
          </AnimatedPressable>

          <AnimatedPressable style={styles.btnSecondary} onPress={handleJoin}>
            <Text style={styles.btnSecondaryText}>Join Draft</Text>
          </AnimatedPressable>
        </View>
      </Animated.View>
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
    lineHeight: 24, // TODO(dlite): t.semantic.typography.lineHeight missing — needs upstream fix
    marginBottom: t.semantic.spacing.xxl,
  },
  actions: { gap: t.semantic.spacing.md },
  btnPrimary: {
    backgroundColor: t.semantic.color.action.primary,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
  },
  btnPrimaryText: { color: t.semantic.color.text.onPrimary, fontWeight: '600', fontSize: t.semantic.typography.size.base },
  btnSecondary: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
  },
  btnSecondaryText: { color: t.semantic.color.text.primary, fontWeight: '600', fontSize: t.semantic.typography.size.base },
})
