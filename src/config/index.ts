// API Configuration
// Prefer EXPO_PUBLIC_OPENAI_API_KEY in local/.env files.
// The placeholder keeps the app bootable until a real key is provided.

const PLACEHOLDER_API_KEY = 'YOUR_OPENAI_API_KEY_HERE';

function readOpenAiApiKey(): string {
  const envKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
  return envKey && envKey.length > 0 ? envKey : PLACEHOLDER_API_KEY;
}

export const API_CONFIG = {
  OPENAI_API_KEY: readOpenAiApiKey(),

  WHISPER_API_URL: 'https://api.openai.com/v1/audio/transcriptions',
  GPT_API_URL: 'https://api.openai.com/v1/chat/completions',

  WHISPER_MODEL: 'whisper-1',
  WHISPER_LANGUAGE: 'en',
  GPT_MODEL: 'gpt-4o',
  GPT_TEMPERATURE: 0.3,
  GPT_MAX_TOKENS: 1000,
};

export function isApiConfigured(): boolean {
  return (
    API_CONFIG.OPENAI_API_KEY !== PLACEHOLDER_API_KEY &&
    API_CONFIG.OPENAI_API_KEY.length > 0
  );
}

// Audio streaming configuration
export const AUDIO_CONFIG = {
  SAMPLE_RATE: 16000,
  CHANNELS: 1,
  BITS_PER_SAMPLE: 16,
  // Length of each recorded chunk sent for transcription
  BUFFER_DURATION_MS: 3000,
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
