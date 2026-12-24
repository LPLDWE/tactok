import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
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

/** Swipe through all crowns, or tap one in the row below to jump to it. */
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
        // The row below says the same and is easier to use with a screen reader.
        aria-hidden
      >
        {CROWNS.map(({ name, from }, page) => (
          <CrownPage
            key={name}
            crown={name}
            page={page}
            position={position}
            isLocked={highestRating < from}
          />
        ))}
      </Animated.ScrollView>

      <View style={styles.text} accessibilityLiveRegion="polite">
        <Text style={styles.name}>{selected.name}</Text>
        <Text style={styles.status}>
          {selected.from > 0 && `From ${selected.from}. `}
          {describe(selected)}
        </Text>
      </View>

      <View style={styles.row}>
        {CROWNS.map((crown, page) => (
          <Pressable
            key={crown.name}
            style={[styles.button, page === index && styles.buttonSelected]}
            accessibilityRole="button"
            accessibilityLabel={`${crown.name} crown, ${describe(crown)}`}
            accessibilityState={{ selected: page === index }}
            onPress={() =>
              scrollRef.current?.scrollTo({ x: page * PAGE_WIDTH })
            }
          >
            <RatingCrown
              crown={crown.name}
              size={28}
              isLocked={highestRating < crown.from}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

type CrownPageProps = {
  crown: Crown;
  page: number;
  position: SharedValue<number>;
  isLocked: boolean;
};

function CrownPage({ crown, page, position, isLocked }: CrownPageProps) {
  const style = useAnimatedStyle(() => {
    const distance = Math.min(Math.abs(page - position.get()), 1);
    return {
      opacity: interpolate(distance, [0, 1], [1, 0.45]),
      transform: [{ scale: interpolate(distance, [0, 1], [1, 0.6]) }],
    };
  });
  return (
    <Animated.View style={[styles.page, style]}>
      <RatingCrown crown={crown} size={CROWN_SIZE} isLocked={isLocked} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { width: PAGE_WIDTH, alignItems: 'center', paddingVertical: 12 },
  text: { alignItems: 'center', paddingHorizontal: 20 },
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
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  button: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
  },
  buttonSelected: { backgroundColor: colors.border },
});
