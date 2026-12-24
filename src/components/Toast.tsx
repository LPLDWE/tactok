import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useEffectEvent } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { colors, fonts } from '../theme';

/** Long enough to read two lines. */
const VISIBLE_MS = 5000;

type ToastProps = {
  message: string;
  /** The space to the bottom of the screen. */
  bottom: number;
  /** After a few seconds, or on a tap. */
  onHide: () => void;
};

/** Says what went wrong. Needs a new key for every message, to start again. */
export function Toast({ message, bottom, onHide }: ToastProps) {
  const hide = useEffectEvent(onHide);

  useEffect(() => {
    const timer = setTimeout(() => hide(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(150)}
      style={[styles.place, { bottom }]}
    >
      <Pressable
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        onPress={onHide}
        style={styles.toast}
      >
        <MaterialIcons name="error-outline" size={24} color={colors.error} />
        <Text style={styles.text}>{message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    maxWidth: 480,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 20,
    borderRadius: 18,
    backgroundColor: colors.surfacePressed,
  },
  text: {
    flexShrink: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
});
