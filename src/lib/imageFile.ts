import { File, Paths } from 'expo-file-system';

/**
 * A downloaded picture (base64) as something the image tools can open: on iOS and Android a file
 * in the cache (the web version, `imageFile.web.ts`, uses a `data:` URL).
 */
export function imageFromBase64(data: string, type: string): string {
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const file = new File(Paths.cache, `import-${Date.now()}.${ext}`);
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  file.create();
  file.write(bytes);
  return file.uri;
}
