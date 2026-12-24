import { File } from 'expo-file-system';
import { API_CONFIG, isApiConfigured } from '../config';
import { WhisperResponse } from '../types';

class WhisperService {
  /**
   * Transcribe audio using OpenAI Whisper API.
   * The temporary audio file is deleted after the attempt, whether it succeeds or fails.
   */
  async transcribe(audioUri: string): Promise<string | null> {
    if (!audioUri) {
      return null;
    }

    let audioFile: File;
    try {
      audioFile = new File(audioUri);
    } catch (error) {
      console.error('Invalid audio file URI:', audioUri, error);
      return null;
    }

    try {
      if (!audioFile.exists) {
        console.error('Audio file does not exist:', audioUri);
        return null;
      }

      const formData = new FormData();
      formData.append('file', {
        uri: audioUri,
        type: 'audio/wav',
        name: 'audio.wav',
      } as unknown as Blob);

      formData.append('model', API_CONFIG.WHISPER_MODEL);
      formData.append('language', API_CONFIG.WHISPER_LANGUAGE);
      formData.append('response_format', 'json');

      const response = await fetch(API_CONFIG.WHISPER_API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${API_CONFIG.OPENAI_API_KEY}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Whisper API error:', response.status, errorText);
        return null;
      }

      const result: WhisperResponse = await response.json();
      const text = result.text?.trim();
      return text ? text : null;
    } catch (error) {
      console.error('Error transcribing audio:', error);
      return null;
    } finally {
      this.deleteTempAudioFile(audioFile);
    }
  }

  isConfigured(): boolean {
    return isApiConfigured();
  }

  private deleteTempAudioFile(audioFile: File): void {
    try {
      if (audioFile.exists) {
        audioFile.delete();
      }
    } catch (deleteError) {
      console.warn('Could not delete temp audio file:', deleteError);
    }
  }
}

export const whisperService = new WhisperService();
