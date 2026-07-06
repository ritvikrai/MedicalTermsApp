import { API_CONFIG, MEDICAL_TERM_SYSTEM_PROMPT } from '../config';
import { MedicalTermDetectionResponse } from '../types';

class MedicalTermService {
  private processedTerms: Set<string> = new Set();

  /**
   * Detect medical terms in transcribed text using GPT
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
          'Authorization': `Bearer ${API_CONFIG.OPENAI_API_KEY}`,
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
          temperature: 0.3,
          max_tokens: 1000,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('GPT API error:', response.status, errorText);
        return null;
      }

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;

      if (!content) {
        return { terms: [] };
      }

      // Remove markdown block if present
      content = content.replace(/```json\n?/g, '').replace(/```/g, '').trim();

      // Parse the JSON response
      const parsed: MedicalTermDetectionResponse = JSON.parse(content);
      
      // Filter out terms we've already shown to avoid duplicates
      const newTerms = parsed.terms.filter(
        (t) => !this.processedTerms.has(t.term.toLowerCase())
      );

      // Mark new terms as processed
      newTerms.forEach((t) => this.processedTerms.add(t.term.toLowerCase()));

      return { terms: newTerms };
    } catch (error) {
      console.error('Error detecting medical terms:', error);
      return null;
    }
  }

  /**
   * Reset the processed terms cache
   * Call this when starting a new session
   */
  resetProcessedTerms(): void {
    this.processedTerms.clear();
  }

  /**
   * Check if a term has already been shown
   */
  isTermProcessed(term: string): boolean {
    return this.processedTerms.has(term.toLowerCase());
  }

  /**
   * Get count of processed terms
   */
  getProcessedCount(): number {
    return this.processedTerms.size;
  }
}

// Export singleton instance
export const medicalTermService = new MedicalTermService();
