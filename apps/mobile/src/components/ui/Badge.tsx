import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, spacing } from '@/theme';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'danger' | 'info';

export function Badge({
  label,
  tone = 'neutral',
  dot = false,
}: {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return (
    <View style={[styles.badge, toneStyles[tone]]}>
      {dot ? <View style={[styles.dot, dotStyles[tone]]} /> : null}
      <Text style={[styles.text, textStyles[tone]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  text: {
    fontFamily: fonts.label,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  neutral: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
  },
  accent: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.borderStrong,
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(143, 169, 140, 0.35)',
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(215, 122, 110, 0.35)',
  },
  info: {
    backgroundColor: 'rgba(142, 168, 181, 0.14)',
    borderColor: 'rgba(142, 168, 181, 0.35)',
  },
  neutralText: {
    color: colors.muted,
  },
  accentText: {
    color: colors.accent,
  },
  successText: {
    color: colors.success,
  },
  dangerText: {
    color: colors.danger,
  },
  infoText: {
    color: colors.info,
  },
  neutralDot: {
    backgroundColor: colors.muted,
  },
  accentDot: {
    backgroundColor: colors.accent,
  },
  successDot: {
    backgroundColor: colors.success,
  },
  dangerDot: {
    backgroundColor: colors.danger,
  },
  infoDot: {
    backgroundColor: colors.info,
  },
});

const toneStyles = {
  neutral: styles.neutral,
  accent: styles.accent,
  success: styles.success,
  danger: styles.danger,
  info: styles.info,
} as const;

const textStyles = {
  neutral: styles.neutralText,
  accent: styles.accentText,
  success: styles.successText,
  danger: styles.dangerText,
  info: styles.infoText,
} as const;

const dotStyles = {
  neutral: styles.neutralDot,
  accent: styles.accentDot,
  success: styles.successDot,
  danger: styles.dangerDot,
  info: styles.infoDot,
} as const;
