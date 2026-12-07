import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, radius, spacing, type } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  leftIcon,
  accessibilityLabel,
  style,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      hitSlop={size === 'sm' ? 6 : 2}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        variantStyles[variant],
        fullWidth && styles.fullWidth,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        {leftIcon}
        <Text
          style={[
            styles.label,
            sizeLabelStyles[size],
            labelStyles[variant],
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="secondary" />;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  label: {
    textAlign: 'center',
    ...type.bodyStrong,
    fontFamily: fonts.label,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  primary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
  },
  soft: {
    backgroundColor: colors.feltDark,
    borderColor: colors.borderStrong,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  primaryLabel: {
    color: colors.accentText,
  },
  secondaryLabel: {
    color: colors.text,
  },
  softLabel: {
    color: colors.accentStrong,
  },
  ghostLabel: {
    color: colors.textDim,
  },
  dangerLabel: {
    color: colors.danger,
  },
  sm: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
  },
  md: {
    minHeight: 52,
  },
  lg: {
    minHeight: 58,
    paddingHorizontal: spacing.xl,
  },
  smLabel: {
    fontSize: 12,
    lineHeight: 17,
  },
  mdLabel: {
    fontSize: 13,
    lineHeight: 19,
  },
  lgLabel: {
    fontSize: 14,
    lineHeight: 21,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.75,
  },
});

const sizeStyles = StyleSheet.create({
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
});

const sizeLabelStyles = {
  sm: styles.smLabel,
  md: styles.mdLabel,
  lg: styles.lgLabel,
} as const;

const variantStyles = {
  primary: styles.primary,
  secondary: styles.secondary,
  soft: styles.soft,
  ghost: styles.ghost,
  danger: styles.danger,
} as const;

const labelStyles = {
  primary: styles.primaryLabel,
  secondary: styles.secondaryLabel,
  soft: styles.softLabel,
  ghost: styles.ghostLabel,
  danger: styles.dangerLabel,
} as const;
