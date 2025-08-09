import ParallaxScrollView from '@/components/ParallaxScrollView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { WebRTCAudioManager } from '@/components/WebRTCAudioManager';
import { StyleSheet } from 'react-native';

export default function WebRTCScreen() {
    const handleWebRTCStatusChange = (isActive: boolean, mode: 'local' | 'network') => {
        console.log('WebRTC status changed:', { isActive, mode });
        // You can add haptic feedback here if desired
    };

    return (
        <ParallaxScrollView
            headerBackgroundColor={{ light: '#D0D0D0', dark: '#353636' }}
            headerImage={
                <ThemedView style={styles.headerImageContainer}>
                    <IconSymbol name="antenna.radiowaves.left.and.right" size={80} color="white" />
                </ThemedView>
            }>
            <ThemedView style={styles.titleContainer}>
                <ThemedText type="title">WebRTC Audio</ThemedText>
                <ThemedText type="subtitle">Real-time Audio Streaming</ThemedText>
            </ThemedView>

            <ThemedView style={styles.webrtcContainer}>
                <WebRTCAudioManager onStatusChange={handleWebRTCStatusChange} />
            </ThemedView>

            <ThemedView style={styles.infoContainer}>
                <ThemedText type="defaultSemiBold" style={styles.infoTitle}>
                    Features:
                </ThemedText>

                <ThemedView style={styles.featureSection}>
                    <ThemedText type="defaultSemiBold" style={styles.featureTitle}>
                        🎯 Local Mode:
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Ultra-low latency audio loopback (&lt;50ms)
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Built-in echo cancellation and noise suppression
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Works offline without internet connection
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Perfect for personal amplification
                    </ThemedText>
                </ThemedView>

                <ThemedView style={styles.featureSection}>
                    <ThemedText type="defaultSemiBold" style={styles.featureTitle}>
                        🌐 Network Mode:
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Stream audio to remote devices over WiFi/cellular
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Share audio using simple connection ID
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Professional-grade real-time communication
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Cross-platform compatibility
                    </ThemedText>
                </ThemedView>

                <ThemedView style={styles.featureSection}>
                    <ThemedText type="defaultSemiBold" style={styles.featureTitle}>
                        ⚡ Technical Features:
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • WebRTC with STUN servers for NAT traversal
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Automatic gain control and audio optimization
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Real-time audio level monitoring
                    </ThemedText>
                    <ThemedText style={styles.infoText}>
                        • Professional audio quality (44.1kHz)
                    </ThemedText>
                </ThemedView>

                <ThemedText style={styles.warningText}>
                    🚀 This is Phase 2 - Professional WebRTC implementation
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
    webrtcContainer: {
        minHeight: 400,
        justifyContent: 'center',
    },
    infoContainer: {
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 12,
        padding: 16,
        marginTop: 20,
    },
    infoTitle: {
        marginBottom: 16,
        fontSize: 18,
        textAlign: 'center',
    },
    featureSection: {
        marginBottom: 16,
    },
    featureTitle: {
        fontSize: 16,
        marginBottom: 8,
        color: '#2196F3',
    },
    infoText: {
        marginVertical: 2,
        lineHeight: 20,
        paddingLeft: 8,
    },
    warningText: {
        marginTop: 16,
        fontSize: 14,
        color: '#4CAF50',
        fontWeight: '600',
        textAlign: 'center',
    },
});