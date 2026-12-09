/** A downloaded picture (base64) as a `data:` URL the browser's image tools can open. */
export function imageFromBase64(data: string, type: string): string {
  return `data:${type};base64,${data}`;
}
