import { Audio } from 'expo-av';
import { AUDIO_CONFIG } from '../config';

type AudioCallback = (audioUri: string) => void;

class AudioStreamService {
  private recording: Audio.Recording | null = null;
  private isStreaming: boolean = false;
  private streamInterval: ReturnType<typeof setInterval> | null = null;
  private onAudioChunk: AudioCallback | null = null;

  /**
   * Request microphone permissions
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting microphone permissions:', error);
      return false;
    }
  }

  /**
   * Configure audio mode for recording
   */
  private async configureAudioMode(): Promise<void> {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
  }

  /**
   * Start streaming audio from microphone
   * Audio is NOT saved - only temporarily buffered for processing
   */
  async startStreaming(onChunk: AudioCallback): Promise<boolean> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.error('Microphone permission denied');
        return false;
      }

      await this.configureAudioMode();
      this.onAudioChunk = onChunk;
      this.isStreaming = true;

      // Start the streaming loop
      await this.startRecordingChunk();
      this.startChunkInterval();

      return true;
    } catch (error) {
      console.error('Error starting audio stream:', error);
      return false;
    }
  }

  /**
   * Start recording a single chunk
   */
  private async startRecordingChunk(): Promise<void> {
    try {
      // Clean up any existing recording
      if (this.recording) {
        try {
          await this.recording.stopAndUnloadAsync();
        } catch (e) {
          // Ignore cleanup errors
        }
        this.recording = null;
      }

      const recordingOptions: Audio.RecordingOptions = {
        android: {
          extension: '.wav',
          outputFormat: Audio.AndroidOutputFormat.DEFAULT,
          audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
          sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
          numberOfChannels: AUDIO_CONFIG.CHANNELS,
          bitRate: AUDIO_CONFIG.SAMPLE_RATE * AUDIO_CONFIG.BITS_PER_SAMPLE,
        },
        ios: {
          extension: '.wav',
          outputFormat: Audio.IOSOutputFormat.LINEARPCM,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
          numberOfChannels: AUDIO_CONFIG.CHANNELS,
          bitRate: AUDIO_CONFIG.SAMPLE_RATE * AUDIO_CONFIG.BITS_PER_SAMPLE,
          linearPCMBitDepth: AUDIO_CONFIG.BITS_PER_SAMPLE,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      };

      this.recording = new Audio.Recording();
      await this.recording.prepareToRecordAsync(recordingOptions);
      await this.recording.startAsync();
    } catch (error) {
      console.error('Error starting recording chunk:', error);
    }
  }

  /**
   * Process the current chunk and start a new one
   */
  private async processAndRotateChunk(): Promise<void> {
    if (!this.isStreaming || !this.recording) return;

    try {
      const currentRecording = this.recording;
      
      // Stop current recording
      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();

      // Start new recording immediately (no gap in audio capture)
      this.recording = null;
      await this.startRecordingChunk();

      // Process the chunk (audio is NOT saved, just sent to callback)
      if (uri && this.onAudioChunk) {
        this.onAudioChunk(uri);
        // Note: The caller should delete the temp file after processing
      }
    } catch (error) {
      console.error('Error processing chunk:', error);
      // Try to recover by starting a new recording
      if (this.isStreaming) {
        await this.startRecordingChunk();
      }
    }
  }

  /**
   * Start the interval for chunk rotation
   */
  private startChunkInterval(): void {
    this.streamInterval = setInterval(
      () => this.processAndRotateChunk(),
      AUDIO_CONFIG.BUFFER_DURATION_MS
    );
  }

  /**
   * Stop streaming and clean up
   * No audio data is persisted
   */
  async stopStreaming(): Promise<void> {
    this.isStreaming = false;
    this.onAudioChunk = null;

    if (this.streamInterval) {
      clearInterval(this.streamInterval);
      this.streamInterval = null;
    }

    if (this.recording) {
      try {
        await this.recording.stopAndUnloadAsync();
      } catch (e) {
        // Ignore cleanup errors
      }
      this.recording = null;
    }

    // Reset audio mode
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
    });
  }

  /**
   * Check if currently streaming
   */
  getIsStreaming(): boolean {
    return this.isStreaming;
  }
}

// Export singleton instance
export const audioStreamService = new AudioStreamService();
