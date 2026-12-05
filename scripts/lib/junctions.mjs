import path from 'node:path';

export const JUNCTIONS = [
  { name: 'assets/maps', target: 'assets/maps' },
  { name: 'valhalla-src', target: 'valhalla-src' },
];

export function planJunctions({
  platform,
  repoRoot,
  sourceRoot,
  exists = () => false,
  sourceExists = () => true,
}) {
  const join = platform === 'win32' ? path.win32.join : path.posix.join;
  return JUNCTIONS.map(({ name, target }) => {
    const link = join(repoRoot, name);
    const realTarget = join(sourceRoot, target);
    const command =
      platform === 'win32'
        ? `cmd /c mklink /J "${link}" "${realTarget}"`
        : `ln -s "${realTarget}" "${link}"`;
    if (exists(link)) return { name, link, target: realTarget, action: 'exists', command };
    if (!sourceExists(realTarget)) return { name, link, target: realTarget, action: 'manual', command };
    return { name, link, target: realTarget, action: 'create', command };
  });
}