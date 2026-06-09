import { Pressable } from 'react-native'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { MOTION_TOKENS } from '@/modules/utils/animations'

type SpringPreset = keyof typeof MOTION_TOKENS.spring

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>
  springType?: SpringPreset
  children?: React.ReactNode
}

export default function AnimatedPressable({
  style,
  springType = 'snappy',
  children,
  disabled,
  ...rest
}: Props) {
  const scale = useSharedValue(1)
  const cfg = MOTION_TOKENS.spring[springType]

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Pressable
      onPressIn={() => { if (!disabled) scale.value = withSpring(MOTION_TOKENS.scale.press, cfg) }}
      onPressOut={() => { scale.value = withSpring(1, cfg) }}
      disabled={disabled}
      {...rest}
    >
      <Animated.View style={[style, animStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  )
}
