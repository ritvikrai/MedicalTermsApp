import {
  medicalTermService,
  parseMedicalTermResponse,
  stripMarkdownFences,
} from '../MedicalTermService';

global.fetch = jest.fn();

function mockGptResponse(content: string, ok = true): void {
  (global.fetch as jest.Mock).mockResolvedValueOnce({
    ok,
    status: ok ? 200 : 500,
    text: async () => 'Internal Server Error',
    json: async () => ({
      choices: [{ message: { content } }],
    }),
  });
}

describe('parseMedicalTermResponse', () => {
  it('strips markdown fences before parsing', () => {
    const content =
      '```json\n{"terms":[{"term":"Tachycardia","explanation":"Fast heart rate"}]}\n```';

    expect(stripMarkdownFences(content)).toBe(
      '{"terms":[{"term":"Tachycardia","explanation":"Fast heart rate"}]}'
    );
    expect(parseMedicalTermResponse(content)?.terms[0].term).toBe('Tachycardia');
  });

  it('returns null for invalid JSON', () => {
    expect(parseMedicalTermResponse('not-json')).toBeNull();
  });

  it('returns null when terms is missing', () => {
    expect(parseMedicalTermResponse('{"ok":true}')).toBeNull();
  });

  it('drops malformed term entries', () => {
    const parsed = parseMedicalTermResponse(
      JSON.stringify({
        terms: [
          { term: 'Hypertension', explanation: 'High blood pressure' },
          { term: '', explanation: 'missing name' },
          { term: 'Asthma' },
        ],
      })
    );

    expect(parsed?.terms).toEqual([
      { term: 'Hypertension', explanation: 'High blood pressure' },
    ]);
  });
});

describe('MedicalTermService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    medicalTermService.resetProcessedTerms();
  });

  it('returns an empty list for empty or whitespace transcription', async () => {
    await expect(medicalTermService.detectMedicalTerms('')).resolves.toEqual({
      terms: [],
    });
    await expect(medicalTermService.detectMedicalTerms('   ')).resolves.toEqual({
      terms: [],
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('parses a valid JSON response', async () => {
    mockGptResponse(
      JSON.stringify({
        terms: [{ term: 'Hypertension', explanation: 'High blood pressure' }],
      })
    );

    const result = await medicalTermService.detectMedicalTerms(
      'Patient has hypertension.'
    );

    expect(result?.terms).toEqual([
      { term: 'Hypertension', explanation: 'High blood pressure' },
    ]);
  });

  it('cleans markdown from a GPT response before parsing', async () => {
    mockGptResponse(
      '```json\n{"terms": [{"term": "Tachycardia", "explanation": "Fast heart rate"}]}\n```'
    );

    const result = await medicalTermService.detectMedicalTerms(
      'Patient has tachycardia.'
    );

    expect(result?.terms[0].term).toBe('Tachycardia');
  });

  it('filters duplicate terms case-insensitively', async () => {
    const payload = JSON.stringify({
      terms: [{ term: 'Hypertension', explanation: 'High blood pressure' }],
    });
    mockGptResponse(payload);
    mockGptResponse(
      JSON.stringify({
        terms: [{ term: 'hypertension', explanation: 'High blood pressure' }],
      })
    );

    const first = await medicalTermService.detectMedicalTerms(
      'Patient has hypertension.'
    );
    const second = await medicalTermService.detectMedicalTerms(
      'Patient still has hypertension.'
    );

    expect(first?.terms).toHaveLength(1);
    expect(second?.terms).toHaveLength(0);
    expect(medicalTermService.isTermProcessed('HYPERTENSION')).toBe(true);
    expect(medicalTermService.getProcessedCount()).toBe(1);
  });

  it('returns null on API error', async () => {
    mockGptResponse('{}', false);

    await expect(
      medicalTermService.detectMedicalTerms('Patient has hypertension.')
    ).resolves.toBeNull();
  });

  it('returns null on network error', async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    await expect(
      medicalTermService.detectMedicalTerms('Patient has hypertension.')
    ).resolves.toBeNull();
  });

  it('returns an empty list when GPT content is missing', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ choices: [{ message: {} }] }),
    });

    await expect(
      medicalTermService.detectMedicalTerms('Patient has hypertension.')
    ).resolves.toEqual({ terms: [] });
  });

  it('returns null when GPT content cannot be parsed', async () => {
    mockGptResponse('definitely not json');

    await expect(
      medicalTermService.detectMedicalTerms('Patient has hypertension.')
    ).resolves.toBeNull();
  });
});
