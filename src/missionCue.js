// A checkpoint restores a snapshot. Only live transitions should make noise.
export function missionCue(before, after) {
  if (before.screen !== 'game' || after.screen !== 'game' ||
      before.jumpCount !== after.jumpCount) return null;
  if (before.step !== after.step) {
    if (before.step === 1 && after.step === 2) return 'off';
    if (before.step === 5 && after.step === 6) return 'open';
    return null;
  }
  if (before.phase !== 0 || after.phase !== 1) return null;
  switch (after.step) {
    case 1: return 'hijack';
    case 4: return 'jam';
    case 7: return 'tape';
    case 9: return 'link';
    default: return null;
  }
}
