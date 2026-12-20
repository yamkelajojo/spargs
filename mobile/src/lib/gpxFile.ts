import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Persist a GPX XML document to the app cache and hand it to the native share
 * sheet. Native-only by design — callers must gate on `Platform.OS !== 'web'`.
 */
export async function saveAndShareGpx(xml: string, filename: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device');
  }
  const file = new File(Paths.cache, filename);
  await file.write(xml, { encoding: 'utf8' });
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/gpx+xml',
    dialogTitle: 'Rider trail (GPX)',
  });
}
