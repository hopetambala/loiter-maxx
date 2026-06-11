export const MOTION_TOKENS = {
  duration: {
    instant: 0,
    micro: 80,
    quick: 150,
    snappy: 200,
    base: 300,
    substantial: 400,
    slow: 500,
    xslow: 700,
  },
  spring: {
    tight:   { damping: 20, stiffness: 250, mass: 0.6 },
    snappy:  { damping: 14, stiffness: 180, mass: 0.8 },
    smooth:  { damping: 18, stiffness: 120, mass: 1.0 },
    playful: { damping: 8,  stiffness: 60,  mass: 1.0 },
  },
  scale: {
    press: 0.95,
    micro: 0.98,
    entrance: 0.98,
    pulse: 1.06,
    celebrate: 1.2,
  },
  opacity: {
    interactive: 0.8,
    disabled: 0.5,
    backdrop: 0.5,
    entrance: 0,
  },
} as const

type SpringPreset = keyof typeof MOTION_TOKENS.spring

const COMPONENT_SPRING_MAP: Record<string, SpringPreset> = {
  ICON: 'tight',
  BADGE: 'tight',
  CHECKBOX: 'tight',
  BUTTON: 'snappy',
  CARD: 'snappy',
  FORM: 'snappy',
  LIST_ITEM: 'snappy',
  NAVIGATION: 'smooth',
  MODAL: 'smooth',
  SUCCESS: 'playful',
  EMPTY_STATE: 'playful',
}

/** Returns spring config for use with reanimated's withSpring(value, cfg). */
export const getSpringForComponent = (componentType: string) =>
  MOTION_TOKENS.spring[COMPONENT_SPRING_MAP[componentType.toUpperCase()] ?? 'snappy']

/** Returns stagger delay in milliseconds for use with reanimated's .delay(ms). */
export const getStaggerDelay = (itemCount = 1): number =>
  Math.max(20, Math.min(50, 500 / itemCount))
