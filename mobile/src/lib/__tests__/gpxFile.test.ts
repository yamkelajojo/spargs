import { saveAndShareGpx } from '../gpxFile';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

jest.mock('expo-file-system', () => {
  const write = jest.fn().mockResolvedValue(undefined);
  return {
    Paths: { cache: 'cache://' },
    File: jest.fn().mockImplementation(() => ({ write, uri: 'cache://order-42-trail.gpx' })),
    __write: write,
  };
});

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

const MockFile = FileSystem.File as unknown as jest.Mock;
const writeMock = (FileSystem as unknown as { __write: jest.Mock }).__write;
const shareAsyncMock = Sharing.shareAsync as jest.Mock;
const isAvailableAsyncMock = Sharing.isAvailableAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  writeMock.mockResolvedValue(undefined);
  shareAsyncMock.mockResolvedValue(undefined);
  isAvailableAsyncMock.mockResolvedValue(true);
});

describe('saveAndShareGpx', () => {
  it('writes the XML to the cache directory', async () => {
    await saveAndShareGpx('<gpx/>', 'order-42-trail.gpx');

    expect(MockFile).toHaveBeenCalledWith('cache://', 'order-42-trail.gpx');
    expect(writeMock).toHaveBeenCalledWith('<gpx/>', { encoding: 'utf8' });
  });

  it('shares the written file with the GPX MIME type', async () => {
    await saveAndShareGpx('<gpx/>', 'order-42-trail.gpx');

    expect(shareAsyncMock).toHaveBeenCalledWith(
      'cache://order-42-trail.gpx',
      expect.objectContaining({ mimeType: 'application/gpx+xml' }),
    );
  });

  it('throws a clear error when sharing is unavailable', async () => {
    isAvailableAsyncMock.mockResolvedValue(false);

    await expect(saveAndShareGpx('<gpx/>', 'order-42-trail.gpx')).rejects.toThrow(/sharing/i);
    expect(shareAsyncMock).not.toHaveBeenCalled();
  });
});
