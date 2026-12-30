// Keep only complete MPEG Layer III frames, never cover art, comments or tags.
export function mp3Frames(raw: Buffer) {
  let start = 0;
  if (raw.toString("latin1", 0, 3) === "ID3") {
    if (raw.length < 10 || raw.subarray(6, 10).some((b) => b > 127))
      throw Error();
    start = 10 + raw.subarray(6, 10).reduce((v, b) => v * 128 + b, 0);
    if (raw[3] === 4 && raw[5] & 16) start += 10;
  }
  let end = raw.length;
  if (end >= 128 && raw.toString("latin1", end - 128, end - 125) === "TAG")
    end -= 128;
  const high = [
    0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320,
  ];
  const low = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let offset = start,
    frames = 0;
  while (offset < end) {
    const header = raw.readUInt32BE(offset);
    const version = (header >>> 19) & 3,
      layer = (header >>> 17) & 3;
    const kbps = (version === 3 ? high : low)[(header >>> 12) & 15];
    const rate =
      [44100, 48000, 32000][(header >>> 10) & 3] /
      (version === 3 ? 1 : version === 2 ? 2 : 4);
    if (
      header >>> 21 !== 2047 ||
      version === 1 ||
      layer !== 1 ||
      !kbps ||
      !rate
    )
      throw Error();
    offset +=
      Math.floor(((version === 3 ? 144000 : 72000) * kbps) / rate) +
      ((header >>> 9) & 1);
    frames++;
  }
  if (offset !== end || frames < 3) throw Error();
  return raw.subarray(start, end);
}
