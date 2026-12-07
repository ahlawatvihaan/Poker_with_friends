import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Badge } from './Badge';
import { colors, fonts, radius, spacing, type } from '@/theme';

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function SectionHeader({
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
    <View style={[styles.sectionHeader, style]}>
      <View style={styles.sectionText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{message}</Text>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

export function Stat({
  label,
  value,
  align = 'left',
}: {
  label: string;
  value: string | number;
  align?: 'left' | 'right' | 'center';
}) {
  return (
    <View style={[styles.stat, align === 'right' && styles.statRight, align === 'center' && styles.statCenter]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export function ConnectionPill({ connected }: { connected: boolean }) {
  return (
    <Badge
      label={connected ? 'Live' : 'Connecting'}
      tone={connected ? 'success' : 'neutral'}
      dot
    />
  );
}

export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <View style={[styles.brandMark, brandSizeStyles[size]]}>
      <View style={[styles.brandInner, brandInnerStyles[size]]}>
        <Text style={[styles.brandSuit, brandSuitStyles[size]]}>♠</Text>
      </View>
    </View>
  );
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.lockup}>
      <BrandMark size={compact ? 'sm' : 'md'} />
      <View style={styles.lockupText}>
        <Text style={[styles.brandName, compact && styles.brandNameCompact]}>
          Poker With Friends
        </Text>
        {!compact ? <Text style={styles.brandTag}>Private play-money tables</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    width: '100%',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionText: {
    flex: 1,
    gap: spacing.xxs,
  },
  sectionTitle: {
    ...type.h3,
    color: colors.text,
  },
  sectionSubtitle: {
    ...type.small,
    color: colors.muted,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    ...type.h3,
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 360,
  },
  emptyAction: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
    maxWidth: 320,
    width: '100%',
  },
  stat: {
    gap: spacing.xxs,
  },
  statRight: {
    alignItems: 'flex-end',
  },
  statCenter: {
    alignItems: 'center',
  },
  statLabel: {
    ...type.label,
    color: colors.muted,
  },
  statValue: {
    ...type.h2,
    color: colors.accent,
  },
  brandMark: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.feltDark,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  brandInner: {
    flex: 1,
    width: '100%',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandSuit: {
    color: colors.accent,
    fontFamily: fonts.heading,
  },
  brandMarkSm: {
    width: 38,
    height: 38,
  },
  brandMarkMd: {
    width: 52,
    height: 52,
  },
  brandMarkLg: {
    width: 68,
    height: 68,
  },
  brandInnerSm: {
    borderRadius: radius.xs,
  },
  brandInnerMd: {
    borderRadius: radius.sm,
  },
  brandInnerLg: {
    borderRadius: radius.sm,
  },
  brandSuitSm: {
    fontSize: 18,
  },
  brandSuitMd: {
    fontSize: 24,
  },
  brandSuitLg: {
    fontSize: 32,
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  lockupText: {
    gap: 1,
  },
  brandName: {
    ...type.h3,
    color: colors.text,
  },
  brandNameCompact: {
    ...type.bodyStrong,
  },
  brandTag: {
    ...type.caption,
    color: colors.muted,
  },
});

const brandSizeStyles = {
  sm: styles.brandMarkSm,
  md: styles.brandMarkMd,
  lg: styles.brandMarkLg,
} as const;

const brandInnerStyles = {
  sm: styles.brandInnerSm,
  md: styles.brandInnerMd,
  lg: styles.brandInnerLg,
} as const;

const brandSuitStyles = {
  sm: styles.brandSuitSm,
  md: styles.brandSuitMd,
  lg: styles.brandSuitLg,
} as const;
