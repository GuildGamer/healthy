import body from './athlete-body.json';

/** One body surface, ready to upload: every point follows up to four bones. */
export interface SkinnedPoints {
  position: Int16Array;
  normal: Int8Array;
  bone: Uint8Array;
  weight: Uint8Array;
}

/** Positions are stored as signed 16-bit numbers, this many to the metre. */
export const POSITION_UNITS_PER_METRE = 16_000;

function decodeBytes(base64: string): ArrayBuffer {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) {
    bytes[index] = text.charCodeAt(index);
  }
  return bytes.buffer;
}

/** Graphics chips read four numbers at a time faster than three. */
function padToFour<T extends Int16Array | Int8Array>(source: T, padded: T): T {
  for (let point = 0; point < source.length / 3; point += 1) {
    padded.set(source.subarray(point * 3, point * 3 + 3), point * 4);
  }
  return padded;
}

function decodeSkin(source: {
  position: string;
  normal: string;
  bone: string;
  weight: string;
}): SkinnedPoints {
  const position = new Int16Array(decodeBytes(source.position));
  const normal = new Int8Array(decodeBytes(source.normal));
  return {
    position: padToFour(position, new Int16Array((position.length / 3) * 4)),
    normal: padToFour(normal, new Int8Array((normal.length / 3) * 4)),
    bone: new Uint8Array(decodeBytes(source.bone)),
    weight: new Uint8Array(decodeBytes(source.weight)),
  };
}

export function decodeBody() {
  return {
    /** The contour lines he is drawn with, as closely spaced points. */
    lines: { count: body.lines.count, skin: decodeSkin(body.lines) },
    /** A solid body that is never seen; it hides the lines on his far side. */
    mask: {
      indexCount: body.mask.indexCount,
      index: new Uint16Array(decodeBytes(body.mask.index)),
      skin: decodeSkin(body.mask),
    },
    /** The points on hands, forearms, shins and feet that green threads trail from. */
    threads: {
      count: body.threads.count,
      position: new Int16Array(decodeBytes(body.threads.position)),
      bone: new Uint8Array(decodeBytes(body.threads.bone)),
      weight: new Uint8Array(decodeBytes(body.threads.weight)),
    },
  };
}

export type ThreadAnchors = ReturnType<typeof decodeBody>['threads'];
