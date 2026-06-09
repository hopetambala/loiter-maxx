import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated'
import { useEffect, useRef, useState } from 'react'
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { getTokens } from '@/modules/theme/tokens'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
import { useDraftStore } from '@/games/snake-draft/store'
import { loadDraftHistory } from '@/modules/storage/draftHistory'
import type { DraftState, Pick } from '@/games/snake-draft/types'
import AnimatedPressable from '@/components/AnimatedPressable'

const t = getTokens('light')

type Tab = 'board' | 'players' | 'replay'

// ─── Full Board Tab ────────────────────────────────────────────────────────────

function FullBoardTab({ draft }: { draft: DraftState }) {
  const sorted = [...draft.positions].sort((a, b) => a.order - b.order)
  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {sorted.map((position, i) => {
        const pick = draft.picks.find((p) => p.positionId === position.id)
        const picker = pick ? draft.players.find((pl) => pl.id === pick.pickedBy) : null
        const { damping, stiffness, mass } = getSpringForComponent('CARD')
        return (
          <Animated.View
            key={position.id}
            entering={FadeInDown
              .delay(i * getStaggerDelay(sorted.length))
              .springify()
              .damping(damping)
              .stiffness(stiffness)
              .mass(mass)}
            style={styles.boardCard}
          >
            <Text style={styles.boardPositionName}>{position.name}</Text>
            {pick ? (
              <>
                <Text style={styles.boardPickValue}>{pick.value}</Text>
                <Text style={styles.boardPickerName}>by {picker?.name}</Text>
              </>
            ) : (
              <Text style={styles.boardEmpty}>No pick made</Text>
            )}
          </Animated.View>
        )
      })}
    </ScrollView>
  )
}

// ─── By Player Tab ─────────────────────────────────────────────────────────────

function ByPlayerTab({ draft }: { draft: DraftState }) {
  // Order players by their first pick's pickOrder (earliest picker first).
  const playerOrder = draft.players.slice().sort((a, b) => {
    const aFirst = draft.picks.filter((p) => p.pickedBy === a.id).sort((x, y) => x.pickOrder - y.pickOrder)[0]
    const bFirst = draft.picks.filter((p) => p.pickedBy === b.id).sort((x, y) => x.pickOrder - y.pickOrder)[0]
    return (aFirst?.pickOrder ?? Infinity) - (bFirst?.pickOrder ?? Infinity)
  })

  return (
    <ScrollView contentContainerStyle={styles.tabContent}>
      {playerOrder.map((player, pi) => {
        const playerPicks = draft.picks
          .filter((p) => p.pickedBy === player.id)
          .sort((a, b) => a.pickOrder - b.pickOrder)
        const { damping, stiffness, mass } = getSpringForComponent('CARD')
        return (
          <Animated.View
            key={player.id}
            entering={FadeInDown
              .delay(pi * getStaggerDelay(playerOrder.length))
              .springify()
              .damping(damping)
              .stiffness(stiffness)
              .mass(mass)}
            style={styles.playerSection}
          >
            <View style={styles.playerSectionHeader}>
              <View style={styles.playerAvatar}>
                <Text style={styles.playerAvatarText}>{player.name.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.playerSectionName}>{player.name}</Text>
              {player.isHost && <Text style={styles.hostTag}>host</Text>}
            </View>
            {playerPicks.length === 0 ? (
              <Text style={styles.noPicks}>Nothing drafted yet 🤷</Text>
            ) : (
              playerPicks.map((pick) => {
                const position = draft.positions.find((pos) => pos.id === pick.positionId)
                return (
                  <View key={pick.id} style={styles.playerPickRow}>
                    <Text style={styles.playerPickPosition}>{position?.name ?? '—'}</Text>
                    <Text style={styles.playerPickValue}>{pick.value}</Text>
                  </View>
                )
              })
            )}
          </Animated.View>
        )
      })}
    </ScrollView>
  )
}

// ─── Replay Tab ────────────────────────────────────────────────────────────────

function ReplayTab({ draft }: { draft: DraftState }) {
  const orderedPicks = [...draft.picks].sort((a, b) => a.pickOrder - b.pickOrder)
  const [replayIndex, setReplayIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        setReplayIndex((prev) => {
          if (prev >= orderedPicks.length) {
            setPlaying(false)
            return prev
          }
          return prev + 1
        })
      }, MOTION_TOKENS.duration.substantial)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [playing])

  const visiblePicks = orderedPicks.slice(0, replayIndex)

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.replayControls}>
        <TouchableOpacity
          style={styles.replayBtn}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setReplayIndex(0); setPlaying(false) }}
        >
          <Text style={styles.replayBtnText}>↺ Reset</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.replayBtn, styles.replayBtnPrimary]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            if (replayIndex >= orderedPicks.length) {
              setReplayIndex(0)
              setTimeout(() => setPlaying(true), 50)
            } else {
              setPlaying((p) => !p)
            }
          }}
        >
          <Text style={styles.replayBtnPrimaryText}>
            {playing ? '⏸ Pause' : replayIndex >= orderedPicks.length ? '↺ Replay' : '▶ Play'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.replayCounter}>
          {replayIndex} / {orderedPicks.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.tabContent}>
        {visiblePicks.map((pick, i) => {
          const position = draft.positions.find((pos) => pos.id === pick.positionId)
          const picker = draft.players.find((pl) => pl.id === pick.pickedBy)
          const round = Math.floor(i / draft.players.length) + 1
          const { damping, stiffness, mass } = getSpringForComponent('LIST_ITEM')
          return (
            <Animated.View
              key={pick.id}
              entering={FadeInDown
                .springify()
                .damping(damping)
                .stiffness(stiffness)
                .mass(mass)}
              style={styles.replayCard}
            >
              <View style={styles.replayMeta}>
                <Text style={styles.replayRound}>Round {round}</Text>
                <Text style={styles.replayPickNum}>Pick #{i + 1}</Text>
              </View>
              <Text style={styles.replayPosition}>{position?.name ?? '—'}</Text>
              <Text style={styles.replayValue}>{pick.value}</Text>
              <Text style={styles.replayPicker}>— {picker?.name}</Text>
            </Animated.View>
          )
        })}
        {replayIndex === 0 && (
          <View style={styles.replayEmpty}>
            <Text style={styles.replayEmptyText}>Tap Play to watch the draft unfold.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

// ─── Results Screen ────────────────────────────────────────────────────────────

export default function ResultsScreen() {
  const [tab, setTab] = useState<Tab>('board')
  const [draft, setDraft] = useState<DraftState | null>(null)
  const params = useLocalSearchParams<{ id?: string }>()
  const storeDraft = useDraftStore((s) => s.draft)

  // Load draft — either from live store (just completed) or from history (via id param).
  useEffect(() => {
    if (params.id && params.id !== storeDraft?.id) {
      loadDraftHistory().then((history) => {
        const entry = history.find((e) => e.id === params.id)
        if (entry) setDraft(entry.snapshot)
      })
    } else if (storeDraft) {
      setDraft(storeDraft)
    }
  }, [params.id, storeDraft])

  const handleShare = async () => {
    if (!draft) return
    const date = new Date().toLocaleDateString()
    const header = `🏆 ${draft.name}\n${date}\n`
    const orderedPicks = [...draft.picks].sort((a, b) => a.pickOrder - b.pickOrder)
    const playerCount = draft.players.length
    const lines = orderedPicks.map((pick, i) => {
      const round = Math.floor(i / playerCount) + 1
      const position = draft.positions.find((pos) => pos.id === pick.positionId)
      const picker = draft.players.find((pl) => pl.id === pick.pickedBy)
      return `Round ${round} · ${position?.name ?? '?'}: ${pick.value} (${picker?.name})`
    })
    await Share.share({ message: header + lines.join('\n') })
  }

  if (!draft) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Tallying up the draft…</Text>
        </View>
      </SafeAreaView>
    )
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'board', label: 'Full Board' },
    { key: 'players', label: 'By Player' },
    { key: 'replay', label: 'Replay' },
  ]

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.heading}>{draft.name}</Text>
          <AnimatedPressable style={styles.shareBtn} onPress={handleShare} springType="snappy">
            <Text style={styles.shareBtnText}>Share</Text>
          </AnimatedPressable>
        </View>
        <Text style={styles.subheading}>
          {draft.players.length} players · {draft.positions.length} positions · Draft complete
        </Text>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {tabs.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setTab(key) }}
            >
              <Text style={[styles.tabBtnText, tab === key && styles.tabBtnTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tab content */}
      <View style={{ flex: 1 }}>
        {tab === 'board' && <FullBoardTab draft={draft} />}
        {tab === 'players' && <ByPlayerTab draft={draft} />}
        {tab === 'replay' && <ReplayTab draft={draft} />}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <AnimatedPressable
          style={styles.newDraftBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            useDraftStore.getState().reset()
            router.replace('/(games)/snake-draft')
          }}
          springType="snappy"
        >
          <Text style={styles.newDraftBtnText}>New Draft</Text>
        </AnimatedPressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.semantic.color.surface.base },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: t.semantic.color.text.tertiary, fontSize: 16 },
  header: {
    paddingHorizontal: t.semantic.spacing.lg,
    paddingTop: t.semantic.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: t.semantic.color.border,
    paddingBottom: t.semantic.spacing.xs,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: t.semantic.spacing.xs,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
    flex: 1,
  },
  shareBtn: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.md,
    paddingHorizontal: t.semantic.spacing.md,
    paddingVertical: t.semantic.spacing.xs,
  },
  shareBtnText: {
    color: t.semantic.color.action.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  subheading: {
    fontSize: 13,
    color: t.semantic.color.text.tertiary,
    marginBottom: t.semantic.spacing.md,
  },
  tabBar: {
    flexDirection: 'row',
    gap: t.semantic.spacing.xs,
    marginBottom: t.semantic.spacing.xs,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: t.semantic.spacing.sm,
    borderRadius: t.semantic.borderRadius.md,
    alignItems: 'center',
    backgroundColor: t.semantic.color.surface.raised,
  },
  tabBtnActive: { backgroundColor: t.semantic.color.action.primary },
  tabBtnText: { fontSize: 13, fontWeight: '600', color: t.semantic.color.text.secondary },
  tabBtnTextActive: { color: t.semantic.color.text.onPrimary },
  tabContent: {
    padding: t.semantic.spacing.lg,
    gap: t.semantic.spacing.sm,
    paddingBottom: t.semantic.spacing.xxl,
  },
  // Full Board
  boardCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
  },
  boardPositionName: {
    fontSize: 11,
    fontWeight: '700',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: t.semantic.spacing.xs,
  },
  boardPickValue: {
    fontSize: 18,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
  },
  boardPickerName: {
    fontSize: 12,
    color: t.semantic.color.text.tertiary,
    marginTop: t.semantic.spacing.xxxs,
  },
  boardEmpty: {
    fontSize: 14,
    color: t.semantic.color.text.tertiary,
    fontStyle: 'italic',
  },
  // By Player
  playerSection: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
  },
  playerSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.semantic.spacing.sm,
    marginBottom: t.semantic.spacing.md,
  },
  playerAvatar: {
    width: 32,
    height: 32,
    borderRadius: t.semantic.borderRadius.full,
    backgroundColor: t.semantic.color.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerAvatarText: {
    color: t.semantic.color.text.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  playerSectionName: {
    fontSize: 16,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    flex: 1,
  },
  hostTag: {
    fontSize: 11,
    color: t.semantic.color.text.tertiary,
    fontStyle: 'italic',
  },
  noPicks: {
    fontSize: 14,
    color: t.semantic.color.text.tertiary,
    fontStyle: 'italic',
  },
  playerPickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: t.semantic.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: t.semantic.color.border,
  },
  playerPickPosition: {
    fontSize: 13,
    color: t.semantic.color.text.secondary,
    flex: 1,
  },
  playerPickValue: {
    fontSize: 14,
    fontWeight: '600',
    color: t.semantic.color.text.primary,
    flex: 2,
    textAlign: 'right',
  },
  // Replay
  replayControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.semantic.spacing.sm,
    paddingHorizontal: t.semantic.spacing.lg,
    paddingVertical: t.semantic.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: t.semantic.color.border,
  },
  replayBtn: {
    paddingHorizontal: t.semantic.spacing.md,
    paddingVertical: t.semantic.spacing.sm,
    borderRadius: t.semantic.borderRadius.md,
    backgroundColor: t.semantic.color.surface.raised,
  },
  replayBtnText: { color: t.semantic.color.text.secondary, fontWeight: '600', fontSize: 14 },
  replayBtnPrimary: { backgroundColor: t.semantic.color.action.primary },
  replayBtnPrimaryText: { color: t.semantic.color.text.onPrimary, fontWeight: '700', fontSize: 14 },
  replayCounter: {
    marginLeft: 'auto',
    fontSize: 13,
    color: t.semantic.color.text.tertiary,
  },
  replayCard: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
  },
  replayMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: t.semantic.spacing.xs,
  },
  replayRound: {
    fontSize: 11,
    fontWeight: '700',
    color: t.semantic.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  replayPickNum: {
    fontSize: 11,
    color: t.semantic.color.text.tertiary,
  },
  replayPosition: {
    fontSize: 13,
    color: t.semantic.color.text.secondary,
    marginBottom: t.semantic.spacing.xs,
  },
  replayValue: {
    fontSize: 20,
    fontWeight: '700',
    color: t.semantic.color.text.primary,
  },
  replayPicker: {
    fontSize: 13,
    color: t.semantic.color.text.tertiary,
    marginTop: t.semantic.spacing.xxxs,
  },
  replayEmpty: {
    alignItems: 'center',
    paddingVertical: t.semantic.spacing.xxl,
  },
  replayEmptyText: {
    fontSize: 15,
    color: t.semantic.color.text.tertiary,
    textAlign: 'center',
  },
  // Footer
  footer: {
    paddingHorizontal: t.semantic.spacing.lg,
    paddingVertical: t.semantic.spacing.md,
    borderTopWidth: 1,
    borderTopColor: t.semantic.color.border,
  },
  newDraftBtn: {
    backgroundColor: t.semantic.color.surface.raised,
    borderRadius: t.semantic.borderRadius.lg,
    padding: t.semantic.spacing.md,
    alignItems: 'center',
  },
  newDraftBtnText: {
    color: t.semantic.color.action.primary,
    fontWeight: '700',
    fontSize: 16,
  },
})
