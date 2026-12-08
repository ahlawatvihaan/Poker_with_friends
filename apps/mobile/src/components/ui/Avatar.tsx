import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function Avatar({
  name,
  size = 'md',
  tone = 'accent',
}: {
  name: string;
  size?: AvatarSize;
  tone?: 'accent' | 'neutral';
}) {
  return (
    <View style={[styles.avatar, sizeStyles[size], toneStyles[tone]]}>
      <Text style={[styles.text, sizeTextStyles[size], textStyles[tone]]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  text: {
    fontFamily: fonts.heading,
    letterSpacing: 0.4,
  },
  accent: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.borderStrong,
  },
  neutral: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
  },
  accentText: {
    color: colors.accent,
  },
  neutralText: {
    color: colors.textDim,
  },
  xs: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
  },
  sm: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
  },
  md: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
  },
  lg: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
  },
  xl: {
    width: 58,
    height: 58,
    borderRadius: radius.pill,
  },
  xsText: {
    fontSize: 9,
  },
  smText: {
    fontSize: 11,
  },
  mdText: {
    fontSize: 13,
  },
  lgText: {
    fontSize: 15,
  },
  xlText: {
    fontSize: 18,
  },
});

const sizeStyles = {
  xs: styles.xs,
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
} as const;

const sizeTextStyles = {
  xs: styles.xsText,
  sm: styles.smText,
  md: styles.mdText,
  lg: styles.lgText,
  xl: styles.xlText,
} as const;

const toneStyles = {
  accent: styles.accent,
  neutral: styles.neutral,
} as const;

const textStyles = {
  accent: styles.accentText,
  neutral: styles.neutralText,
} as const;
