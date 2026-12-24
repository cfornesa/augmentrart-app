// Read images for an outstanding capture without sending credentials.
export async function captureImageData(url: string): Promise<string | null> {
  try {
    const address = new URL(url, location.href);
    if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password) return null;
    const response = await fetch(address.href, { credentials: 'omit' });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith('image/') || blob.size > 10_000_000) return null;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch { return null; }
}
