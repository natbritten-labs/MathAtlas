/** A blank picture to write pixels into, or null where there is no canvas support. */
export const blankImage = (width: number, height: number): ImageData | null => (typeof ImageData === 'undefined' ? null : new ImageData(width, height));
