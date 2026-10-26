import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

import { ApiError } from '@/api/types';
import { COVER_QUALITY, MAX_UPLOAD_BYTES, scaledSize, squareCrop } from '@/lib/upload';

/** A photo ready for upload: a JPEG, scaled down, with its bytes as base64. */
export type PreparedImage = { uri: string; base64: string; width: number; height: number };

/**
 * Scales a picked photo down to the cover size and re-encodes it as JPEG, so uploads stay small
 * (a phone photo goes from several MB to a few hundred kB) and HEIC/PNG become JPEG.
 */
export async function prepareCover(uri: string, width?: number, height?: number): Promise<PreparedImage> {
  try {
    const context = ImageManipulator.manipulate(uri);
    const target = width && height ? scaledSize(width, height) : null;
    if (target) context.resize(target);
    const image = await context.renderAsync();
    // Pickers on some platforms don't report the size; scale after loading then.
    if (!target) {
      const late = scaledSize(image.width, image.height);
      if (late) {
        const scaled = await ImageManipulator.manipulate(uri).resize(late).renderAsync();
        return await save(scaled);
      }
    }
    return await save(image);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('Das Bild konnte nicht verarbeitet werden. Bitte wähle ein anderes.', 'unknown');
  }
}

/**
 * A profile picture or logo: the centred square of the picked photo, scaled to at most 512 px and
 * saved as JPEG (a few dozen kB).
 */
export async function preparePhoto(uri: string, width?: number, height?: number): Promise<PreparedImage> {
  try {
    let w = width;
    let h = height;
    // Pickers on some platforms don't report the size; load the picture once to learn it.
    if (!(w && h)) {
      const loaded = await ImageManipulator.manipulate(uri).renderAsync();
      w = loaded.width;
      h = loaded.height;
    }
    const square = squareCrop(w, h);
    if (!square) throw new Error('No image size');
    const image = await ImageManipulator.manipulate(uri)
      .crop(square.crop)
      .resize({ width: square.size, height: square.size })
      .renderAsync();
    return await save(image);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('Das Bild konnte nicht verarbeitet werden. Bitte wähle ein anderes.', 'unknown');
  }
}

async function save(image: ImageRef): Promise<PreparedImage> {
  const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: COVER_QUALITY, base64: true });
  if (!result.base64) throw new Error('No image data');
  if ((result.base64.length * 3) / 4 > MAX_UPLOAD_BYTES) {
    throw new ApiError('Das Bild ist zu groß. Bitte wähle ein kleineres.', 'unknown');
  }
  return { uri: result.uri, base64: result.base64, width: result.width, height: result.height };
}
