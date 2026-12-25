import { ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { IconButton } from './IconButton';
import { SlideModal } from './SlideModal';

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
    <SlideModal
      isOpen={isOpen}
      onClose={onClose}
      color={colors.surface}
      style={[styles.sheet, { maxHeight: height - top - 16 }]}
      handle={
        <>
          <View style={styles.grip} />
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
        </>
      }
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottom + 20 }}
      >
        {children}
      </ScrollView>
    </SlideModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  // Shows that the sheet can be dragged.
  grip: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    marginTop: 10,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
    opacity: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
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
