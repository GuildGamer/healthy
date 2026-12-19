/** Better Auth must not store a photo as a data URI on the user row. */
export function isInlineProfilePhoto(image: unknown): boolean {
  return typeof image === 'string' && image.startsWith('data:');
}
