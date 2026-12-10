import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_PLAYERS, type TablePlayer, type TableState } from '@poker/protocol';
import { colors, fonts } from '@/theme';
import { ChipStack } from './ChipStack';
import { PlayingCard, type PlayingCardSize } from './PlayingCard';
import { SeatPlaque } from './SeatPlaque';

const TABLE_SOURCE = require('../../../assets/table/table.jpg');

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function relativeSeat(player: TablePlayer, selfSeat: number): number {
  return (player.seat - selfSeat + MAX_PLAYERS) % MAX_PLAYERS;
}

type StageSize = { width: number; height: number };

export function TableStage({
  table,
  secondsLeft,
}: {
  table: TableState;
  secondsLeft?: number | null;
}) {
  const [size, setSize] = useState<StageSize>({ width: 844, height: 390 });
  const { width, height } = size;

  const scale = clamp(Math.min(width / 844, height / 390), 0.82, 1.2);
  const compact = height < 380;
  const selfCardSize: PlayingCardSize = compact ? 'sm' : 'md';
  // Full-bleed table: cover the landscape viewport instead of letterboxing the
  // 16:9 artwork. The source image is cropped at the top and bottom.
  const frameWidth = width;
  const frameHeight = height;
  const frameX = 0;
  const frameY = 0;

  const self = table.players.find((player) => player.id === table.selfId) ?? null;
  const selfSeat = self?.seat ?? 0;
  const opponents = table.players
    .filter((player) => player.id !== table.selfId)
    .sort((a, b) => relativeSeat(a, selfSeat) - relativeSeat(b, selfSeat));
  const communityCardSize: PlayingCardSize = compact ? 'xs' : 'md';
  const opponentCardSize: PlayingCardSize = compact ? 'xxs' : 'xs';
  const communityTop = frameY + frameHeight * (compact ? 0.35 : 0.355);

  const centreX = frameX + frameWidth / 2;
  const centreY = frameY + frameHeight * 0.44;
  const radiusX = frameWidth * 0.45;
  const radiusY = frameHeight * 0.25;
  const seatWidth = (isSelf: boolean) => (isSelf ? 132 : 112) * scale;

  const seatPoint = (index: number, count: number) => {
    const span = count >= 6 ? 300 : 240;
    const start = 270 - span / 2;
    const angle = ((start + (span * (index + 0.5)) / Math.max(1, count)) * Math.PI) / 180;
    const x = centreX + radiusX * Math.cos(angle);
    const y = centreY + radiusY * Math.sin(angle);
    const plaqueWidth = seatWidth(false);
    return {
      x: clamp(
        x,
        frameX + plaqueWidth / 2 + 4,
        frameX + frameWidth - plaqueWidth / 2 - 4,
      ),
      y: clamp(y, frameY + frameHeight * 0.12, frameY + frameHeight * 0.72),
    };
  };

  const showSelfCards = Boolean(self?.inHand && !self.folded);
  const selfHole = self?.holeCards ?? [];

  return (
    <View
      style={styles.stage}
      onLayout={(event) => {
        const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
        if (nextWidth > 0 && nextHeight > 0) {
          setSize({ width: nextWidth, height: nextHeight });
        }
      }}
    >
      <Image
        source={TABLE_SOURCE}
        contentFit="cover"
        blurRadius={54}
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.backdropScrim} />
      <View pointerEvents="none" style={styles.stageGlowA} />
      <View pointerEvents="none" style={styles.stageGlowB} />

      <View
        style={{
          position: 'absolute',
          left: frameX,
          top: frameY,
          width: frameWidth,
          height: frameHeight,
        }}
      >
        <Image
          source={TABLE_SOURCE}
          contentFit="cover"
          transition={220}
          accessible={false}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.tableShade} />
      </View>

      <View
        style={[
          styles.community,
          {
            top: communityTop,
            gap: compact ? 4 : 5,
          },
        ]}
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <PlayingCard
            key={index}
            card={table.communityCards[index]}
            size={communityCardSize}
            rotate={[-3, -1.5, 0, 1.5, 3][index]}
          />
        ))}
      </View>

      {opponents.map((player, index) => {
        const point = seatPoint(index, opponents.length);
        const plaqueWidth = seatWidth(false);
        const plaqueHeight = 34 * scale;
        const inwardX = (centreX - point.x) * 0.3;
        const inwardY = (centreY - point.y) * 0.3;
        const cards = player.holeCards ?? [];
        const inHand = player.inHand && !player.folded;

        return (
          <View key={player.id}>
            <View
              style={{
                position: 'absolute',
                left: point.x,
                top: point.y,
                transform: [
                  { translateX: -plaqueWidth / 2 },
                  { translateY: -plaqueHeight / 2 },
                ],
              }}
            >
              <SeatPlaque
                player={player}
                table={table}
                scale={scale}
                secondsLeft={table.toActId === player.id ? secondsLeft : null}
              />
            </View>

            {inHand ? (
              <View
                style={{
                  position: 'absolute',
                  left: point.x + inwardX,
                  top: point.y + inwardY,
                  flexDirection: 'row',
                  gap: 3,
                  transform: [{ translateX: compact ? -19 : -25 }],
                }}
              >
                {[0, 1].map((cardIndex) =>
                  cards[cardIndex] ? (
                    <PlayingCard
                      key={cardIndex}
                      card={cards[cardIndex]}
                      size={opponentCardSize}
                      rotate={cardIndex === 0 ? -7 : 7}
                      dimmed={player.folded}
                    />
                  ) : (
                    <PlayingCard
                      key={cardIndex}
                      faceDown
                      size={opponentCardSize}
                      rotate={cardIndex === 0 ? -7 : 7}
                      dimmed={player.folded}
                    />
                  ),
                )}
              </View>
            ) : null}
          </View>
        );
      })}

      <View style={[styles.pot, { left: frameX + frameWidth * 0.77, top: frameY + frameHeight * 0.36 }]}>
        <Text style={[styles.potLabel, { fontSize: Math.max(8, 9 * scale) }]}>POT</Text>
        <Text style={[styles.potValue, { fontSize: Math.max(14, 18 * scale) }]}>
          {table.pot.toLocaleString()}
        </Text>
        <ChipStack amount={table.pot} size={0.86 * scale} columns={3} />
      </View>

      {self ? (
        <>
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: frameY + frameHeight * (compact ? 0.5 : 0.525),
              alignItems: 'center',
            }}
          >
            <SeatPlaque
              player={self}
              table={table}
              scale={scale}
              secondsLeft={table.toActId === self.id ? secondsLeft : null}
              dense
            />
          </View>

          {showSelfCards ? (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: frameY + frameHeight * (compact ? 0.62 : 0.61),
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: compact ? 5 : 8,
              }}
            >
              {[0, 1].map((cardIndex) => (
                <PlayingCard
                  key={cardIndex}
                  card={selfHole[cardIndex]}
                  size={selfCardSize}
                  rotate={cardIndex === 0 ? -4 : 4}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: '#050305',
    overflow: 'hidden',
  },
  backdropScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 3, 5, 0.55)',
  },
  stageGlowA: {
    position: 'absolute',
    top: -120,
    left: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(198, 161, 91, 0.05)',
  },
  stageGlowB: {
    position: 'absolute',
    bottom: -120,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(126, 30, 41, 0.16)',
  },
  tableShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(4, 2, 4, 0.08)',
  },
  community: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pot: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(198, 161, 91, 0.32)',
    backgroundColor: 'rgba(8, 5, 8, 0.72)',
  },
  potLabel: {
    fontFamily: fonts.label,
    letterSpacing: 1.4,
    color: colors.muted,
  },
  potValue: {
    fontFamily: fonts.heading,
    color: colors.accentStrong,
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 4,
  },
});
