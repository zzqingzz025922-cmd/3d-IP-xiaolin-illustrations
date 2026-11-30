export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function readGait(manifest, timeline, id = 'walk') {
  for (const key of ['frameCount', 'columns', 'rows', 'cellWidth', 'cellHeight']) {
    if (!Number.isInteger(manifest[key]) || manifest[key] < 1) throw new Error(`Invalid ${id} ${key}`);
  }
  if (manifest.frameCount > manifest.columns * manifest.rows) throw new Error('Invalid atlas grid');
  if (!Number.isFinite(timeline.fps) || timeline.fps <= 0 || timeline.fps > 120) throw new Error('Invalid fps');
  const segment = timeline.segments?.find(item => item.id === id);
  if (!segment || ![segment.start, segment.hold, segment.endExclusive].every(Number.isFinite) || !(segment.start <= segment.hold && segment.hold < segment.endExclusive)) throw new Error(`Invalid ${id} timeline`);
  const first = Math.round(segment.start * timeline.fps), last = Math.round(segment.hold * timeline.fps);
  if (first < 0 || last >= manifest.frameCount) throw new Error('Frame out of bounds');
  const parameters = { minRate: .85, maxRate: 1.75, startSpeed: 18, stopSpeed: 8, entryFrame: first, ...timeline.playbackParameters, ...timeline[`${id}Parameters`] };
  if (![parameters.minRate, parameters.maxRate, parameters.startSpeed, parameters.stopSpeed, parameters.entryFrame].every(Number.isFinite) || parameters.minRate <= 0 || parameters.maxRate < parameters.minRate || parameters.stopSpeed < 0 || parameters.startSpeed <= parameters.stopSpeed || !Number.isInteger(parameters.entryFrame) || parameters.entryFrame < first || parameters.entryFrame > last) throw new Error('Invalid playback parameters');
  return { ...manifest, id, first, last, fps: timeline.fps, parameters };
}

export function advanceGait(gait, actualSpeed, seconds, media, stridePx, forceActive = false) {
  const speed = gait.speed + (actualSpeed - gait.speed) * (1 - Math.exp(-14 * seconds));
  if (!media) return { speed, walking: false, phase: gait.phase, rate: 0 };
  const walking = forceActive || (gait.walking ? speed >= media.parameters.stopSpeed : speed > media.parameters.startSpeed);
  const count = media.last - media.first + 1;
  const rate = walking ? clamp(speed * count / (stridePx * media.fps), media.parameters.minRate, media.parameters.maxRate) : 0;
  const phase = !gait.walking && walking ? media.parameters.entryFrame - media.first : walking ? (gait.phase + media.fps * rate * seconds) % count : gait.phase;
  return { speed, walking, phase, rate };
}
