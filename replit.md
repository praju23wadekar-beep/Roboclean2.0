# RoboClean 2.0

A professional mobile app for controlling a robotic vacuum/mop via Bluetooth Classic (RFCOMM). Built with Expo React Native.

## Architecture

- **Frontend**: Expo React Native (file-based routing via Expo Router)
- **Backend**: Express.js (serves landing page; no robot-specific API needed)
- **Bluetooth**: `react-native-bluetooth-classic` (native, requires EAS build; simulated in Expo Go)
- **Voice**: `@react-native-voice/voice` (native, requires EAS build; simulated in Expo Go)
- **Font**: Exo 2 (`@expo-google-fonts/exo-2`) — tech/futuristic aesthetic

## App Structure

```
app/
  _layout.tsx          # Root layout with providers (BT, Robot, QueryClient)
  index.tsx            # Bluetooth scan/connect screen (launch screen)
  control.tsx          # Main control panel
  car-mode.tsx         # Car mode (landscape orientation)
  (tabs)/              # Legacy tabs (redirect to /)
context/
  BluetoothContext.tsx # Bluetooth state management
  RobotContext.tsx     # Robot state (mode, toggles, battery, voice)
lib/
  bluetooth-service.ts # Bluetooth Classic RFCOMM abstraction layer
  voice-service.ts     # Voice recognition abstraction layer
```

## Color Palette

- Background: `#0B0F1A` (deep dark navy)
- Surface: `#141B2D`
- Cyan accent: `#00D4FF`
- Blue: `#1E5FFF`
- Green: `#00FF88`
- Red: `#FF3B5C`
- Amber: `#FFB800`

## Robot Bluetooth Commands (RFCOMM)

| Command | String |
|---------|--------|
| Forward | `F\n` |
| Backward | `B\n` |
| Left | `L\n` |
| Right | `R\n` |
| Stop | `S\n` |
| Vacuum ON | `V1\n` |
| Vacuum OFF | `V0\n` |
| Pump ON | `P1\n` |
| Pump OFF | `P0\n` |
| Brushes ON | `BR1\n` |
| Brushes OFF | `BR0\n` |
| Obstacle Mode | `OA\n` |
| Car Mode | `CM\n` |
| Dock | `DOCK\n` |
| Mop Start | `MOP\n` |

## Features

1. **Bluetooth Scan Screen** — Permission + device scan, connect to robot
2. **Control Panel** — Voice button, Vacuum/Brushes/Pump toggles, battery display
3. **Voice Commands** — 15 accepted commands, processed via Speech Recognition
4. **Obstacle Mode** — Default autonomous mode, robot avoids obstacles
5. **Car Mode** — Landscape screen with D-pad directional controls
6. **Dock Mode** — Auto-triggered on low battery or voice command

## Building for Production (EAS)

Real Bluetooth and voice recognition require a custom native build:
```bash
npx eas build --platform android --profile preview
```

Add to eas.json:
```json
{
  "build": {
    "preview": {
      "android": { "buildType": "apk" }
    }
  }
}
```

## Dev Notes

- Bluetooth and Voice are simulated in Expo Go (preview mode banner shown)
- `react-native-bluetooth-classic` must be added to app.json plugins for EAS
- Screen orientation lock only works on native (suppressed on web)
- Battery drains 0.1% every 30 seconds (simulation); auto-docks below 15%
