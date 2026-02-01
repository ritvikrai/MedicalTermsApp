import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Text,
  Alert,
} from 'react-native';
import { PopupContainer } from '../components/PopupContainer';
import { StreamingControls } from '../components/StreamingControls';
import {
  audioStreamService,
  whisperService,
  medicalTermService,
} from '../services';
import { MedicalTerm } from '../types';

export const MainScreen: React.FC = () => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [medicalTerms, setMedicalTerms] = useState<MedicalTerm[]>([]);
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [termsCount, setTermsCount] = useState(0);

  // Check API configuration on mount
  useEffect(() => {
    if (!whisperService.isConfigured()) {
      Alert.alert(
        'API Key Required',
        'Please add your OpenAI API key in src/config/index.ts to use this app.',
        [{ text: 'OK' }]
      );
    }
  }, []);

  // Handle incoming audio chunks
  const handleAudioChunk = useCallback(async (audioUri: string) => {
    setIsProcessing(true);

    try {
      // Step 1: Transcribe audio using Whisper
      // Note: Audio file is automatically deleted after transcription
      const transcription = await whisperService.transcribe(audioUri);

      if (transcription && transcription.trim().length > 0) {
        // Update transcript preview
        setTranscriptPreview(transcription);

        // Step 2: Detect medical terms in transcription
        const result = await medicalTermService.detectMedicalTerms(transcription);

        if (result && result.terms.length > 0) {
          // Create MedicalTerm objects with unique IDs
          const newTerms: MedicalTerm[] = result.terms.map((t) => ({
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            term: t.term,
            explanation: t.explanation,
            timestamp: Date.now(),
          }));

          // Add new terms to state
          setMedicalTerms((prev) => [...prev, ...newTerms]);
          setTermsCount((prev) => prev + newTerms.length);
        }
      }
    } catch (error) {
      console.error('Error processing audio chunk:', error);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // Start streaming
  const handleStartStreaming = useCallback(async () => {
    if (!whisperService.isConfigured()) {
      Alert.alert(
        'API Key Required',
        'Please add your OpenAI API key in src/config/index.ts before starting.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Reset state for new session
    medicalTermService.resetProcessedTerms();
    setMedicalTerms([]);
    setTranscriptPreview('');
    setTermsCount(0);

    const started = await audioStreamService.startStreaming(handleAudioChunk);

    if (started) {
      setIsStreaming(true);
    } else {
      Alert.alert(
        'Permission Required',
        'Microphone permission is required to use this feature. Please enable it in your device settings.',
        [{ text: 'OK' }]
      );
    }
  }, [handleAudioChunk]);

  // Stop streaming
  const handleStopStreaming = useCallback(async () => {
    await audioStreamService.stopStreaming();
    setIsStreaming(false);
    setIsProcessing(false);
  }, []);

  // Dismiss a popup card
  const handleDismissCard = useCallback((id: string) => {
    setMedicalTerms((prev) => prev.filter((term) => term.id !== id));
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Medical Term Listener</Text>
        <Text style={styles.subtitle}>
          Identifies and explains medical terms in real-time
        </Text>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <StreamingControls
          isStreaming={isStreaming}
          isProcessing={isProcessing}
          onStart={handleStartStreaming}
          onStop={handleStopStreaming}
          transcriptPreview={transcriptPreview}
          termsCount={termsCount}
        />
      </View>

      {/* Privacy notice */}
      <View style={styles.privacyNotice}>
        <Text style={styles.privacyIcon}>🔒</Text>
        <Text style={styles.privacyText}>
          Audio is processed in real-time and never saved or recorded
        </Text>
      </View>

      {/* Popup cards overlay */}
      <PopupContainer terms={medicalTerms} onDismiss={handleDismissCard} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  controlsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#F5F5F5',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
  },
  privacyIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  privacyText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
});
