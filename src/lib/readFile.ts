import { File } from 'expo-file-system';

/** The bytes of a picked file (a `file://` or `content://` URI on iOS and Android), for uploading. */
export async function readFileBytes(uri: string): Promise<Uint8Array> {
  return new File(uri).bytes();
}
