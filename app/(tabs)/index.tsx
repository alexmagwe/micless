import { MicrophoneControl } from '@/components/MicrophoneControl';
import ParallaxScrollView from '@/components/ParallaxScrollView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { StyleSheet } from 'react-native';

export default function HomeScreen() {
  const handleMicrophoneStatusChange = (isActive: boolean) => {
    console.log('Microphone status changed:', isActive);
    // You can add haptic feedback here if desired
  };

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <ThemedView style={styles.headerImageContainer}>
          <IconSymbol name="waveform" size={80} color="white" />
        </ThemedView>
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Micless</ThemedText>
        <ThemedText type="subtitle">Phone as Microphone</ThemedText>
      </ThemedView>

      <ThemedView style={styles.microphoneContainer}>
        <MicrophoneControl onStatusChange={handleMicrophoneStatusChange} />
      </ThemedView>

      <ThemedView style={styles.infoContainer}>
        <ThemedText type="defaultSemiBold" style={styles.infoTitle}>
          How it works:
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Tap the microphone button to start recording
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Watch the real-time audio level as you speak
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Audio is recorded with high quality settings
        </ThemedText>
        <ThemedText style={styles.infoText}>
          • Tap again to stop recording
        </ThemedText>
        <ThemedText style={styles.phaseText}>
          📱 Phase 1 Complete - Audio recording with live monitoring
        </ThemedText>
        <ThemedText style={styles.nextPhaseText}>
          🚀 Check the WebRTC tab for Phase 2 - Real-time audio streaming!
        </ThemedText>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerImageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  microphoneContainer: {
    minHeight: 300,
    justifyContent: 'center',
  },
  infoContainer: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  infoTitle: {
    marginBottom: 12,
    fontSize: 16,
  },
  infoText: {
    marginVertical: 4,
    lineHeight: 20,
  },
  phaseText: {
    marginTop: 12,
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    textAlign: 'center',
  },
  nextPhaseText: {
    marginTop: 8,
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '600',
    textAlign: 'center',
  },
});
