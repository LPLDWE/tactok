import { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { Easing, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { IconButton } from './IconButton';

export const SHEET_MAX_WIDTH = 480;

type SheetProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  /** Only rendered while the sheet is open, so its state starts fresh. */
  children: ReactNode;
};

/** A dialog that comes up from the bottom, with the screen still behind it. */
export function Sheet({ isOpen, title, onClose, children }: SheetProps) {
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Android first lays out a modal without the space behind the system bars. With
          the full height from the start, the sheet does not slide too far up. */}
      <View style={[styles.screen, { minHeight: height }]}>
        {/* Screen readers have the close button. */}
        <Pressable
          style={styles.scrim}
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
        />
        <Animated.View
          entering={SlideInDown.duration(280).easing(Easing.out(Easing.cubic))}
          style={[styles.sheet, { maxHeight: height - top - 16 }]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <IconButton
              icon="close"
              color={colors.text}
              label="Close"
              onPress={onClose}
            />
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ paddingBottom: bottom + 20 }}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingLeft: 20,
    paddingRight: 8,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  // Only as tall as its content, until the sheet reaches its maximum.
  scroll: { flexGrow: 0 },
});
