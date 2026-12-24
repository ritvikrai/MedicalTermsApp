import { Audio } from 'expo-av';
import { AUDIO_CONFIG } from '../config';

type AudioCallback = (audioUri: string) => void;

class AudioStreamService {
  private recording: Audio.Recording | null = null;
  private isStreaming: boolean = false;
  private isRotating: boolean = false;
  private streamInterval: ReturnType<typeof setInterval> | null = null;
  private onAudioChunk: AudioCallback | null = null;

  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting microphone permissions:', error);
      return false;
    }
  }

  private async configureAudioMode(): Promise<void> {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
  }

  /**
   * Start streaming audio from the microphone.
   * Audio is buffered in short chunks and is not saved after processing.
   */
  async startStreaming(onChunk: AudioCallback): Promise<boolean> {
    try {
      if (this.isStreaming) {
        await this.stopStreaming();
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.error('Microphone permission denied');
        return false;
      }

      await this.configureAudioMode();
      this.onAudioChunk = onChunk;
      this.isStreaming = true;

      const started = await this.startRecordingChunk();
      if (!started) {
        await this.stopStreaming();
        return false;
      }

      this.startChunkInterval();
      return true;
    } catch (error) {
      console.error('Error starting audio stream:', error);
      await this.stopStreaming();
      return false;
    }
  }

  private async startRecordingChunk(): Promise<boolean> {
    try {
      if (this.recording) {
        try {
          await this.recording.stopAndUnloadAsync();
        } catch {
          // Ignore cleanup errors from a previous chunk.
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
      return true;
    } catch (error) {
      console.error('Error starting recording chunk:', error);
      this.recording = null;
      return false;
    }
  }

  /**
   * Finish the current chunk, start the next one, then hand the finished URI
   * to the callback. Overlapping rotations are skipped so two recorders never run.
   */
  private async processAndRotateChunk(): Promise<void> {
    if (!this.isStreaming || !this.recording || this.isRotating) {
      return;
    }

    this.isRotating = true;

    try {
      const currentRecording = this.recording;

      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();
      this.recording = null;

      // Streaming may have been stopped while the chunk was unloading.
      if (!this.isStreaming) {
        return;
      }

      await this.startRecordingChunk();

      if (uri && this.onAudioChunk) {
        this.onAudioChunk(uri);
      }
    } catch (error) {
      console.error('Error processing chunk:', error);
      if (this.isStreaming) {
        await this.startRecordingChunk();
      }
    } finally {
      this.isRotating = false;
    }
  }

  private startChunkInterval(): void {
    this.streamInterval = setInterval(
      () => {
        void this.processAndRotateChunk();
      },
      AUDIO_CONFIG.BUFFER_DURATION_MS
    );
  }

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
      } catch {
        // Ignore cleanup errors.
      }
      this.recording = null;
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
    });
  }

  getIsStreaming(): boolean {
    return this.isStreaming;
  }
}

export const audioStreamService = new AudioStreamService();
