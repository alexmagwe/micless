# WebRTC Audio Streaming Setup

This guide will help you set up and use the WebRTC audio streaming functionality in the Micless app.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- `react-native-webrtc@124.0.5`
- `@config-plugins/react-native-webrtc@12.0.0`
- `socket.io-client@^4.8.1`
- `socket.io@^4.8.1` (for signaling server)

### 2. Build with WebRTC Support

Since WebRTC requires native code, you'll need to create a development build:

```bash
# For iOS
npx expo run:ios

# For Android  
npx expo run:android

# Or create a development build
npx expo prebuild --clean
```

### 3. Start the Signaling Server (for Network Mode)

In a separate terminal, start the signaling server:

```bash
npm run signaling-server
```

This starts a local WebSocket server on `http://localhost:3000` for WebRTC signaling.

## 📱 Features

### Local Mode (Offline Audio Loopback)
- **Ultra-low latency**: <50ms audio delay
- **Echo cancellation**: Prevents feedback loops
- **Noise suppression**: Reduces background noise
- **Works offline**: No internet connection required

### Network Mode (Real-time Streaming)
- **Multi-device streaming**: Stream audio to remote devices
- **Room-based connections**: Share a simple room ID
- **Professional quality**: 44.1kHz audio sampling
- **Cross-platform**: Works between iOS, Android, and web

## 🎯 How to Use

### Local Audio Amplification

1. Open the app and go to the **WebRTC** tab
2. Ensure **Local** mode is selected (default)
3. Tap the speaker button to start
4. Speak into the microphone - your voice will be amplified through speakers
5. Keep the phone away from speakers to prevent feedback

### Network Audio Streaming

1. Start the signaling server: `npm run signaling-server`
2. Go to the **WebRTC** tab
3. Switch to **Network** mode
4. Tap the antenna button to start
5. Share the generated Room ID with receivers
6. Other devices can join using the same Room ID

### Connecting Multiple Devices

**Device 1 (Broadcaster):**
1. Switch to Network mode
2. Tap to start streaming
3. Note the Room ID (e.g., "A1B2C3")

**Device 2+ (Receivers):**
1. Switch to Network mode
2. Enter the same Room ID
3. Tap to connect
4. Audio from Device 1 will stream to all receivers

## 🔧 Technical Details

### WebRTC Configuration
- **STUN Servers**: Google's public STUN servers for NAT traversal
- **Audio Constraints**: 
  - Sample Rate: 44.1kHz
  - Channels: Mono (1 channel)
  - Echo Cancellation: Enabled
  - Noise Suppression: Enabled
  - Auto Gain Control: Enabled

### Signaling Server
- **Protocol**: WebSocket via Socket.IO
- **Port**: 3000 (configurable)
- **Room Management**: Automatic broadcaster/receiver role assignment
- **ICE Handling**: Full ICE candidate exchange

### Audio Processing
- **Local Mode**: Direct WebRTC peer connection loopback
- **Network Mode**: P2P connection via signaling server
- **Latency**: 20-200ms depending on network conditions
- **Quality**: Professional-grade audio streaming

## 🛠️ Development

### Signaling Server Code
The signaling server (`signaling-server.js`) handles:
- Room management
- Peer connection signaling
- ICE candidate exchange
- Automatic role assignment (broadcaster/receiver)

### WebRTC Component
The main component (`components/WebRTCAudioManager.tsx`) includes:
- Audio stream management
- Peer connection handling
- UI controls and status display
- Real-time audio level monitoring

### Configuration
Edit the signaling server URL in `WebRTCAudioManager.tsx`:
```typescript
const SIGNALING_SERVER = 'http://localhost:3000'; // Change this to your server URL
```

## 📋 Troubleshooting

### "Permission Required" Error
- Ensure microphone permissions are granted
- Check device privacy settings

### "Failed to start network streaming" Error
- Make sure the signaling server is running
- Check network connectivity
- Verify the server URL is correct

### Audio Feedback in Local Mode
- Keep the phone away from speakers
- Reduce volume if necessary
- Use headphones for testing

### No Audio in Network Mode
- Check both devices have microphone permissions
- Ensure both devices use the same Room ID
- Verify network connectivity between devices

### Build Errors
- Run `npx expo prebuild --clean` to regenerate native code
- Make sure all dependencies are installed
- Check that you're using a development build (not Expo Go)

## 🌐 Deployment

### Production Signaling Server
For production use, deploy the signaling server to a cloud service:
- Heroku, Railway, or similar
- Update the `SIGNALING_SERVER` URL in the app
- Use HTTPS/WSS for secure connections

### STUN/TURN Servers
For better network traversal in production:
- Consider using your own TURN servers
- Services like Twilio, Agora, or AWS provide WebRTC infrastructure

## 📚 Additional Resources

- [React Native WebRTC Documentation](https://github.com/react-native-webrtc/react-native-webrtc)
- [WebRTC MDN Guide](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Expo Development Builds](https://docs.expo.dev/development/build/)