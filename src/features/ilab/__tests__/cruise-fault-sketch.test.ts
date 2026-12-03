import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { reviewCruiseFaultSketch } from '../cruise-fault-sketch';

async function ink(path: string) {
  const image = await sharp(Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="356" height="182"><path d="${path}" fill="none" stroke="#1e3a5f" stroke-width="2"/></svg>`,
  )).png().toBuffer();
  return `data:image/png;base64,${image.toString('base64')}`;
}

describe('邮轮单鳍故障手绘核验', () => {
  it('拒绝横跨故障线的直线以及仅有故障后墨迹的曲线', async () => {
    expect(await reviewCruiseFaultSketch(await ink('M 0 90 L 355 78'))).toMatchObject({
      sketchKind: 'other', sketchBlank: '0', sketchEvaluation: expect.stringContaining('未辨认出'),
    });
    expect(await reviewCruiseFaultSketch(await ink('M 109 90 L 160 60 L 220 130 L 280 50 L 355 95'))).toMatchObject({
      sketchKind: 'other', sketchBlank: '0', sketchEvaluation: expect.stringContaining('两侧'),
    });
  });

  it('依据学生墨迹识别峰谷，并区分是否越过警戒线', async () => {
    const prefix = 'M 0 90 L 52 83 L 105 91 L 160 55 L 220 120 L 280 ';
    expect(await reviewCruiseFaultSketch(await ink(`${prefix}60 L 355 95`))).toMatchObject({
      sketchKind: 'time-response', sketchBlank: '0', sketchEvaluation: expect.stringContaining('未越过'),
    });
    expect(await reviewCruiseFaultSketch(await ink(`${prefix}12 L 355 95`))).toMatchObject({
      sketchKind: 'time-response', sketchBlank: '0', sketchEvaluation: expect.stringContaining('曲线越过'),
    });
    expect(await reviewCruiseFaultSketch(await ink(''))).toMatchObject({ sketchKind: 'other', sketchBlank: '1' });
  });
});
