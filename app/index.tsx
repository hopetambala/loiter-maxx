import { router } from 'expo-router'
import { AnimatePresence, motion } from 'framer-motion'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { getTokens } from '@/modules/theme/tokens'

const t = getTokens('light')

const GAMES = [
  {
    id: 'snake-draft',
    title: 'Snake Draft',
    description: 'Draft picks in snake order with friends — no internet needed.',
    route: '/(games)/snake-draft/',
  },
]

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.appTitle}>Loiter Maxx</Text>
        <Text style={styles.subtitle}>Pick your game</Text>

        <AnimatePresence>
          {GAMES.map((game, i) => (
            <motion.div
              key={game.id}
              initial={{
                opacity: MOTION_TOKENS.opacity.entrance,
                scale: MOTION_TOKENS.scale.entrance,
                y: 10,
              }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                ...getSpringForComponent('CARD'),
                delay: i * getStaggerDelay(GAMES.length),
              }}
            >
              <TouchableOpacity
                style={styles.gameCard}
                activeOpacity={MOTION_TOKENS.opacity.interactive}
                onPress={() => router.push('/(games)/snake-draft/')}
              >
                <Text style={styles.gameTitle}>{game.title}</Text>
                <Text style={styles.gameDescription}>{game.description}</Text>
              </TouchableOpacity>
            </motion.div>
          ))}
        </AnimatePresence>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: t.semantic.color.surface.base,
  },
  container: {
    flex: 1,
    paddingHorizontal: t.semantic.spacing.lg,
    paddingTop: t.semantic.spacing.xl,
  },
  appTitle: {
    fontSize: t.semantic.typography.size['3xl'] ?? 32,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  subtitle: {
    fontSize: t.semantic.typography.size.base ?? 16,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xl,
  },
  gameCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.md,
  },
  gameTitle: {
    fontSize: t.semantic.typography.size.xl ?? 20,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  gameDescription: {
    fontSize: t.semantic.typography.size.sm ?? 14,
    color: t.semantic.color.text.secondary,
    lineHeight: 20,
  },
})
