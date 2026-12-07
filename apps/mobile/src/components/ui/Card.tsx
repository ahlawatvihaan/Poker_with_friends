import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius, shadows, spacing, type } from '@/theme';

export type CardVariant = 'default' | 'muted' | 'accent' | 'felt' | 'flush';

export function Card({
  children,
  variant = 'default',
  style,
}: {
  children: ReactNode;
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, variantStyles[variant], style]}>{children}</View>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  style,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.header, style]}>
      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  muted: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
  accent: {
    backgroundColor: colors.feltDark,
    borderColor: colors.accent,
  },
  felt: {
    backgroundColor: colors.felt,
    borderColor: colors.borderStrong,
  },
  flush: {
    padding: 0,
    gap: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: spacing.xxs,
  },
  title: {
    ...type.h3,
    color: colors.text,
  },
  subtitle: {
    ...type.small,
    color: colors.muted,
  },
});

const variantStyles = {
  default: {},
  muted: styles.muted,
  accent: styles.accent,
  felt: styles.felt,
  flush: styles.flush,
} as const;
