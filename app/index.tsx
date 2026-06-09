import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { getTokens } from '@/modules/theme/tokens'
import { loadDraftHistory } from '@/modules/storage/draftHistory'
import type { HistoryEntry } from '@/modules/storage/draftHistory'

const t = getTokens('light')

const GAMES = [
  {
    id: 'snake-draft',
    title: 'Snake Draft',
    description: 'Draft picks in snake order with friends — no internet needed.',
    route: '/(games)/snake-draft/',
  },
]

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function HistoryCard({ entry, index }: { entry: HistoryEntry; index: number }) {
  const { damping, stiffness, mass } = getSpringForComponent('CARD')
  return (
    <Animated.View
      entering={FadeInDown
        .delay(index * getStaggerDelay(3))
        .springify()
        .damping(damping)
        .stiffness(stiffness)
        .mass(mass)}
    >
      <TouchableOpacity
        style={styles.historyCard}
        activeOpacity={MOTION_TOKENS.opacity.interactive}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push({ pathname: '/(games)/snake-draft/results', params: { id: entry.id } }) }}
      >
        <View style={styles.historyCardMain}>
          <Text style={styles.historyName} numberOfLines={1}>{entry.name}</Text>
          <Text style={styles.historyDate}>{formatDate(entry.completedAt)}</Text>
        </View>
        <Text style={styles.historyMeta}>
          {entry.playerCount} players · {entry.positionCount} positions
        </Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

export default function HomeScreen() {
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    loadDraftHistory().then((entries) => setHistory(entries.slice(0, 3)))
  }, [])

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.appTitle}>Loiter Maxx</Text>
        <Text style={styles.appSubtitle}>The party draft. No internet required.</Text>

        {/* Recent drafts */}
        {history.length === 0 && (
          <View style={styles.historyEmpty}>
            <Text style={styles.historyEmptyIcon}>🏈</Text>
            <Text style={styles.historyEmptyHeading}>No drafts yet</Text>
            <Text style={styles.historyEmptyBody}>Start one and see who gets stuck with kicker.</Text>
          </View>
        )}
        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionLabel}>Recent Drafts</Text>
            {history.map((entry, i) => (
              <HistoryCard key={entry.id} entry={entry} index={i} />
            ))}
          </View>
        )}

        {/* Game list */}
        <Text style={styles.subtitle}>Pick your game</Text>
        {GAMES.map((game, i) => {
          const { damping, stiffness, mass } = getSpringForComponent('CARD')
          return (
            <Animated.View
              key={game.id}
              entering={FadeInDown
                .delay((history.length + i) * getStaggerDelay(GAMES.length + history.length))
                .springify()
                .damping(damping)
                .stiffness(stiffness)
                .mass(mass)}
            >
              <TouchableOpacity
                style={styles.gameCard}
                activeOpacity={MOTION_TOKENS.opacity.interactive}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/(games)/snake-draft') }}
              >
                <Text style={styles.gameTitle}>{game.title}</Text>
                <Text style={styles.gameDescription}>{game.description}</Text>
              </TouchableOpacity>
            </Animated.View>
          )
        })}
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
    fontSize: 32,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  appSubtitle: {
    fontSize: t.semantic.typography.size.sm ?? 14,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xl,
  },
  historyEmpty: {
    alignItems: 'center',
    paddingVertical: t.semantic.spacing.xl,
    marginBottom: t.semantic.spacing.md,
  },
  historyEmptyIcon: {
    fontSize: 40,
    marginBottom: t.semantic.spacing.sm,
  },
  historyEmptyHeading: {
    fontSize: t.semantic.typography.size.lg ?? 18,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  historyEmptyBody: {
    fontSize: t.semantic.typography.size.sm ?? 14,
    color: t.semantic.color.text.secondary,
    textAlign: 'center',
    paddingHorizontal: t.semantic.spacing.lg,
  },
  historySection: {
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
  historyCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    marginBottom: t.semantic.spacing.sm,
  },
  historyCardMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: t.semantic.spacing.xs,
  },
  historyName: {
    fontSize: 16,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    flex: 1,
    marginRight: t.semantic.spacing.sm,
  },
  historyDate: {
    fontSize: 13,
    color: t.semantic.color.text.tertiary,
  },
  historyMeta: {
    fontSize: 13,
    color: t.semantic.color.text.secondary,
  },
  subtitle: {
    fontSize: 16,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.md,
  },
  gameCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.lg,
    marginBottom: t.semantic.spacing.md,
  },
  gameTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  gameDescription: {
    fontSize: 14,
    color: t.semantic.color.text.secondary,
    lineHeight: 20,
  },
})
