import { whisperService } from '../WhisperService';

const mockExists = jest.fn();
const mockDelete = jest.fn();

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({
    get exists() {
      return mockExists();
    },
    delete: mockDelete,
  })),
}));

global.fetch = jest.fn();

class MockFormData {
  append = jest.fn();
}
global.FormData = MockFormData as unknown as typeof FormData;

describe('WhisperService', () => {
  const mockAudioUri = 'file://test-audio.wav';

  beforeEach(() => {
    jest.clearAllMocks();
    mockExists.mockReturnValue(true);
  });

  it('returns null if the audio file does not exist', async () => {
    mockExists.mockReturnValue(false);

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('returns null for an empty audio URI', async () => {
    await expect(whisperService.transcribe('')).resolves.toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('successfully transcribes audio and deletes the temp file', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ text: 'This is a test transcription.' }),
    });

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBe('This is a test transcription.');
    expect(global.fetch).toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalled();
  });

  it('returns null on API error and still cleans up', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => 'Internal Server Error',
    });

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBeNull();
    expect(mockDelete).toHaveBeenCalled();
  });

  it('returns null on network error and still cleans up', async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBeNull();
    expect(mockDelete).toHaveBeenCalled();
  });

  it('returns null when the transcription text is empty', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ text: '   ' }),
    });

    await expect(whisperService.transcribe(mockAudioUri)).resolves.toBeNull();
    expect(mockDelete).toHaveBeenCalled();
  });
});
