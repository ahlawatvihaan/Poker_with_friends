import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIVACY_URL, TERMS_URL } from '@/lib/legal';
import { colors, radius, spacing, type } from '@/theme';

function openLink(url: string, label: string): void {
  if (!url) {
    Alert.alert(
      `${label} unavailable`,
      `The ${label.toLowerCase()} link is not configured in this build.`,
    );
    return;
  }

  void Linking.openURL(url).catch(() => {
    Alert.alert(`Could not open ${label}`, 'Check your connection and try again.');
  });
}

export function ConsentField({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel="I am 18 or older and accept the Terms and Privacy Policy"
        onPress={() => onChange(!checked)}
        hitSlop={8}
        style={[styles.box, checked && styles.boxChecked]}
      >
        {checked ? <Text style={styles.check}>✓</Text> : null}
      </Pressable>

      <Text style={styles.copy}>
        I am 18 or older and accept the{' '}
        <Text
          accessibilityRole="link"
          onPress={() => openLink(TERMS_URL, 'Terms')}
          style={styles.link}
        >
          Terms
        </Text>{' '}
        and{' '}
        <Text
          accessibilityRole="link"
          onPress={() => openLink(PRIVACY_URL, 'Privacy Policy')}
          style={styles.link}
        >
          Privacy Policy
        </Text>
        . Chips are play money only.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  check: {
    color: colors.accent,
    fontSize: 16,
    lineHeight: 20,
  },
  copy: {
    ...type.small,
    color: colors.textDim,
    flex: 1,
  },
  link: {
    color: colors.accent,
    textDecorationLine: 'underline',
  },
});
