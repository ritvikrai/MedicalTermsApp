import * as FileSystem from 'expo-file-system';
import { API_CONFIG } from '../config';
import { WhisperResponse } from '../types';

class WhisperService {
  /**
   * Transcribe audio using OpenAI Whisper API
   * Audio file is deleted after transcription (not saved)
   */
  async transcribe(audioUri: string): Promise<string | null> {
    try {
      // Read the audio file
      const fileInfo = await FileSystem.getInfoAsync(audioUri);
      if (!fileInfo.exists) {
        console.error('Audio file does not exist:', audioUri);
        return null;
      }

      // Create form data for the API request
      const formData = new FormData();
      
      // Append the audio file
      formData.append('file', {
        uri: audioUri,
        type: 'audio/wav',
        name: 'audio.wav',
      } as any);
      
      formData.append('model', API_CONFIG.WHISPER_MODEL);
      formData.append('language', 'en');
      formData.append('response_format', 'json');

      // Make the API request
      const response = await fetch(API_CONFIG.WHISPER_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_CONFIG.OPENAI_API_KEY}`,
        },
        body: formData,
      });

      // Clean up: Delete the temporary audio file (NO SAVING)
      try {
        await FileSystem.deleteAsync(audioUri, { idempotent: true });
      } catch (deleteError) {
        console.warn('Could not delete temp audio file:', deleteError);
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Whisper API error:', response.status, errorText);
        return null;
      }

      const result: WhisperResponse = await response.json();
      return result.text || null;
    } catch (error) {
      console.error('Error transcribing audio:', error);
      
      // Still try to clean up the file on error
      try {
        await FileSystem.deleteAsync(audioUri, { idempotent: true });
      } catch (deleteError) {
        // Ignore cleanup errors
      }
      
      return null;
    }
  }

  /**
   * Check if the API is configured
   */
  isConfigured(): boolean {
    return (
      API_CONFIG.OPENAI_API_KEY !== 'YOUR_OPENAI_API_KEY_HERE' &&
      API_CONFIG.OPENAI_API_KEY.length > 0
    );
  }
}

// Export singleton instance
export const whisperService = new WhisperService();
