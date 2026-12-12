import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

export interface ProcessedClothingImage {
  localUri: string;
  base64: string;
}

function getClosetDirectory(): Directory {
  const dir = new Directory(Paths.document, 'closet');
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

/**
 * Resizes an image to a clean JPEG for Gemini Vision & stores it persistently.
 */
export async function prepareAndPersistClothingImage(
  sourceUri: string,
  itemId: string
): Promise<ProcessedClothingImage> {
  const context = ImageManipulator.manipulate(sourceUri);
  context.resize({ width: 960 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.78,
    format: SaveFormat.JPEG,
    base64: true,
  });

  const base64 = saved.base64 ?? '';

  if (Platform.OS === 'web') {
    return {
      localUri: base64 ? `data:image/jpeg;base64,${base64}` : saved.uri,
      base64,
    };
  }

  const closetDir = getClosetDirectory();
  const destFile = new File(closetDir, `${itemId}.jpg`);
  const tempFile = new File(saved.uri);
  await tempFile.copy(destFile, { overwrite: true });

  return {
    localUri: destFile.uri,
    base64,
  };
}

export async function deletePersistedImage(imageUri: string): Promise<void> {
  if (Platform.OS === 'web' || !imageUri.startsWith('file://')) {
    return;
  }
  try {
    const file = new File(imageUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors for already-removed local assets.
  }
}

export async function readPersistedImageBase64(imageUri: string): Promise<string | null> {
  if (imageUri.startsWith('data:image/')) {
    const parts = imageUri.split(',');
    return parts[1] ?? null;
  }
  if (Platform.OS === 'web') return null;

  try {
    const file = new File(imageUri);
    if (!file.exists) return null;
    return await file.base64();
  } catch {
    return null;
  }
}
