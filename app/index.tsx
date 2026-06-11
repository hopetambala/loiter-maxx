import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import Animated, { FadeInDown, useSharedValue, useAnimatedStyle, withSequence, withSpring } from 'react-native-reanimated'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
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
  const [refreshing, setRefreshing] = useState(false)

  // Easter egg: tap the title 5 times for a surprise.
  const tapCount = useRef(0)
  const tapResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleScale = useSharedValue(1)
  const titleScaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: titleScale.value }] }))

  const loadHistory = useCallback(() => {
    return loadDraftHistory().then((entries) => setHistory(entries.slice(0, 3)))
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await loadHistory()
    setRefreshing(false)
  }, [loadHistory])

  const handleTitleTap = () => {
    if (tapResetTimer.current) clearTimeout(tapResetTimer.current)
    tapCount.current += 1
    tapResetTimer.current = setTimeout(() => { tapCount.current = 0 }, 2000)

    if (tapCount.current >= 5) {
      tapCount.current = 0
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      // Celebratory scale bounce x3
      titleScale.value = withSequence(
        withSpring(MOTION_TOKENS.scale.celebrate, MOTION_TOKENS.spring.playful),
        withSpring(1, MOTION_TOKENS.spring.snappy),
        withSpring(MOTION_TOKENS.scale.celebrate, MOTION_TOKENS.spring.playful),
        withSpring(1, MOTION_TOKENS.spring.snappy),
        withSpring(MOTION_TOKENS.scale.celebrate, MOTION_TOKENS.spring.playful),
        withSpring(1, MOTION_TOKENS.spring.snappy)
      )
      setTimeout(() => {
        Alert.alert('', 'You found it. Now go draft something.')
      }, 300)
    }
  }

  // Group memory callback — derives a personality line from history length + recent draft names.
  const groupMemoryLine: string | null = (() => {
    if (history.length < 2) return null
    const last = history[0]
    if (history.length >= 3) return `${history.length} drafts in the books 🫡`
    return `Last time: ${last.name}`
  })()

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={t.semantic.color.action.primary}
            title="Checking for drafts..."
            titleColor={t.semantic.color.text.secondary}
          />
        }
      >
        <TouchableOpacity onPress={handleTitleTap} activeOpacity={1} accessibilityHint="Tap repeatedly to unlock a secret">
          <Animated.Text style={[styles.appTitle, titleScaleStyle]}>Loiter Maxx</Animated.Text>
        </TouchableOpacity>
        <Text style={styles.appSubtitle}>The party draft. No internet required.</Text>

        {/* Recent drafts */}
        {history.length === 0 && (
          <View style={styles.historyEmpty}>
            <Text style={styles.historyEmptyIcon}>🪑</Text>
            <Text style={styles.historyEmptyHeading}>No drafts yet</Text>
            <Text style={styles.historyEmptyBody}>Start one and see who gets stuck with kicker.</Text>
          </View>
        )}
        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionLabel}>Recent Drafts</Text>
            {groupMemoryLine && (
              <Text style={styles.groupMemory}>{groupMemoryLine}</Text>
            )}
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
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: t.semantic.color.surface.base,
  },
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: t.semantic.spacing.lg,
    paddingTop: t.semantic.spacing.xl,
    paddingBottom: t.semantic.spacing.xxl,
  },
  groupMemory: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.sm,
    fontStyle: 'italic',
  },
  appTitle: {
    fontSize: t.semantic.typography.size['3xl'],
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  appSubtitle: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xl,
  },
  historyEmpty: {
    alignItems: 'center',
    paddingVertical: t.semantic.spacing.xl,
    marginBottom: t.semantic.spacing.md,
  },
  historyEmptyIcon: {
    fontSize: t.semantic.typography.size['4xl'],
    marginBottom: t.semantic.spacing.sm,
  },
  historyEmptyHeading: {
    fontSize: t.semantic.typography.size.lg,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  historyEmptyBody: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.secondary,
    textAlign: 'center',
    paddingHorizontal: t.semantic.spacing.lg,
  },
  historySection: {
    marginBottom: t.semantic.spacing.xl,
  },
  sectionLabel: {
    fontSize: t.semantic.typography.size.sm,
    fontWeight: '600',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: t.semantic.typography.letterSpacing.wide,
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
    fontSize: t.semantic.typography.size.base,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    flex: 1,
    marginRight: t.semantic.spacing.sm,
  },
  historyDate: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.tertiary,
  },
  historyMeta: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.secondary,
  },
  subtitle: {
    fontSize: t.semantic.typography.size.base,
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
    fontSize: t.semantic.typography.size.xl,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    marginBottom: t.semantic.spacing.xs,
  },
  gameDescription: {
    fontSize: t.semantic.typography.size.sm,
    color: t.semantic.color.text.secondary,
    lineHeight: Math.round(t.semantic.typography.size.sm * t.semantic.typography.lineHeight.relaxed),
  },
})
