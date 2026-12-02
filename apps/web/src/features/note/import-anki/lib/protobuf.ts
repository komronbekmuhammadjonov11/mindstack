/**
 * Just enough protobuf decoding for the two messages Anki stores: the media list and the note
 * type kind. Yields each top-level field as (number, wire type, value).
 */
export function* protobufFields(
  bytes: Uint8Array,
): Generator<[number, number, number | Uint8Array]> {
  let offset = 0;
  const varint = () => {
    let result = 0;
    let shift = 0;
    for (;;) {
      const byte = bytes[offset++];
      if (byte === undefined) throw new Error("Truncated protobuf");
      result += (byte & 0x7f) * 2 ** shift;
      if (byte < 0x80) return result;
      shift += 7;
    }
  };
  while (offset < bytes.length) {
    const key = varint();
    const field = Math.floor(key / 8);
    const wire = key & 7;
    if (wire === 0) yield [field, wire, varint()];
    else if (wire === 2) {
      const length = varint();
      yield [field, wire, bytes.subarray(offset, offset + length)];
      offset += length;
    } else if (wire === 5) offset += 4;
    else if (wire === 1) offset += 8;
    else throw new Error(`Unsupported protobuf wire type ${wire}`);
  }
}
