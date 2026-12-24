import * as ImagePicker from 'expo-image-picker';

export type PictureSource = 'camera' | 'library';

export type Picture = {
  uri: string;
  width: number;
  height: number;
  base64: string;
};

/** Has a message that can be shown to the player. */
export class PictureError extends Error {}

/** Returns null if the player changed their mind. */
export async function pickPicture(
  source: PictureSource,
  options: { canCrop: boolean },
): Promise<Picture | null> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      throw new PictureError(
        'Tactok may not use the camera. You can allow it in the settings of your phone.',
      );
    }
  }
  const launch =
    source === 'camera'
      ? ImagePicker.launchCameraAsync
      : ImagePicker.launchImageLibraryAsync;
  const { assets } = await launch({
    mediaTypes: 'images',
    allowsEditing: options.canCrop,
    base64: true,
    quality: 0.7,
  });
  if (!assets) return null;
  const [{ uri, width, height, base64 }] = assets;
  if (!base64) throw new PictureError('This picture could not be opened.');
  return { uri, width, height, base64 };
}
