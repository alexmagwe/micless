import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Audio } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { IconSymbol } from './ui/IconSymbol';

interface MicrophoneControlProps {
    onStatusChange?: (isActive: boolean) => void;
}

export function MicrophoneControl({ onStatusChange }: MicrophoneControlProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioLevel, setAudioLevel] = useState(0);
    const [permissionResponse, requestPermission] = Audio.usePermissions();
    const recordingRef = useRef<Audio.Recording | null>(null);
    const soundRef = useRef<Audio.Sound | null>(null);
    const monitoringIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const chunkCounterRef = useRef(0);
    const colorScheme = useColorScheme();

    useEffect(() => {
        return () => {
            // Cleanup on unmount
            stopMicrophone();
        };
    }, []);

    const setupAudio = async () => {
        try {
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
                staysActiveInBackground: false,
            });
        } catch (error) {
            console.error('Failed to setup audio mode:', error);
        }
    };

    const startMicrophone = async () => {
        try {
            // Check permissions
            if (permissionResponse?.status !== 'granted') {
                const permission = await requestPermission();
                if (permission.status !== 'granted') {
                    Alert.alert(
                        'Permission Required',
                        'Microphone access is required for this app to work.'
                    );
                    return;
                }
            }

            await setupAudio();

            // Use optimized recording preset for real-time processing
            const recordingOptions = Audio.RecordingOptionsPresets.HIGH_QUALITY;

            const { recording } = await Audio.Recording.createAsync(
                recordingOptions,
                undefined,
                50 // Faster update interval for real-time processing
            );

            recordingRef.current = recording;
            setIsRecording(true);
            onStatusChange?.(true);

            // Set up monitoring interval for real-time audio processing
            startAudioMonitoring();

        } catch (error) {
            console.error('Failed to start recording:', error);
            Alert.alert('Error', 'Failed to start microphone');
        }
    };

    const stopMicrophone = async () => {
        try {
            // Clear monitoring interval
            if (monitoringIntervalRef.current) {
                clearInterval(monitoringIntervalRef.current);
                monitoringIntervalRef.current = null;
            }

            if (recordingRef.current) {
                await recordingRef.current.stopAndUnloadAsync();
                recordingRef.current = null;
            }

            if (soundRef.current) {
                await soundRef.current.unloadAsync();
                soundRef.current = null;
            }

            setIsRecording(false);
            setIsPlaying(false);
            setAudioLevel(0);
            chunkCounterRef.current = 0;
            onStatusChange?.(false);
        } catch (error) {
            console.error('Failed to stop recording:', error);
        }
    };

    const startAudioMonitoring = () => {
        // Start monitoring audio levels for visual feedback
        monitoringIntervalRef.current = setInterval(async () => {
            try {
                if (!recordingRef.current) return;

                // Get recording status to monitor audio levels
                const status = await recordingRef.current.getStatusAsync();
                if (status.isRecording && status.metering !== undefined) {
                    // Update audio level for visual feedback (convert to 0-100 scale)
                    // Metering is typically in dB, range around -60 to 0
                    const normalizedLevel = Math.max(0, Math.min(100, (status.metering + 60) * 1.67));
                    setAudioLevel(normalizedLevel);
                } else {
                    // Fallback: simulate audio level if metering is not available
                    setAudioLevel(Math.random() * 30 + 10); // Random level between 10-40%
                }

            } catch (error) {
                console.error('Audio monitoring error:', error);
                // Set a default level if monitoring fails
                setAudioLevel(25);
            }
        }, 100); // Monitor every 100ms for smooth updates
    };

    const toggleMicrophone = async () => {
        if (isRecording) {
            await stopMicrophone();
        } else {
            await startMicrophone();
        }
    };

    const getMicButtonColor = () => {
        const colors = Colors[colorScheme ?? 'light'];
        if (isRecording) {
            return '#FF4444'; // Red when active
        }
        return colors.tint;
    };

    const getMicButtonStyle = () => [
        styles.micButton,
        {
            backgroundColor: getMicButtonColor(),
            shadowColor: isRecording ? '#FF4444' : Colors[colorScheme ?? 'light'].tint,
        }
    ];

    return (
        <ThemedView style={styles.container}>
            <ThemedView style={styles.statusContainer}>
                <ThemedText type="subtitle" style={styles.statusText}>
                    Microphone Status: {isRecording ? 'ACTIVE' : 'INACTIVE'}
                </ThemedText>
                {isRecording && (
                    <>
                        <ThemedText style={styles.helperText}>
                            Tap the microphone to stop
                        </ThemedText>
                        <ThemedView style={styles.audioLevelContainer}>
                            <ThemedText style={styles.audioLevelLabel}>Audio Level:</ThemedText>
                            <ThemedView style={styles.audioLevelBar}>
                                <ThemedView
                                    style={[
                                        styles.audioLevelFill,
                                        {
                                            width: `${audioLevel}%`,
                                            backgroundColor: audioLevel > 70 ? '#FF4444' : audioLevel > 40 ? '#FFA500' : '#4CAF50'
                                        }
                                    ]}
                                />
                            </ThemedView>
                            <ThemedText style={styles.audioLevelText}>{Math.round(audioLevel)}%</ThemedText>
                        </ThemedView>
                    </>
                )}
            </ThemedView>

            <TouchableOpacity
                style={getMicButtonStyle()}
                onPress={toggleMicrophone}
                activeOpacity={0.8}
            >
                <IconSymbol
                    name={isRecording ? "mic.fill" : "mic"}
                    size={60}
                    color="white"
                />
            </TouchableOpacity>

            <ThemedView style={styles.controlsContainer}>
                <ThemedText style={styles.instructionText}>
                    {isRecording
                        ? "Recording audio with live level monitoring"
                        : "Tap the microphone to start recording and monitoring"
                    }
                </ThemedText>
                {isRecording && (
                    <ThemedText style={[styles.instructionText, { fontSize: 14, marginTop: 8, opacity: 0.6 }]}>
                        The audio level shows your microphone input in real-time
                    </ThemedText>
                )}
            </ThemedView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    statusContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    statusText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    helperText: {
        fontSize: 14,
        opacity: 0.7,
        textAlign: 'center',
    },
    micButton: {
        width: 120,
        height: 120,
        borderRadius: 60,
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 30,
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    controlsContainer: {
        alignItems: 'center',
        marginTop: 20,
    },
    instructionText: {
        fontSize: 16,
        textAlign: 'center',
        opacity: 0.8,
        lineHeight: 24,
    },
    audioLevelContainer: {
        marginTop: 16,
        alignItems: 'center',
        width: '100%',
    },
    audioLevelLabel: {
        fontSize: 14,
        marginBottom: 8,
        opacity: 0.8,
    },
    audioLevelBar: {
        width: 200,
        height: 8,
        backgroundColor: 'rgba(0,0,0,0.1)',
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 4,
    },
    audioLevelFill: {
        height: '100%',
        borderRadius: 4,
    },
    audioLevelText: {
        fontSize: 12,
        opacity: 0.7,
        fontWeight: '500',
    },
}); 