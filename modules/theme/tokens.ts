// eslint-disable-next-line @typescript-eslint/no-require-imports
const rawLight = require('style-dictionary-dlite-tokens/dist/rn/puente/default/light').light
// eslint-disable-next-line @typescript-eslint/no-require-imports
const rawDark = require('style-dictionary-dlite-tokens/dist/rn/puente/default/dark').dark

type RawTokens = typeof rawLight

function buildTokens(raw: RawTokens) {
  return {
    semantic: {
      color: {
        text: {
          primary: raw.tkDliteSemanticColorTextPrimary as string,
          secondary: raw.tkDliteSemanticColorTextSecondary as string,
          tertiary: raw.tkDliteSemanticColorTextTertiary as string,
          onPrimary: raw.tkDliteSemanticColorTextOnPrimary as string,
          onBrand: raw.tkDliteSemanticColorTextOnBrand as string,
        },
        surface: {
          base: raw.tkDliteSemanticColorSurfaceBase as string,
          raised: raw.tkDliteSemanticColorSurfaceRaised as string,
          sunken: raw.tkDliteSemanticColorSurfaceSunken as string,
          overlay: raw.tkDliteSemanticColorSurfaceOverlay as string,
        },
        action: {
          primary: raw.tkDliteSemanticColorActionPrimary as string,
          secondary: raw.tkDliteSemanticColorActionSecondary as string,
        },
        feedback: {
          success: raw.tkDliteSemanticColorFeedbackSuccess as string,
          danger: raw.tkDliteSemanticColorFeedbackDanger as string,
          warning: raw.tkDliteSemanticColorFeedbackWarning as string,
          info: raw.tkDliteSemanticColorFeedbackInfo as string,
        },
        border: raw.tkDliteSemanticColorBorder as string,
        muted: raw.tkDliteSemanticColorMuted as string,
      },
      spacing: {
        xxxs: raw.tkDliteSemanticSpacingXxxs as number,
        xxs: raw.tkDliteSemanticSpacingXxs as number,
        xs: raw.tkDliteSemanticSpacingXs as number,
        sm: raw.tkDliteSemanticSpacingSm as number,
        md: raw.tkDliteSemanticSpacingMd as number,
        lg: raw.tkDliteSemanticSpacingLg as number,
        xl: raw.tkDliteSemanticSpacingXl as number,
        xxl: raw.tkDliteSemanticSpacingXxl as number,
        xxxl: raw.tkDliteSemanticSpacingXxxl as number,
      },
      borderRadius: {
        sm: raw.tkDliteSemanticBorderRadiusSm as number,
        md: raw.tkDliteSemanticBorderRadiusMd as number,
        lg: raw.tkDliteSemanticBorderRadiusLg as number,
        full: raw.tkDliteSemanticBorderRadiusFull as number,
      },
      elevation: {
        low: raw.tkDliteSemanticElevationLow as string,
        medium: raw.tkDliteSemanticElevationMedium as string,
        high: raw.tkDliteSemanticElevationHigh as string,
      },
      typography: {
        size: {
          xs: raw.tkDliteSemanticTypographySize100 as number,
          sm: raw.tkDliteSemanticTypographySize200 as number,
          md: raw.tkDliteSemanticTypographySize300 as number,
          'md-lg': (raw.tkDliteSemanticTypographySize350 ?? 15) as number,
          base: raw.tkDliteSemanticTypographySize400 as number,
          lg: raw.tkDliteSemanticTypographySize500 as number,
          xl: raw.tkDliteSemanticTypographySize600 as number,
          '2xl': raw.tkDliteSemanticTypographySize700 as number,
          '3xl': raw.tkDliteSemanticTypographySize800 as number,
          '4xl': raw.tkDliteSemanticTypographySize900 as number,
          '5xl': raw.tkDliteSemanticTypographySize1000 as number,
        },
        letterSpacing: {
          tight: (raw.tkDliteSemanticTypographyLetterSpacingTight ?? -0.32) as number,
          normal: (raw.tkDliteSemanticTypographyLetterSpacingNormal ?? 0) as number,
          wide: (raw.tkDliteSemanticTypographyLetterSpacingWide ?? 0.4) as number,
          wider: (raw.tkDliteSemanticTypographyLetterSpacingWider ?? 0.8) as number,
          widest: (raw.tkDliteSemanticTypographyLetterSpacingWidest ?? 1.6) as number,
          code: (raw.tkDliteSemanticTypographyLetterSpacingCode ?? 8) as number,
        },
        lineHeight: {
          tight: (raw.tkDliteSemanticTypographyLineHeightTight ?? 1.1) as number,
          snug: (raw.tkDliteSemanticTypographyLineHeightSnug ?? 1.25) as number,
          normal: (raw.tkDliteSemanticTypographyLineHeightNormal ?? 1.5) as number,
          relaxed: (raw.tkDliteSemanticTypographyLineHeightRelaxed ?? 1.625) as number,
        },
      },
    },
  }
}

export type Tokens = ReturnType<typeof buildTokens>

export const tokens = {
  light: buildTokens(rawLight),
  dark: buildTokens(rawDark),
}

export const getTokens = (mode: 'light' | 'dark'): Tokens => tokens[mode] ?? tokens.light
