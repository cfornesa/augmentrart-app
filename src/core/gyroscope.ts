export type Orientation = { alpha: number; beta: number; gamma: number };
export type Look = { yaw: number; pitch: number };

export function hasOrientationReading(reading: { alpha: number | null; beta: number | null; gamma: number | null }): reading is Orientation {
  return typeof reading.alpha === 'number' && Number.isFinite(reading.alpha) &&
    typeof reading.beta === 'number' && Number.isFinite(reading.beta) &&
    typeof reading.gamma === 'number' && Number.isFinite(reading.gamma);
}

// iOS can withhold every reading until a user grants permission.
export function isPermissionGatedIOS(platform: string, touchPoints: number, hasPermissionRequest: boolean) {
  return hasPermissionRequest && touchPoints > 0 &&
    (/^iP(hone|ad|od)/.test(platform) || (platform === 'MacIntel' && touchPoints > 1));
}

const radians = Math.PI / 180;
const degrees = 180 / Math.PI;

// Project the phone's rear-facing axis into the horizontal plane. Screen
// rotation is around that axis and therefore leaves the look direction intact.
export function orientationLook({ alpha, beta, gamma }: Orientation): Look {
  const a = alpha * radians, b = beta * radians, g = gamma * radians;
  const x = Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g);
  const y = Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g);
  const z = -Math.cos(b) * Math.cos(g);
  return { yaw: Math.atan2(x, -y) * degrees, pitch: Math.asin(Math.max(-1, Math.min(1, z))) * degrees };
}

export function lookChange(previous: Look, next: Look): Look {
  const yaw = ((next.yaw - previous.yaw + 540) % 360) - 180;
  return { yaw, pitch: next.pitch - previous.pitch };
}
