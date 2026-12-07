import { Image } from 'expo-image';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BrandLockup,
  Button,
  Card,
  ConnectionPill,
  Screen,
  SectionHeader,
} from '@/components/ui';
import { PlayingCard } from '@/components/game';
import { useRoomStore } from '@/store/room';
import { colors, fonts, radius, spacing, type } from '@/theme';

function TablePreview() {
  return (
    <View style={styles.preview}>
      <View style={styles.feltOval}>
        <View pointerEvents="none" style={styles.previewSigil}>
          <View style={styles.previewSigilDiamond} />
        </View>
        <View style={styles.previewTop}>
          <View style={styles.potBadge}>
            <Text style={styles.potLabel}>POT</Text>
            <Text style={styles.potValue}>240</Text>
          </View>
          <View style={styles.chipStack}>
            <View style={[styles.chip, styles.chipGold]} />
            <View style={[styles.chip, styles.chipRed]} />
            <View style={[styles.chip, styles.chipDark]} />
          </View>
        </View>
        <View style={styles.community}>
          <Image
            source={require('../../assets/cards/ace-spades.jpg')}
            style={styles.artCard}
            contentFit="cover"
            accessibilityLabel="Ace of spades"
          />
          <Image
            source={require('../../assets/cards/king-hearts.jpg')}
            style={styles.artCard}
            contentFit="cover"
            accessibilityLabel="King of hearts"
          />
          <PlayingCard faceDown size="md" />
          <PlayingCard faceDown size="md" />
          <PlayingCard faceDown size="md" />
        </View>
        <Text style={styles.previewCaption}>Your table. Your crew. Your rules.</Text>
      </View>
    </View>
  );
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={styles.stepText}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepBody}>{text}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const connected = useRoomStore((state) => state.connected);
  const pin = useRoomStore((state) => state.pin);
  const status = useRoomStore((state) => state.status);

  useEffect(() => {
    if (!pin) return;
    if (status === 'in_game') {
      router.replace({ pathname: '/table/[pin]', params: { pin } });
    } else {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  }, [pin, status, router]);

  return (
    <Screen edges={['top', 'bottom']}>
      <View pointerEvents="none" style={styles.glowOne} />
      <View pointerEvents="none" style={styles.glowTwo} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <BrandLockup compact />
          <ConnectionPill connected={connected} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>NO-LIMIT HOLD&apos;EM · PLAY MONEY</Text>
          <Text style={styles.title}>Deal in.{'\n'}Bring your crew.</Text>
          <Text style={styles.lede}>
            Host a private table, share a six-digit PIN, and play poker with
            friends. No accounts, no cash, just chips.
          </Text>
          <View style={styles.actions}>
            <Button
              label="Create a table"
              onPress={() => router.push('/create')}
              size="lg"
              fullWidth
            />
            <Button
              label="Join with PIN"
              onPress={() => router.push('/join')}
              variant="secondary"
              size="lg"
              fullWidth
            />
          </View>
        </View>

        <TablePreview />

        <Card variant="muted">
          <SectionHeader
            title="How it works"
            subtitle="Three taps from group chat to the river."
          />
          <View style={styles.steps}>
            <Step
              number="1"
              title="Create a room"
              text="Pick your blinds, stack, and seats. You are the host."
            />
            <Step
              number="2"
              title="Share the PIN"
              text="Text the six-digit code. Friends join from any phone."
            />
            <Step
              number="3"
              title="Play your hands"
              text="The table runs the dealer, timers, and showdowns."
            />
          </View>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>Play money only</Text>
          <Text style={styles.footerText}>
            Chips have no cash value and cannot be purchased or cashed out.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  glowOne: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 140,
    backgroundColor: 'rgba(198, 161, 91, 0.09)',
  },
  glowTwo: {
    position: 'absolute',
    bottom: 80,
    left: -110,
    width: 240,
    height: 240,
    borderRadius: 130,
    backgroundColor: 'rgba(74, 16, 27, 0.28)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  hero: {
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  eyebrow: {
    ...type.label,
    color: colors.accent,
  },
  title: {
    ...type.display,
    color: colors.text,
  },
  lede: {
    ...type.body,
    color: colors.muted,
    maxWidth: 440,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  preview: {
    borderRadius: radius.lg,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  feltOval: {
    borderRadius: radius.lg,
    backgroundColor: colors.felt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
  },
  previewSigil: {
    position: 'absolute',
    top: 42,
    left: '50%',
    width: 150,
    height: 150,
    marginLeft: -75,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(198, 161, 91, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSigilDiamond: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: 'rgba(198, 161, 91, 0.16)',
    transform: [{ rotate: '45deg' }],
  },
  previewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  potBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    backgroundColor: 'rgba(12, 9, 13, 0.62)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  potLabel: {
    ...type.label,
    color: colors.muted,
  },
  potValue: {
    ...type.bodyStrong,
    color: colors.accent,
  },
  chipStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    marginLeft: -6,
  },
  chipGold: {
    backgroundColor: colors.accent,
    borderColor: colors.accentStrong,
  },
  chipRed: {
    backgroundColor: colors.feltLight,
    borderColor: colors.danger,
  },
  chipDark: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.borderStrong,
  },
  community: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  artCard: {
    width: 44,
    height: 63,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  previewCaption: {
    ...type.caption,
    color: colors.textDim,
    textAlign: 'center',
  },
  steps: {
    gap: spacing.md,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.heading,
  },
  stepText: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    ...type.bodyStrong,
    color: colors.text,
  },
  stepBody: {
    ...type.small,
    color: colors.muted,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.xxs,
    paddingBottom: spacing.md,
  },
  footerTitle: {
    ...type.small,
    color: colors.textDim,
    fontFamily: fonts.headingMedium,
  },
  footerText: {
    ...type.caption,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 360,
  },
});
