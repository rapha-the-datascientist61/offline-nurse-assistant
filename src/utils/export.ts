import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Single boundary for taking app-generated text content and handing it off
// to the OS share sheet. Only this file touches expo-sharing / expo-file-system,
// so swapping export channels later is a one-file change.
export async function shareCsv(
  filename: string,
  content: string,
  dialogTitle = 'Share daily summary'
): Promise<void> {
  const file = new File(Paths.cache, filename);
  file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle,
    UTI: 'public.comma-separated-values-text',
  });
}
