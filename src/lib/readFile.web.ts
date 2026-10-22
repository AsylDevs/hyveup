/** The bytes of a picked file (a `blob:` or `data:` URL in the browser), for uploading. */
export async function readFileBytes(uri: string): Promise<Uint8Array> {
  const response = await fetch(uri);
  return new Uint8Array(await response.arrayBuffer());
}
