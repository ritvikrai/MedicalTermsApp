import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MedicalTerm } from '../types';
import { PopupCard } from './PopupCard';

interface PopupContainerProps {
  terms: MedicalTerm[];
  onDismiss: (id: string) => void;
}

export const PopupContainer: React.FC<PopupContainerProps> = ({
  terms,
  onDismiss,
}) => {
  // Show only the most recent 5 terms to avoid overwhelming the screen
  const visibleTerms = terms.slice(-5);

  return (
    <View style={styles.container} pointerEvents="box-none">
      {visibleTerms.map((term, index) => (
        <PopupCard
          key={term.id}
          term={term}
          onDismiss={onDismiss}
          index={index}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'box-none',
  },
});
