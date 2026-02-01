// API Configuration
// IMPORTANT: Replace these with your actual API keys
// For production, use environment variables or secure storage

export const API_CONFIG = {
  // OpenAI API key for Whisper and GPT
  OPENAI_API_KEY: 'YOUR_OPENAI_API_KEY_HERE',
  
  // Whisper API endpoint
  WHISPER_API_URL: 'https://api.openai.com/v1/audio/transcriptions',
  
  // GPT API endpoint for medical term detection
  GPT_API_URL: 'https://api.openai.com/v1/chat/completions',
  
  // Model configurations
  WHISPER_MODEL: 'whisper-1',
  GPT_MODEL: 'gpt-4o',
};

// Audio streaming configuration
export const AUDIO_CONFIG = {
  // Sample rate for audio recording (Hz)
  SAMPLE_RATE: 16000,
  
  // Number of audio channels (1 = mono)
  CHANNELS: 1,
  
  // Bits per sample
  BITS_PER_SAMPLE: 16,
  
  // Buffer size in milliseconds for streaming chunks
  BUFFER_DURATION_MS: 3000,
  
  // Minimum audio level to trigger processing (0-1)
  SILENCE_THRESHOLD: 0.01,
};

// System prompt for medical term detection
export const MEDICAL_TERM_SYSTEM_PROMPT = `You are a medical term identifier and explainer for a 5th-grade audience.

TASK: Identify medical terms in the provided transcription and explain them simply.

RULES:
1. Only identify actual medical/health terms (diseases, body parts, procedures, medications, symptoms)
2. Skip common words that happen to be used in medical contexts
3. Explain each term as if talking to a 10-year-old
4. Use analogies and simple comparisons
5. Keep explanations under 50 words each

OUTPUT FORMAT (JSON only, no markdown):
{
  "terms": [
    {
      "term": "the medical term",
      "explanation": "simple 5th-grade explanation"
    }
  ]
}

If no medical terms are found, return: {"terms": []}`;
