import {
  AndroidHaptics,
  impactAsync,
  ImpactFeedbackStyle,
  notificationAsync,
  NotificationFeedbackType,
  performAndroidHapticsAsync,
} from 'expo-haptics';
import { Platform } from 'react-native';

export type Haptic = 'move' | 'solved' | 'wrong';

// Android has its own effects, which respect the vibration settings of the phone.
const ANDROID = {
  move: AndroidHaptics.Context_Click,
  solved: AndroidHaptics.Confirm,
  wrong: AndroidHaptics.Reject,
};

/** Does nothing on devices that cannot vibrate. */
export function vibrate(haptic: Haptic): void {
  play(haptic).catch(() => {});
}

async function play(haptic: Haptic): Promise<void> {
  if (Platform.OS === 'android') {
    await performAndroidHapticsAsync(ANDROID[haptic]);
  } else if (haptic === 'move') {
    await impactAsync(ImpactFeedbackStyle.Light);
  } else {
    await notificationAsync(
      haptic === 'solved'
        ? NotificationFeedbackType.Success
        : NotificationFeedbackType.Error,
    );
  }
}
