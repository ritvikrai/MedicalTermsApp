import { medicalTermService } from '../MedicalTermService';
import { API_CONFIG } from '../../config';

// Mock global fetch
global.fetch = jest.fn();

describe('MedicalTermService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    medicalTermService.resetProcessedTerms();
  });

  it('should return empty array for empty transcription', async () => {
    const result = await medicalTermService.detectMedicalTerms('');
    expect(result).toEqual({ terms: [] });
  });

  it('should parse valid JSON response', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              terms: [
                { term: 'Hypertension', explanation: 'High blood pressure' }
              ]
            })
          }
        }
      ]
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await medicalTermService.detectMedicalTerms('Patient has hypertension.');
    expect(result?.terms.length).toBe(1);
    expect(result?.terms[0].term).toBe('Hypertension');
  });

  it('should clean markdown from GPT response before parsing', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: '```json\n{"terms": [{"term": "Tachycardia", "explanation": "Fast heart rate"}]}\n```'
          }
        }
      ]
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const result = await medicalTermService.detectMedicalTerms('Patient has tachycardia.');
    expect(result?.terms.length).toBe(1);
    expect(result?.terms[0].term).toBe('Tachycardia');
  });

  it('should filter out duplicate terms', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              terms: [
                { term: 'Hypertension', explanation: 'High blood pressure' }
              ]
            })
          }
        }
      ]
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });

    const result1 = await medicalTermService.detectMedicalTerms('Patient has hypertension.');
    expect(result1?.terms.length).toBe(1);
    
    const result2 = await medicalTermService.detectMedicalTerms('Patient still has hypertension.');
    expect(result2?.terms.length).toBe(0); // Should be filtered out
  });
});
