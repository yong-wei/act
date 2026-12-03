import sharp from 'sharp';
import { acceptSketchImage } from './sketch-recognition';

const PEN_COLORS = [[30, 58, 95], [234, 88, 12]] as const;

function hasOscillation(positions: readonly number[]) {
  // Roughly half a degree on the ±8° board. Antialiased edges alone cannot count as a turn.
  const excursion = 5;
  let extreme = positions[0];
  let direction = 0;
  let reversals = 0;
  for (const y of positions.slice(1)) {
    const delta = y - extreme;
    if (direction === 0) {
      if (Math.abs(delta) < excursion) continue;
      direction = Math.sign(delta);
    } else if (Math.sign(delta) !== direction && delta !== 0) {
      if (Math.abs(delta) < excursion) continue;
      direction = Math.sign(delta);
      reversals += 1;
    }
    extreme = y;
  }
  return reversals >= 2;
}

function inspectPen(data: Buffer, width: number, height: number, color: readonly number[]) {
  const before: number[] = [];
  const after: number[] = [];
  const boundary = Math.round(width * 180 / 600);
  let crossesWarning = false;
  for (let x = 0; x < width; x += 1) {
    let count = 0;
    let sum = 0;
    for (let y = 0; y < height; y += 1) {
      const index = (y * width + x) * 4;
      if (data[index + 3] < 160 || Math.abs(data[index] - color[0]) > 30
        || Math.abs(data[index + 1] - color[1]) > 30 || Math.abs(data[index + 2] - color[2]) > 30) continue;
      count += 1;
      sum += y;
    }
    if (!count) continue;
    const center = sum / count;
    if (x < boundary) before.push(center);
    else {
      after.push(center);
      if (center < height / 8 || center > height * 7 / 8) crossesWarning = true;
    }
  }
  const spansFault = before.length >= boundary * 0.55 && after.length >= (width - boundary) * 0.55;
  return { spansFault, ink: before.length + after.length, oscillates: hasOscillation(after), crossesWarning };
}

export async function reviewCruiseFaultSketch(rawInk: string) {
  const badImage = acceptSketchImage(rawInk);
  if (badImage || !rawInk.startsWith('data:image/png;base64,')) return null;
  try {
    const { data, info } = await sharp(Buffer.from(rawInk.slice(rawInk.indexOf(',') + 1), 'base64'),
      { limitInputPixels: 100_000 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // The client sends the cropped interior of the coordinate template, with only student ink.
    if (info.width !== 356 || info.height !== 182 || info.channels !== 4) return null;
    const pens = PEN_COLORS.map((color) => inspectPen(data, info.width, info.height, color));
    const accepted = pens.find((pen) => pen.spansFault && pen.oscillates);
    const blank = pens.every((pen) => pen.ink === 0);
    return {
      sketchKind: accepted ? 'time-response' : 'other',
      sketchBlank: blank ? '1' : '0',
      sketchEvaluation: accepted
        ? `墨迹覆盖故障前后，故障后可辨认出峰谷。所画故障后曲线${accepted.crossesWarning ? '越过' : '未越过'}±6°警戒线。`
        : pens.some((pen) => pen.spansFault)
          ? '故障后未辨认出横摇振荡的峰谷。请补画曲线的上下变化，再核对 180 s 前后。'
          : '请用同一种颜色画出 180 s 前、后的曲线，覆盖故障线两侧后再核验。',
      ...(accepted ? { socraticHint: '实跑以后，你会用哪些时段的波动和平均横倾判断故障的影响？' } : {}),
    };
  } catch {
    return null;
  }
}
