import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';
import {
  Picture,
  PictureError,
  pickPicture,
  PictureSource,
} from './pickPicture';

type SourceStepProps = {
  /** Why the last try did not work. */
  message: string | null;
  onPicture: (picture: Picture) => void;
  onByHand: () => void;
};

/** Where the position comes from. */
export function SourceStep(props: SourceStepProps) {
  const { message, onPicture, onByHand } = props;
  const [error, setError] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  async function pick(source: PictureSource) {
    setIsPicking(true);
    setError(null);
    try {
      const picture = await pickPicture(source, { canCrop: false });
      if (picture) onPicture(picture);
    } catch (reason) {
      console.warn('Could not get a picture', reason);
      setError(
        reason instanceof PictureError
          ? reason.message
          : 'This picture could not be opened.',
      );
    }
    setIsPicking(false);
  }

  const problem = error ?? message;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {problem && (
        <Text style={styles.problem} accessibilityLiveRegion="polite">
          {problem}
        </Text>
      )}
      <View style={styles.list}>
        <Choice
          icon="photo-camera"
          title="Take a photo"
          text="Of a diagram in a book or on a screen."
          onPress={isPicking ? undefined : () => pick('camera')}
        />
        <View style={styles.line} />
        <Choice
          icon="image"
          title="Choose a picture"
          text="A screenshot or a photo you already have."
          onPress={isPicking ? undefined : () => pick('library')}
        />
        <View style={styles.line} />
        <Choice
          icon="touch-app"
          title="Set up the board"
          text="Place the pieces yourself."
          onPress={onByHand}
        />
      </View>
      <Text style={styles.note}>
        Pictures are read on this device and never leave it.
      </Text>
    </ScrollView>
  );
}

type ChoiceProps = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  text: string;
  /** Without a handler the choice is disabled. */
  onPress?: () => void;
};

function Choice({ icon, title, text, onPress }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        pressed && styles.pressed,
        !onPress && styles.disabled,
      ]}
    >
      <MaterialIcons name={icon} size={28} color={colors.accent} />
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  list: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  line: { height: 1, marginLeft: 66, backgroundColor: colors.border },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  pressed: { backgroundColor: colors.surfacePressed },
  disabled: { opacity: 0.5 },
  words: { flex: 1 },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  text: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  problem: {
    color: colors.error,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
  },
});
