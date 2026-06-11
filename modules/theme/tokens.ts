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
          'md-lg': raw.tkDliteSemanticTypographySize350 as number,
          base: raw.tkDliteSemanticTypographySize400 as number,
          lg: raw.tkDliteSemanticTypographySize500 as number,
          xl: raw.tkDliteSemanticTypographySize600 as number,
          '2xl': raw.tkDliteSemanticTypographySize700 as number,
          '3xl': raw.tkDliteSemanticTypographySize800 as number,
          '4xl': raw.tkDliteSemanticTypographySize900 as number,
          '5xl': raw.tkDliteSemanticTypographySize1000 as number,
        },
        letterSpacing: {
          tight: raw.tkDliteSemanticTypographyLetterSpacingTight as number,
          normal: raw.tkDliteSemanticTypographyLetterSpacingNormal as number,
          wide: raw.tkDliteSemanticTypographyLetterSpacingWide as number,
          wider: raw.tkDliteSemanticTypographyLetterSpacingWider as number,
          widest: raw.tkDliteSemanticTypographyLetterSpacingWidest as number,
          code: raw.tkDliteSemanticTypographyLetterSpacingCode as number,
        },
        lineHeight: {
          tight: raw.tkDliteSemanticTypographyLineHeightTight as number,
          snug: raw.tkDliteSemanticTypographyLineHeightSnug as number,
          normal: raw.tkDliteSemanticTypographyLineHeightNormal as number,
          relaxed: raw.tkDliteSemanticTypographyLineHeightRelaxed as number,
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
