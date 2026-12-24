import type { WsData } from '@shared/types/ws';

/**
 * Проверяет JPEG до публикации кадра. URL создаётся только для актуальной сессии.
 */
export async function toFrame(data: WsData): Promise<Blob | null> {
  try {
    let blob: Blob;
    if (typeof data === 'string') {
      const base64 = data.replace(/^data:image\/jpeg;base64,/i, '');
      if (!base64.startsWith('/9j/')) return null;
      const binary = atob(base64);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      blob = new Blob([bytes], { type: 'image/jpeg' });
    } else if (ArrayBuffer.isView(data)) {
      const bytes = new Uint8Array(data.byteLength);
      bytes.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
      blob = new Blob([bytes], { type: 'image/jpeg' });
    } else if (data instanceof ArrayBuffer || data instanceof Blob) {
      blob = new Blob([data], { type: 'image/jpeg' });
    } else {
      return null;
    }

    if (blob.size < 4) return null;
    const start = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
    const end = new Uint8Array(await blob.slice(-2).arrayBuffer());
    if (start[0] !== 0xff || start[1] !== 0xd8 || start[2] !== 0xff ||
        end[0] !== 0xff || end[1] !== 0xd9) return null;

    const bitmap = await createImageBitmap(blob);
    bitmap.close();
    return blob;
  } catch {
    return null;
  }
}
