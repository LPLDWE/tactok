import { ReactNode, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { colors } from '../theme';

// Springs, so that everything has a weight: it comes to rest a tiny bit too far, and
// leaves with the speed it already has.
const opening = { duration: 380, dampingRatio: 0.82 };
const closing = {
  duration: 260,
  dampingRatio: 1,
  overshootClamping: true,
  // The last bit is off the screen already and would only block the next tap.
  energyThreshold: 1e-4,
};

/** How far a flick carries on, in seconds of its speed. */
const FLICK = 0.15;
/** Pulling up feels heavy, because there is nothing to see. */
const PULL_UP = 0.12;
/** Hides the gap below the content while it is a tiny bit too far up. */
const TAIL_HEIGHT = 120;

type SlideModalProps = {
  isOpen: boolean;
  /** A tap next to the content, or a drag down. */
  onClose: () => void;
  /** The back button of Android. Closes too, unless there is something to go back to. */
  onBack?: () => void;
  /** Called once the content is out of sight. */
  onClosed?: () => void;
  color: string;
  style?: StyleProp<ViewStyle>;
  /** The part at the top that can be dragged down to close. */
  handle?: ReactNode;
  /** Stays until the content is out of sight, and starts fresh the next time. */
  children: ReactNode;
};

/** Everything that opens on top of the screen comes up and leaves the same way. */
export function SlideModal(props: SlideModalProps) {
  const [isMounted, setIsMounted] = useState(props.isOpen);
  if (props.isOpen && !isMounted) setIsMounted(true);
  if (!isMounted) return null;

  function handleClosed() {
    setIsMounted(false);
    props.onClosed?.();
  }
  return <Slide {...props} onClosed={handleClosed} />;
}

function Slide(props: SlideModalProps & { onClosed: () => void }) {
  const { isOpen, onClose, onBack = onClose, onClosed } = props;
  const { color, style, handle, children } = props;
  const { height: screenHeight } = useWindowDimensions();
  /** How far the content is below its place. */
  const offset = useSharedValue(screenHeight);
  const contentHeight = useSharedValue(0);
  const dragStart = useSharedValue(0);

  function handleLayout(height: number) {
    scheduleOnUI(() => {
      'worklet';
      const isFirst = contentHeight.get() === 0;
      contentHeight.set(height);
      if (!isFirst) return;
      offset.set(height);
      offset.set(withSpring(0, opening));
    });
  }

  useEffect(() => {
    scheduleOnUI(() => {
      'worklet';
      // Opens for the first time once the height is known.
      if (contentHeight.get() === 0) {
        if (!isOpen) scheduleOnRN(onClosed);
        return;
      }
      if (isOpen) {
        offset.set(withSpring(0, opening));
      } else if (offset.get() >= contentHeight.get()) {
        scheduleOnRN(onClosed);
      } else {
        offset.set(
          withSpring(contentHeight.get(), closing, (isDone) => {
            if (isDone) scheduleOnRN(onClosed);
          }),
        );
      }
    });
    // Only a change of isOpen moves the content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const drag = usePanGesture({
    enabled: isOpen,
    minDistance: 6,
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      dragStart.set(offset.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = dragStart.get() + event.translationY;
      offset.set(
        next < 0 ? next * PULL_UP : Math.min(next, contentHeight.get()),
      );
    },
    onDeactivate: (event) => {
      'worklet';
      const height = contentHeight.get();
      const end = offset.get() + event.velocityY * FLICK;
      const velocity = event.velocityY;
      if (end > height * 0.4) {
        // Starts at once with the speed of the finger, the effect only goes on.
        if (offset.get() < height) {
          offset.set(withSpring(height, { ...closing, velocity }));
        }
        scheduleOnRN(onClose);
      } else {
        offset.set(withSpring(0, { ...opening, velocity }));
      }
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));
  const scrimStyle = useAnimatedStyle(() => {
    const height = contentHeight.get();
    if (height === 0) return { opacity: 0 };
    return { opacity: Math.min(Math.max(1 - offset.get() / height, 0), 1) };
  });

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onBack}
    >
      {/* A modal is a window of its own, so gestures need their own root. Android first
          lays it out without the space behind the system bars. With the full height
          from the start, the content does not slide too far up. */}
      <GestureHandlerRootView
        style={[styles.screen, { minHeight: screenHeight }]}
        pointerEvents={isOpen ? 'auto' : 'none'}
      >
        <Animated.View style={[styles.scrim, scrimStyle]}>
          {/* Screen readers have the close button. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            accessible={false}
            importantForAccessibility="no"
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          onLayout={({ nativeEvent }) =>
            handleLayout(nativeEvent.layout.height)
          }
          style={[style, { backgroundColor: color }, slideStyle]}
          accessibilityViewIsModal
        >
          <View style={[styles.tail, { backgroundColor: color }]} />
          {handle && (
            <GestureDetector gesture={drag}>
              {/* Android drops views that only group others, but this one is dragged. */}
              <View collapsable={false}>{handle}</View>
            </GestureDetector>
          )}
          {children}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  tail: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    height: TAIL_HEIGHT,
  },
});
