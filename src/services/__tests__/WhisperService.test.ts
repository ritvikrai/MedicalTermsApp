import { whisperService } from '../WhisperService';
import * as FileSystem from 'expo-file-system';
import { API_CONFIG } from '../../config';

// Mock FileSystem
jest.mock('expo-file-system', () => ({
  getInfoAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));

// Mock global fetch
global.fetch = jest.fn();

// Mock FormData
class MockFormData {
  append = jest.fn();
}
global.FormData = MockFormData as any;

describe('WhisperService', () => {
  const mockAudioUri = 'file://test-audio.wav';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return null if audio file does not exist', async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValueOnce({ exists: false });

    const result = await whisperService.transcribe(mockAudioUri);
    
    expect(result).toBeNull();
    expect(FileSystem.getInfoAsync).toHaveBeenCalledWith(mockAudioUri);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('should successfully transcribe audio', async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValueOnce({ exists: true });
    
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ text: 'This is a test transcription.' }),
    });

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBe('This is a test transcription.');
    expect(global.fetch).toHaveBeenCalled();
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(mockAudioUri, { idempotent: true });
  });

  it('should return null on API error and still cleanup', async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValueOnce({ exists: true });
    
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => 'Internal Server Error',
    });

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBeNull();
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(mockAudioUri, { idempotent: true });
  });

  it('should return null on network error and still cleanup', async () => {
    (FileSystem.getInfoAsync as jest.Mock).mockResolvedValueOnce({ exists: true });
    
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const result = await whisperService.transcribe(mockAudioUri);

    expect(result).toBeNull();
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(mockAudioUri, { idempotent: true });
  });
});
