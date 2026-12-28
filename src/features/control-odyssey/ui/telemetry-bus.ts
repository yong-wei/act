import type { TelemetryPoint } from '@/features/control-odyssey/domain/public-api';
import {
  appendTelemetry as appendLegacyTelemetry,
  clearTelemetry as clearLegacyTelemetry,
  getTelemetryHistory as getLegacyTelemetryHistory,
  subscribeTelemetry as subscribeLegacyTelemetry,
} from '@/resources/interactive-learning/control-odyssey/engine/telemetry-history';

const richTelemetryPoints: TelemetryPoint[] = [];
const richListeners = new Set<() => void>();

export function subscribeOdysseyTelemetry(listener: () => void): () => void {
  richListeners.add(listener);
  const unsubLegacy = subscribeLegacyTelemetry(listener);
  return () => {
    richListeners.delete(listener);
    unsubLegacy();
  };
}

function notifyRichListeners() {
  richListeners.forEach((listener) => listener());
}

export function appendOdysseyTelemetry(point: TelemetryPoint) {
  richTelemetryPoints.push(point);
  appendLegacyTelemetry({
    r: point.r,
    y: point.y,
    u: -point.u,
    distance: point.distance,
  });
  notifyRichListeners();
}

export function clearOdysseyTelemetry() {
  richTelemetryPoints.length = 0;
  clearLegacyTelemetry();
  notifyRichListeners();
}

export function getOdysseyTelemetryPoints(): readonly TelemetryPoint[] {
  if (richTelemetryPoints.length > 0) {
    return richTelemetryPoints;
  }
  const legacy = getLegacyTelemetryHistory();
  if (legacy.length === 0) return richTelemetryPoints;
  return legacy.map((pt, index) => ({
    r: pt.r,
    y: pt.y,
    u: -pt.u,
    distance: pt.distance,
    time: index / 60,
    error: Math.abs(pt.y - pt.r),
  }));
}
