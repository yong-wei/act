export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export function formatVttTimestamp(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function srtToWebVtt(rawSrt: string): string {
  const normalized = rawSrt
    .replace(/^\uFEFF/u, '')
    .replace(/\r\n/gu, '\n')
    .replace(/\r/gu, '\n')
    .trim();
  if (!normalized) {
    return 'WEBVTT\n';
  }
  const converted = normalized.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/gu,
    '$1.$2 --> $3.$4',
  );
  return `WEBVTT\n\n${converted}\n`;
}

export function transcriptCuesToWebVtt(cues: readonly CaptionCue[]): string {
  const blocks = cues
    .filter((cue) => cue.text.trim().length > 0 && Number.isFinite(cue.start) && Number.isFinite(cue.end))
    .map((cue, index) => {
      const start = Math.max(0, cue.start);
      const end = Math.max(start + 0.1, cue.end);
      return `${index + 1}\n${formatVttTimestamp(start)} --> ${formatVttTimestamp(end)}\n${cue.text.trim()}`;
    });
  if (blocks.length === 0) {
    return 'WEBVTT\n';
  }
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
}
