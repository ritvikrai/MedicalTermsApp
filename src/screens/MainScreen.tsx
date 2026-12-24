import React, { useState, useCallback, useEffect, useRef } from 'react';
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
import { isApiConfigured } from '../config';
import { MedicalTerm } from '../types';

const API_KEY_ALERT =
  'Set EXPO_PUBLIC_OPENAI_API_KEY or add your OpenAI API key in src/config/index.ts.';

export const MainScreen: React.FC = () => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [medicalTerms, setMedicalTerms] = useState<MedicalTerm[]>([]);
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [termsCount, setTermsCount] = useState(0);
  const processingQueue = useRef(Promise.resolve());
  const pendingChunks = useRef(0);

  useEffect(() => {
    if (!isApiConfigured()) {
      Alert.alert('API Key Required', API_KEY_ALERT, [{ text: 'OK' }]);
    }
  }, []);

  const processAudioChunk = useCallback(async (audioUri: string) => {
    try {
      // Audio file is deleted after transcription.
      const transcription = await whisperService.transcribe(audioUri);

      if (transcription && transcription.trim().length > 0) {
        setTranscriptPreview(transcription);

        const result = await medicalTermService.detectMedicalTerms(transcription);

        if (result && result.terms.length > 0) {
          const newTerms: MedicalTerm[] = result.terms.map((term) => ({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
            term: term.term,
            explanation: term.explanation,
            timestamp: Date.now(),
          }));

          setMedicalTerms((prev) => [...prev, ...newTerms]);
          setTermsCount((prev) => prev + newTerms.length);
        }
      }
    } catch (error) {
      console.error('Error processing audio chunk:', error);
    }
  }, []);

  // Queue chunks so overlapping recordings cannot race UI or term-cache updates.
  const handleAudioChunk = useCallback(
    (audioUri: string) => {
      pendingChunks.current += 1;
      setIsProcessing(true);

      processingQueue.current = processingQueue.current
        .then(() => processAudioChunk(audioUri))
        .finally(() => {
          pendingChunks.current -= 1;
          if (pendingChunks.current === 0) {
            setIsProcessing(false);
          }
        });
    },
    [processAudioChunk]
  );

  const handleStartStreaming = useCallback(async () => {
    if (!isApiConfigured()) {
      Alert.alert('API Key Required', API_KEY_ALERT, [{ text: 'OK' }]);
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
