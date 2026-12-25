export type DrawingSetting = 'off' | 'owner' | 'signed-in' | 'anyone';
export type DrawingPoint = { x: number; y: number };

export function canDraw(setting: string, signedIn: boolean, owner: boolean): boolean {
  switch (setting) {
    case 'anyone': return true;
    case 'signed-in': return signedIn;
    case 'owner': return signedIn && owner;
    default: return false;
  }
}

export function drawingSize(width: number, height: number) {
  const scale = Math.min(1, 1600 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function containRect(width: number, height: number, photoWidth: number, photoHeight: number) {
  const scale = Math.min(width / photoWidth, height / photoHeight);
  const w = photoWidth * scale, h = photoHeight * scale;
  return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h };
}

export function drawingPoint(x: number, y: number, width: number, height: number,
  pixels: { width: number; height: number }): DrawingPoint {
  return { x: Math.max(0, Math.min(pixels.width, x / width * pixels.width)),
    y: Math.max(0, Math.min(pixels.height, y / height * pixels.height)) };
}
