import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { RatingCrown } from '../../components/RatingCrown';
import { TextButton } from '../../components/TextButton';
import type { Crown } from '../../lib/ranks';
import { colors, fonts } from '../../theme';

type CrownCelebrationProps = {
  /** Null while there is nothing to celebrate. */
  reached: { crown: Crown; rating: number } | null;
  onClose: () => void;
};

/** Covers the screen when the player reaches a higher crown. */
export function CrownCelebration({ reached, onClose }: CrownCelebrationProps) {
  return (
    <Modal
      visible={reached !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.screen}>
        {reached && (
          <>
            <Animated.View entering={ZoomIn.springify().delay(150)}>
              <RatingCrown crown={reached.crown} size={168} />
            </Animated.View>
            <Animated.View
              entering={FadeIn.delay(400)}
              style={styles.message}
              accessibilityLiveRegion="polite"
            >
              <Text style={styles.title} accessibilityRole="header">
                New crown: {reached.crown}
              </Text>
              <Text style={styles.text}>
                Your rating is now {reached.rating}.
              </Text>
              <TextButton label="Continue" onPress={onClose} />
            </Animated.View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.scrim,
  },
  message: { alignItems: 'center', marginTop: 24 },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
    textAlign: 'center',
  },
  text: {
    marginTop: 4,
    marginBottom: 24,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
});
