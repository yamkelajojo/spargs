import { buildMorphFrames } from '../morphFrames';
import { MORPH_TARGETS } from '../../../brand/morphs';

describe('buildMorphFrames', () => {
  it('returns frameCount + 1 paths', () => {
    const frames = buildMorphFrames('idle', 'nxiba', 12);
    expect(frames).toHaveLength(13);
  });

  it('starts at the source shape and ends at the target shape', () => {
    const frames = buildMorphFrames('idle', 'nxiba', 12);
    expect(frames[0]).toContain('M');
    expect(frames[12]).toContain('M');
    expect(frames[0]).not.toBe(frames[12]);
  });

  it('returns the exact target path when the states match', () => {
    expect(buildMorphFrames('fuel', 'fuel', 4)).toEqual(
      Array.from({ length: 5 }, () => MORPH_TARGETS.fuel.path),
    );
  });
});
