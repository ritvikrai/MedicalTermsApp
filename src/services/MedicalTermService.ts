import { API_CONFIG, MEDICAL_TERM_SYSTEM_PROMPT } from '../config';
import { MedicalTermDetectionResponse } from '../types';

interface DetectedTerm {
  term: string;
  explanation: string;
}

/**
 * GPT sometimes wraps JSON in markdown fences even when asked not to.
 * Strip those fences before parsing so detection still succeeds.
 */
export function stripMarkdownFences(content: string): string {
  return content
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function isDetectedTerm(value: unknown): value is DetectedTerm {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.term === 'string' &&
    candidate.term.trim().length > 0 &&
    typeof candidate.explanation === 'string' &&
    candidate.explanation.trim().length > 0
  );
}

/**
 * Parse and validate a GPT detection payload.
 * Returns null when the payload is not usable JSON with a terms array.
 */
export function parseMedicalTermResponse(
  content: string
): MedicalTermDetectionResponse | null {
  try {
    const parsed: unknown = JSON.parse(stripMarkdownFences(content));
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const terms = (parsed as { terms?: unknown }).terms;
    if (!Array.isArray(terms)) {
      return null;
    }

    return {
      terms: terms.filter(isDetectedTerm).map((term) => ({
        term: term.term.trim(),
        explanation: term.explanation.trim(),
      })),
    };
  } catch {
    return null;
  }
}

class MedicalTermService {
  private processedTerms: Set<string> = new Set();

  /**
   * Detect medical terms in transcribed text using GPT.
   * Previously shown terms are filtered out for the current session.
   */
  async detectMedicalTerms(
    transcription: string
  ): Promise<MedicalTermDetectionResponse | null> {
    if (!transcription || transcription.trim().length === 0) {
      return { terms: [] };
    }

    try {
      const response = await fetch(API_CONFIG.GPT_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_CONFIG.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: API_CONFIG.GPT_MODEL,
          messages: [
            {
              role: 'system',
              content: MEDICAL_TERM_SYSTEM_PROMPT,
            },
            {
              role: 'user',
              content: `Transcription: "${transcription}"`,
            },
          ],
          temperature: API_CONFIG.GPT_TEMPERATURE,
          max_tokens: API_CONFIG.GPT_MAX_TOKENS,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('GPT API error:', response.status, errorText);
        return null;
      }

      const result = await response.json();
      const rawContent = result.choices?.[0]?.message?.content;

      if (typeof rawContent !== 'string' || rawContent.trim().length === 0) {
        return { terms: [] };
      }

      const parsed = parseMedicalTermResponse(rawContent);
      if (!parsed) {
        console.error('Unable to parse medical term response:', rawContent);
        return null;
      }

      const newTerms = parsed.terms.filter(
        (term) => !this.processedTerms.has(term.term.toLowerCase())
      );

      newTerms.forEach((term) =>
        this.processedTerms.add(term.term.toLowerCase())
      );

      return { terms: newTerms };
    } catch (error) {
      console.error('Error detecting medical terms:', error);
      return null;
    }
  }

  /**
   * Reset the processed terms cache.
   * Call this when starting a new session.
   */
  resetProcessedTerms(): void {
    this.processedTerms.clear();
  }

  isTermProcessed(term: string): boolean {
    return this.processedTerms.has(term.toLowerCase());
  }

  getProcessedCount(): number {
    return this.processedTerms.size;
  }
}

export const medicalTermService = new MedicalTermService();
