import { Colors } from '@/constants/Colors';
import { useColorScheme } from '@/hooks/useColorScheme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import {
    mediaDevices,
    MediaStream,
    RTCIceCandidate,
    RTCPeerConnection,
    RTCSessionDescription
} from 'react-native-webrtc';
import { io, Socket } from 'socket.io-client';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { IconSymbol } from './ui/IconSymbol';

interface WebRTCAudioManagerProps {
    onStatusChange?: (isActive: boolean, mode: 'local' | 'network') => void;
}

type ConnectionMode = 'local' | 'network';
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export function WebRTCAudioManager({ onStatusChange }: WebRTCAudioManagerProps) {
    // Core states
    const [isActive, setIsActive] = useState(false);
    const [connectionMode, setConnectionMode] = useState<ConnectionMode>('local');
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
    const [audioLevel, setAudioLevel] = useState(0);
    const [networkId, setNetworkId] = useState('');

    // WebRTC refs
    const localPeerConnection = useRef<RTCPeerConnection | null>(null);
    const remotePeerConnection = useRef<RTCPeerConnection | null>(null);
    const localStream = useRef<MediaStream | null>(null);
    const audioLevelInterval = useRef<ReturnType<typeof setInterval> | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const [userRole, setUserRole] = useState<'broadcaster' | 'receiver' | null>(null);

    const colorScheme = useColorScheme();

    // WebRTC Configuration
    const rtcConfiguration = {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
        ],
        iceCandidatePoolSize: 10,
    };

    useEffect(() => {
        return () => {
            cleanup();
        };
    }, []);

    const cleanup = useCallback(async () => {
        // Clear audio level monitoring
        if (audioLevelInterval.current) {
            clearInterval(audioLevelInterval.current);
            audioLevelInterval.current = null;
        }

        // Stop local stream
        if (localStream.current) {
            localStream.current.getTracks().forEach(track => track.stop());
            localStream.current = null;
        }

        // Close peer connections
        if (localPeerConnection.current) {
            localPeerConnection.current.close();
            localPeerConnection.current = null;
        }
        if (remotePeerConnection.current) {
            remotePeerConnection.current.close();
            remotePeerConnection.current = null;
        }

        // Disconnect socket
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        setIsActive(false);
        setConnectionStatus('disconnected');
        setAudioLevel(0);
        setUserRole(null);
        onStatusChange?.(false, connectionMode);
    }, [connectionMode, onStatusChange]);

    const requestPermissions = async (): Promise<boolean> => {
        try {
            // Request microphone permissions
            const stream = await mediaDevices.getUserMedia({
                audio: true,
                video: false,
            });

            // Test that we got the stream and immediately stop it
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (error) {
            console.error('Permission denied:', error);
            Alert.alert(
                'Permission Required',
                'Microphone access is required for audio streaming.'
            );
            return false;
        }
    };

    const startAudioStream = async (): Promise<MediaStream | null> => {
        try {
            const stream = await mediaDevices.getUserMedia({
                audio: true,
                video: false,
            });

            localStream.current = stream;
            startAudioLevelMonitoring(stream);
            return stream;
        } catch (error) {
            console.error('Failed to start audio stream:', error);
            throw error;
        }
    };

    const startAudioLevelMonitoring = (stream: MediaStream) => {
        // Simulate audio level monitoring
        // In a real implementation, you'd use Web Audio API or native audio analysis
        audioLevelInterval.current = setInterval(() => {
            if (stream && stream.getAudioTracks().length > 0) {
                // Simulate audio levels based on random values
                // In production, you'd analyze the actual audio stream
                const simulatedLevel = Math.random() * 80 + 10; // 10-90%
                setAudioLevel(simulatedLevel);
            }
        }, 100);
    };

    const startLocalLoopback = async () => {
        try {
            setConnectionStatus('connecting');

            const stream = await startAudioStream();
            if (!stream) throw new Error('Failed to get audio stream');

            // Create local peer connection for loopback
            const pc = new RTCPeerConnection(rtcConfiguration);
            localPeerConnection.current = pc;

            // Add audio track
            const audioTrack = stream.getAudioTracks()[0];
            pc.addTrack(audioTrack, stream);

            // Set up to receive remote stream (which will be our own audio)
            (pc as any).ontrack = (event: any) => {
                console.log('Received local audio track for playback');
                // The remote stream will be played through speakers automatically
            };

            // Set up ICE candidate handling
            (pc as any).onicecandidate = (event: any) => {
                if (event.candidate) {
                    // In local loopback, we handle our own ICE candidates
                    console.log('ICE candidate for local loopback:', event.candidate);
                }
            };

            (pc as any).onconnectionstatechange = () => {
                console.log('Connection state:', (pc as any).connectionState);
                if ((pc as any).connectionState === 'connected') {
                    setConnectionStatus('connected');
                } else if ((pc as any).connectionState === 'failed') {
                    setConnectionStatus('error');
                }
            };

            // Create offer and answer for local loopback
            const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: false,
            });
            await pc.setLocalDescription(offer);

            // For local loopback, we act as both client and server
            await pc.setRemoteDescription(offer);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            setConnectionStatus('connected');
            setIsActive(true);
            onStatusChange?.(true, 'local');

        } catch (error) {
            console.error('Failed to start local loopback:', error);
            setConnectionStatus('error');
            Alert.alert('Error', 'Failed to start local audio loopback');
        }
    };

    const connectToSignalingServer = useCallback((roomId: string) => {
        const SIGNALING_SERVER = 'http://localhost:3000'; // Change this to your server URL

        const socket = io(SIGNALING_SERVER);
        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('Connected to signaling server');
            socket.emit('join-room', roomId);
        });

        socket.on('joined-room', (room) => {
            console.log('Joined room:', room);
        });

        socket.on('role-assigned', (role: 'broadcaster' | 'receiver') => {
            console.log('Role assigned:', role);
            setUserRole(role);
        });

        socket.on('receiver-joined', async (receiverId: string) => {
            console.log('Receiver joined:', receiverId);
            if (userRole === 'broadcaster') {
                await createOffer(receiverId);
            }
        });

        socket.on('offer', async (data: { offer: RTCSessionDescription, from: string }) => {
            console.log('Received offer from:', data.from);
            await handleOffer(data.offer, data.from);
        });

        socket.on('answer', async (data: { answer: RTCSessionDescription, from: string }) => {
            console.log('Received answer from:', data.from);
            await handleAnswer(data.answer);
        });

        socket.on('ice-candidate', async (data: { candidate: RTCIceCandidate, from: string }) => {
            console.log('Received ICE candidate from:', data.from);
            await handleIceCandidate(data.candidate);
        });

        socket.on('disconnect', () => {
            console.log('Disconnected from signaling server');
            setConnectionStatus('disconnected');
        });

        return socket;
    }, [userRole]);

    const createOffer = async (targetId: string) => {
        try {
            const pc = localPeerConnection.current;
            if (!pc) return;

            const offer = await pc.createOffer({
                offerToReceiveAudio: false,
                offerToReceiveVideo: false,
            });

            await pc.setLocalDescription(offer);

            if (socketRef.current) {
                socketRef.current.emit('offer', {
                    offer: offer,
                    target: targetId
                });
            }
        } catch (error) {
            console.error('Error creating offer:', error);
        }
    };

    const handleOffer = async (offer: RTCSessionDescription, fromId: string) => {
        try {
            // Create a new peer connection for receiving
            const pc = new RTCPeerConnection(rtcConfiguration);
            remotePeerConnection.current = pc;

            (pc as any).ontrack = (event: any) => {
                console.log('Received remote audio track');
                // Remote audio will be played automatically
            };

            (pc as any).onicecandidate = (event: any) => {
                if (event.candidate && socketRef.current) {
                    socketRef.current.emit('ice-candidate', {
                        candidate: event.candidate,
                        target: fromId
                    });
                }
            };

            (pc as any).onconnectionstatechange = () => {
                console.log('Connection state changed:', (pc as any).connectionState);
                if ((pc as any).connectionState === 'connected') {
                    setConnectionStatus('connected');
                }
            };

            await pc.setRemoteDescription(offer);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            if (socketRef.current) {
                socketRef.current.emit('answer', {
                    answer: answer,
                    target: fromId
                });
            }
        } catch (error) {
            console.error('Error handling offer:', error);
        }
    };

    const handleAnswer = async (answer: RTCSessionDescription) => {
        try {
            const pc = localPeerConnection.current;
            if (pc) {
                await pc.setRemoteDescription(answer);
            }
        } catch (error) {
            console.error('Error handling answer:', error);
        }
    };

    const handleIceCandidate = async (candidate: RTCIceCandidate) => {
        try {
            const pc = localPeerConnection.current || remotePeerConnection.current;
            if (pc) {
                await pc.addIceCandidate(candidate);
            }
        } catch (error) {
            console.error('Error handling ICE candidate:', error);
        }
    };

    const startNetworkStreaming = async () => {
        try {
            setConnectionStatus('connecting');

            const stream = await startAudioStream();
            if (!stream) throw new Error('Failed to get audio stream');

            // Generate room ID
            const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
            setNetworkId(roomId);

            // Connect to signaling server
            connectToSignalingServer(roomId);

            // Create peer connection for network streaming
            const pc = new RTCPeerConnection(rtcConfiguration);
            localPeerConnection.current = pc;

            // Add audio track
            const audioTrack = stream.getAudioTracks()[0];
            pc.addTrack(audioTrack, stream);

            (pc as any).onicecandidate = (event: any) => {
                if (event.candidate && socketRef.current) {
                    // ICE candidates will be sent through signaling
                    console.log('Local ICE candidate generated');
                }
            };

            (pc as any).onconnectionstatechange = () => {
                console.log('Network connection state:', (pc as any).connectionState);
                if ((pc as any).connectionState === 'connected') {
                    setConnectionStatus('connected');
                }
            };

            setIsActive(true);
            onStatusChange?.(true, 'network');

        } catch (error) {
            console.error('Failed to start network streaming:', error);
            setConnectionStatus('error');
            Alert.alert('Error', 'Failed to start network streaming. Make sure the signaling server is running.');
        }
    };

    const toggleAudio = async () => {
        if (isActive) {
            await cleanup();
        } else {
            const hasPermission = await requestPermissions();
            if (!hasPermission) return;

            if (connectionMode === 'local') {
                await startLocalLoopback();
            } else {
                await startNetworkStreaming();
            }
        }
    };

    const getButtonColor = () => {
        const colors = Colors[colorScheme ?? 'light'];
        if (connectionStatus === 'error') return '#FF4444';
        if (isActive) return '#4CAF50';
        if (connectionStatus === 'connecting') return '#FF9800';
        return colors.tint;
    };

    const getStatusText = () => {
        if (connectionStatus === 'error') return 'ERROR';
        if (connectionStatus === 'connecting') return 'CONNECTING...';
        if (isActive) return `ACTIVE (${connectionMode.toUpperCase()})`;
        return 'INACTIVE';
    };

    const getInstructionText = () => {
        if (connectionMode === 'local') {
            return isActive
                ? "Local audio loopback active - your voice is amplified through speakers"
                : "Tap to start local audio loopback (microphone to speakers)";
        } else {
            return isActive
                ? `Network streaming active - Share ID: ${networkId}`
                : "Tap to start network audio streaming";
        }
    };

    return (
        <ThemedView style={styles.container}>
            {/* Status Display */}
            <ThemedView style={styles.statusContainer}>
                <ThemedText type="subtitle" style={styles.statusText}>
                    WebRTC Status: {getStatusText()}
                </ThemedText>

                {/* Mode Selector */}
                <ThemedView style={styles.modeSelector}>
                    <ThemedText style={styles.modeLabel}>Mode:</ThemedText>
                    <ThemedView style={styles.modeToggleContainer}>
                        <ThemedText style={[styles.modeOption, connectionMode === 'local' && styles.modeActive]}>
                            Local
                        </ThemedText>
                        <Switch
                            value={connectionMode === 'network'}
                            onValueChange={(value) => {
                                if (!isActive) {
                                    setConnectionMode(value ? 'network' : 'local');
                                }
                            }}
                            disabled={isActive}
                            thumbColor={getButtonColor()}
                            trackColor={{ false: '#767577', true: getButtonColor() }}
                        />
                        <ThemedText style={[styles.modeOption, connectionMode === 'network' && styles.modeActive]}>
                            Network
                        </ThemedText>
                    </ThemedView>
                </ThemedView>

                {/* Audio Level Display */}
                {isActive && (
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
                )}

                {/* Network ID Display */}
                {isActive && connectionMode === 'network' && (
                    <ThemedView style={styles.networkIdContainer}>
                        <ThemedText style={styles.networkIdLabel}>Room ID:</ThemedText>
                        <ThemedText style={styles.networkIdText}>{networkId}</ThemedText>
                        {userRole && (
                            <ThemedText style={styles.roleText}>
                                Role: {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
                            </ThemedText>
                        )}
                    </ThemedView>
                )}
            </ThemedView>

            {/* Main Control Button */}
            <TouchableOpacity
                style={[
                    styles.controlButton,
                    {
                        backgroundColor: getButtonColor(),
                        shadowColor: getButtonColor(),
                    }
                ]}
                onPress={toggleAudio}
                activeOpacity={0.8}
                disabled={connectionStatus === 'connecting'}
            >
                <IconSymbol
                    name={connectionMode === 'local' ?
                        (isActive ? "speaker.wave.2.fill" : "speaker.wave.2") :
                        (isActive ? "antenna.radiowaves.left.and.right" : "antenna.radiowaves.left.and.right.slash")
                    }
                    size={60}
                    color="white"
                />
            </TouchableOpacity>

            {/* Instructions */}
            <ThemedView style={styles.instructionsContainer}>
                <ThemedText style={styles.instructionText}>
                    {getInstructionText()}
                </ThemedText>

                <ThemedText style={styles.helperText}>
                    {connectionMode === 'local'
                        ? "• Keep phone away from speakers to prevent feedback\n• Uses WebRTC for ultra-low latency\n• Works offline"
                        : "• Share the ID with receivers\n• Low latency over WiFi/cellular\n• Works across devices"
                    }
                </ThemedText>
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
        width: '100%',
    },
    statusText: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    modeSelector: {
        alignItems: 'center',
        marginBottom: 16,
    },
    modeLabel: {
        fontSize: 16,
        marginBottom: 8,
        fontWeight: '600',
    },
    modeToggleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    modeOption: {
        fontSize: 14,
        fontWeight: '500',
        opacity: 0.6,
    },
    modeActive: {
        opacity: 1,
        fontWeight: 'bold',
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
    networkIdContainer: {
        marginTop: 16,
        alignItems: 'center',
        padding: 12,
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 8,
    },
    networkIdLabel: {
        fontSize: 14,
        marginBottom: 4,
        opacity: 0.8,
    },
    networkIdText: {
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 2,
    },
    roleText: {
        fontSize: 14,
        marginTop: 4,
        opacity: 0.8,
        fontStyle: 'italic',
    },
    controlButton: {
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
    instructionsContainer: {
        alignItems: 'center',
        marginTop: 20,
    },
    instructionText: {
        fontSize: 16,
        textAlign: 'center',
        fontWeight: '600',
        marginBottom: 12,
        lineHeight: 24,
    },
    helperText: {
        fontSize: 14,
        textAlign: 'center',
        opacity: 0.7,
        lineHeight: 20,
    },
});