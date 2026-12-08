export const colors = {
  background: '#0C090D',
  backgroundAlt: '#141015',
  surface: '#1C1519',
  surfaceAlt: '#251A1D',
  surfaceRaised: '#332327',
  border: '#4C382E',
  borderStrong: '#8A6A3F',
  accent: '#C6A15B',
  accentStrong: '#E0C17E',
  accentSoft: 'rgba(198, 161, 91, 0.14)',
  accentText: '#1B1209',
  text: '#F0E5D0',
  textDim: '#D2C3AB',
  muted: '#A79A8C',
  danger: '#D77A6E',
  dangerSoft: 'rgba(165, 55, 60, 0.18)',
  success: '#8FA98C',
  successSoft: 'rgba(143, 169, 140, 0.14)',
  info: '#8EA8B5',
  white: '#FFFFFF',
  black: '#000000',
  felt: '#4A101B',
  feltDark: '#25080F',
  feltLight: '#6A1B29',
  card: '#EEE2C8',
  cardBorder: '#B99A64',
  cardRed: '#8E2430',
  cardInk: '#F2E7D2',
  cardInkDim: '#9C9182',
  cardRedInk: '#E35A63',
  cardFace: '#0A090C',
  cardFaceEdge: 'rgba(198, 161, 91, 0.48)',
  cardFaceEdgeRed: 'rgba(227, 90, 99, 0.62)',
  tableScrim: 'rgba(6, 4, 7, 0.78)',
  tableScrimStrong: 'rgba(6, 4, 7, 0.92)',
  plaque: 'rgba(10, 7, 10, 0.86)',
  plaqueBorder: 'rgba(198, 161, 91, 0.46)',
  chip: '#C6A15B',
  chipLight: '#E3C689',
  chipDark: '#7C5A2F',
  chipRed: '#7E1E29',
  overlay: 'rgba(5, 3, 6, 0.82)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radius = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 10,
  pill: 999,
} as const;

export const fonts = {
  display: 'Cinzel_800ExtraBold',
  heading: 'Cinzel_700Bold',
  headingMedium: 'Cinzel_600SemiBold',
  body: 'EBGaramond_400Regular',
  bodyMedium: 'EBGaramond_500Medium',
  bodyStrong: 'EBGaramond_600SemiBold',
  label: 'Cinzel_700Bold',
} as const;

export const type = {
  display: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: 0.2,
  },
  h1: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 35,
    letterSpacing: 0.2,
  },
  h2: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 29,
  },
  h3: {
    fontFamily: fonts.headingMedium,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 24,
  },
  bodyStrong: {
    fontFamily: fonts.bodyStrong,
    fontSize: 17,
    lineHeight: 24,
  },
  small: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 17,
  },
  label: {
    fontFamily: fonts.label,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.5,
  },
} as const;

export const shadows = {
  card: {
    shadowColor: colors.black,
    shadowOpacity: 0.36,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  floating: {
    shadowColor: colors.black,
    shadowOpacity: 0.5,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
} as const;

export const layout = {
  maxWidth: 560,
  pagePadding: spacing.lg,
} as const;
