// Types for the Medical Terms App

export interface MedicalTerm {
  id: string;
  term: string;
  explanation: string;
  timestamp: number;
}

export interface TranscriptionResult {
  text: string;
  timestamp: number;
}

export interface AudioStreamConfig {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  audioSource: number;
}

export interface PopupCardProps {
  term: MedicalTerm;
  onDismiss: (id: string) => void;
  isVisible: boolean;
}

export interface WhisperResponse {
  text: string;
}

export interface MedicalTermDetectionResponse {
  terms: Array<{
    term: string;
    explanation: string;
  }>;
}
