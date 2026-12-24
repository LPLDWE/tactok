import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '../../components/IconButton';
import { colors, fonts } from '../../theme';
import { OfflinePuzzles } from './OfflinePuzzles';

type SettingsModalProps = { isOpen: boolean; onClose: () => void };

/** Lies above the training, so that no swipe position is lost. */
export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { paddingTop: top }]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Settings
          </Text>
          <IconButton
            icon="close"
            color={colors.text}
            label="Close"
            onPress={onClose}
          />
        </View>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: bottom + 24 },
          ]}
        >
          <OfflinePuzzles />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  content: { paddingTop: 12, paddingHorizontal: 20 },
});
