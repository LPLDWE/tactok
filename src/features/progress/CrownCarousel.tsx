import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { RatingCrown } from '../../components/RatingCrown';
import { SHEET_MAX_WIDTH } from '../../components/Sheet';
import { Crown, crownFor, CROWNS } from '../../lib/ranks';
import { colors, fonts } from '../../theme';

const CROWN_SIZE = 144;
const PAGE_WIDTH = 160;

type CrownCarouselProps = {
  rating: number;
  /** Decides which crowns are earned. They stay, even if the rating drops. */
  highestRating: number;
};

/** Swipe through all crowns, the earned ones and the ones still to come. */
export function CrownCarousel({ rating, highestRating }: CrownCarouselProps) {
  const width = Math.min(useWindowDimensions().width, SHEET_MAX_WIDTH);
  const current = crownFor(rating);
  const [startIndex] = useState(() =>
    CROWNS.findIndex(({ name }) => name === current),
  );
  const [index, setIndex] = useState(startIndex);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  /** The crown in the center, with fractions during a swipe. */
  const position = useSharedValue(startIndex);

  const handleScroll = useAnimatedScrollHandler((event) => {
    position.set(event.contentOffset.x / PAGE_WIDTH);
  });

  // The text changes as soon as the next crown is closer to the center.
  useAnimatedReaction(
    () => Math.min(Math.max(Math.round(position.get()), 0), CROWNS.length - 1),
    (next, previous) => {
      if (previous !== null && next !== previous) scheduleOnRN(setIndex, next);
    },
  );

  function describe({ name, from }: (typeof CROWNS)[number]): string {
    if (name === current) return 'Your crown right now';
    if (highestRating >= from) return 'Earned';
    const missing = from - rating;
    return `${missing} ${missing === 1 ? 'point' : 'points'} to go`;
  }

  const selected = CROWNS[index];
  return (
    <View>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        snapToInterval={PAGE_WIDTH}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        // Opens at the current crown. The web ignores contentOffset.
        onContentSizeChange={() =>
          scrollRef.current?.scrollTo({
            x: index * PAGE_WIDTH,
            animated: false,
          })
        }
        contentContainerStyle={{ paddingHorizontal: (width - PAGE_WIDTH) / 2 }}
        scrollEventThrottle={16}
        onScroll={handleScroll}
      >
        {CROWNS.map((crown, page) => (
          <CrownPage
            key={crown.name}
            crown={crown.name}
            label={`${crown.name} crown, ${describe(crown)}`}
            page={page}
            position={position}
            isLocked={highestRating < crown.from}
          />
        ))}
      </Animated.ScrollView>

      {/* Screen readers get the same from the crowns. */}
      <View style={styles.text} aria-hidden>
        <Text style={styles.name}>{selected.name}</Text>
        <Text style={styles.status}>
          {selected.from > 0 && `From ${selected.from}. `}
          {describe(selected)}
        </Text>
      </View>
    </View>
  );
}

type CrownPageProps = {
  crown: Crown;
  /** For screen readers. */
  label: string;
  page: number;
  position: SharedValue<number>;
  isLocked: boolean;
};

function CrownPage(props: CrownPageProps) {
  const { crown, label, page, position, isLocked } = props;
  const style = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(page - position.get()), 1);
    return {
      // Earned crowns keep their full color next to the one in the center.
      opacity: isLocked ? interpolate(distance, [0, 1], [1, 0.45]) : 1,
      transform: [{ scale: interpolate(distance, [0, 1], [1, 0.6]) }],
    };
  });
  return (
    <Animated.View
      style={[styles.page, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <RatingCrown crown={crown} size={CROWN_SIZE} isLocked={isLocked} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { width: PAGE_WIDTH, alignItems: 'center', paddingVertical: 12 },
  text: { alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
  name: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    textTransform: 'capitalize',
  },
  status: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
});
