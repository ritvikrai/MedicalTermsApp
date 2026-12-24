import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

interface StreamingControlsProps {
  isStreaming: boolean;
  isProcessing: boolean;
  onStart: () => void;
  onStop: () => void;
  transcriptPreview: string;
  termsCount: number;
}

export const StreamingControls: React.FC<StreamingControlsProps> = ({
  isStreaming,
  isProcessing,
  onStart,
  onStop,
  transcriptPreview,
  termsCount,
}) => {
  return (
    <View style={styles.container}>
      {/* Status indicator */}
      <View style={styles.statusContainer}>
        <View
          style={[
            styles.statusDot,
            isStreaming ? styles.statusActive : styles.statusInactive,
          ]}
        />
        <Text style={styles.statusText}>
          {isStreaming ? 'Listening...' : 'Ready'}
        </Text>
        {isProcessing && (
          <ActivityIndicator
            size="small"
            color="#4CAF50"
            style={styles.processingIndicator}
          />
        )}
      </View>

      {/* Live transcript preview */}
      {transcriptPreview.length > 0 && (
        <View style={styles.transcriptContainer}>
          <Text style={styles.transcriptLabel}>Latest transcript:</Text>
          <Text style={styles.transcriptText} numberOfLines={2}>
            {`"${transcriptPreview}"`}
          </Text>
        </View>
      )}

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{termsCount}</Text>
          <Text style={styles.statLabel}>Terms Found</Text>
        </View>
      </View>

      {/* Main control button */}
      <TouchableOpacity
        style={[
          styles.button,
          isStreaming ? styles.stopButton : styles.startButton,
        ]}
        onPress={isStreaming ? onStop : onStart}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonIcon}>{isStreaming ? '⏹' : '🎤'}</Text>
        <Text style={styles.buttonText}>
          {isStreaming ? 'Stop Listening' : 'Start Listening'}
        </Text>
      </TouchableOpacity>

      {/* Instructions */}
      <Text style={styles.instructions}>
        {isStreaming
          ? 'Speak clearly. Medical terms will appear as popup cards.'
          : 'Tap the button to start listening for medical terms.'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusActive: {
    backgroundColor: '#4CAF50',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  statusInactive: {
    backgroundColor: '#9E9E9E',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  processingIndicator: {
    marginLeft: 10,
  },
  transcriptContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 12,
    width: '100%',
    marginBottom: 20,
  },
  transcriptLabel: {
    fontSize: 11,
    color: '#888',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  transcriptText: {
    fontSize: 14,
    color: '#333',
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#4CAF50',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    width: '100%',
    maxWidth: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  stopButton: {
    backgroundColor: '#f44336',
  },
  buttonIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  instructions: {
    marginTop: 20,
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
