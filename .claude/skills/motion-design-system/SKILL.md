---
name: motion-design-system
description: >
  Use when adding, reviewing, or refactoring any animation in Loiter Maxx.
  Enforces the MOTION design system — Framer Motion patterns, spring presets,
  and token-driven values from `modules/utils/animations.ts`. No hardcoded
  durations, spring configs, or scale values anywhere.
---

# MOTION system — Framer Motion, token-driven, no hardcoded values

Import from `modules/utils/animations.ts`:

```ts
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'
```

---

## Token reference

```ts
// Spring presets — use getSpringForComponent() instead of inline values
tight:   { type: 'spring', damping: 20, stiffness: 250, mass: 0.6 } // QUICK: icons, badges
snappy:  { type: 'spring', damping: 14, stiffness: 180, mass: 0.8 } // STANDARD: buttons, cards
smooth:  { type: 'spring', damping: 18, stiffness: 120, mass: 1.0 } // MEGA: navigation, modals
playful: { type: 'spring', damping: 8,  stiffness: 60,  mass: 1.0 } // celebrations only

// Durations (ms — divide by 1000 for Framer Motion seconds)
micro: 80 | quick: 150 | snappy: 200 | base: 300 | substantial: 400 | slow: 500 | xslow: 700

// Scale guards (never exceed 1.2)
press: 0.95 | micro: 0.98 | entrance: 0.98 | celebrate: 1.2

// Opacity
interactive: 0.8 | disabled: 0.5 | entrance: 0
```

---

## Component → spring mapping

| Component type string | Spring | Hierarchy |
|---|---|---|
| `'ICON'`, `'BADGE'`, `'CHECKBOX'` | `tight` | QUICK |
| `'BUTTON'`, `'CARD'`, `'FORM'`, `'LIST_ITEM'` | `snappy` | STANDARD |
| `'NAVIGATION'`, `'MODAL'` | `smooth` | MEGA |
| `'SUCCESS'`, `'EMPTY_STATE'` | `playful` | MEGA (celebrations) |

**Always use `getSpringForComponent('TYPE')` — never inline the spring values.**

---

## Framer Motion usage patterns

### Button / card press (STANDARD)

```tsx
import { motion } from 'framer-motion'
import { MOTION_TOKENS, getSpringForComponent } from '@/modules/utils/animations'

<motion.div
  whileTap={{ scale: MOTION_TOKENS.scale.press }}
  transition={getSpringForComponent('BUTTON')}
>
  {children}
</motion.div>
```

### List stagger entrance (STANDARD)

```tsx
import { AnimatePresence, motion } from 'framer-motion'
import { MOTION_TOKENS, getSpringForComponent, getStaggerDelay } from '@/modules/utils/animations'

<AnimatePresence>
  {items.map((item, i) => (
    <motion.div
      key={item.id}
      initial={{ opacity: MOTION_TOKENS.opacity.entrance, scale: MOTION_TOKENS.scale.entrance, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ ...getSpringForComponent('LIST_ITEM'), delay: i * getStaggerDelay(items.length) }}
    />
  ))}
</AnimatePresence>
```

### Modal / screen transition (MEGA)

```tsx
<AnimatePresence>
  {visible && (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={getSpringForComponent('MODAL')}
    />
  )}
</AnimatePresence>
```

### Draft-complete celebration (playful)

```tsx
<motion.div
  animate={{ scale: [1, MOTION_TOKENS.scale.celebrate, 1] }}
  transition={getSpringForComponent('SUCCESS')}
/>
```

### Turn badge pulse (QUICK)

```tsx
<motion.div
  animate={{ scale: [1, 1.05, 1] }}
  transition={{ ...getSpringForComponent('BADGE'), repeat: Infinity, repeatDelay: 1 }}
/>
```

---

## Animation hierarchy in this app

| Screen / Element | Hierarchy | Spring |
|---|---|---|
| Screen transitions | MEGA | `smooth` |
| Draft-complete celebration | MEGA | `playful` |
| Modals, sheets | MEGA | `smooth` |
| Buttons, position cards | STANDARD | `snappy` |
| Player list stagger entrance | STANDARD | `snappy` |
| Lobby player join indicator | STANDARD | `snappy` |
| Turn badge pulse | QUICK | `tight` |
| Pick confirmed checkmark | QUICK | `tight` |
| Icons, badges | QUICK | `tight` |

---

## Anti-patterns — violations

- ❌ Hardcoded `duration`, `damping`, `stiffness`, `mass` values in `transition={}`
- ❌ `scale > 1.2` — the overshoot guard; beyond this feels broken
- ❌ Animating `width`, `height`, `padding`, `margin` — causes layout thrash
- ❌ Animations that prevent the next user tap until they finish
- ❌ Mismatched hierarchy: playful spring on a button, tight spring on a modal

```ts
// ❌ never do this
transition={{ type: 'spring', damping: 14, stiffness: 180 }}
transition={{ duration: 0.3 }}
animate={{ scale: 1.5 }}  // exceeds 1.2 guard

// ✅ always do this
transition={getSpringForComponent('BUTTON')}
transition={{ ...getSpringForComponent('LIST_ITEM'), delay: i * getStaggerDelay(n) }}
animate={{ scale: MOTION_TOKENS.scale.celebrate }}  // = 1.2, the max
```

---

## Audit approach

When reviewing animated components:

```bash
# Find hardcoded transition durations
grep -n "duration:" app/ components/ games/

# Find hardcoded spring values
grep -n "damping\|stiffness\|mass:" app/ components/ games/

# Find scale overrides that might exceed 1.2
grep -n "scale:" app/ components/ games/
```

For each hit: check if `MOTION_TOKENS` or `getSpringForComponent()` covers it.
If yes, replace. If a token is missing, flag it — don't hard-code a workaround.

---

## Output when auditing

Lead with: `clean` / `N violations` / `MOTION token missing`.

Per finding:
```
<file:line> — <rule> — fix: use <MOTION_TOKENS.x> or getSpringForComponent('TYPE')
```
