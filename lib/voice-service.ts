export type VoiceCommand =
  | "forward"
  | "back"
  | "left"
  | "right"
  | "stop"
  | "start vacuuming"
  | "start mopping"
  | "enter obstacle avoidance mode"
  | "go to charging station"
  | "brushes on"
  | "brushes off"
  | "vacuum on"
  | "vacuum off"
  | "pump on"
  | "pump off";

export const VOICE_COMMANDS: VoiceCommand[] = [
  "forward",
  "back",
  "left",
  "right",
  "stop",
  "start vacuuming",
  "start mopping",
  "enter obstacle avoidance mode",
  "go to charging station",
  "brushes on",
  "brushes off",
  "vacuum on",
  "vacuum off",
  "pump on",
  "pump off",
];

function matchCommand(transcript: string): VoiceCommand | null {
  const lower = transcript.toLowerCase().trim();
  for (const cmd of VOICE_COMMANDS) {
    if (lower.includes(cmd)) return cmd;
  }
  if (lower.includes("obstacle") || lower.includes("avoidance")) {
    return "enter obstacle avoidance mode";
  }
  if (lower.includes("charging") || lower.includes("dock") || lower.includes("charge")) {
    return "go to charging station";
  }
  if (lower.includes("vacu")) return "start vacuuming";
  if (lower.includes("mop")) return "start mopping";
  return null;
}

let Voice: any = null;

try {
  Voice = require("@react-native-voice/voice").default;
} catch {
}

const isVoiceAvailable = !!Voice;

class VoiceService {
  private _isSimulated = !isVoiceAvailable;
  private _onCommand: ((cmd: VoiceCommand) => void) | null = null;
  private _onError: ((msg: string) => void) | null = null;
  private _onListeningChange: ((v: boolean) => void) | null = null;
  private _listening = false;
  private _mockTimeout: ReturnType<typeof setTimeout> | null = null;

  get isSimulated() {
    return this._isSimulated;
  }

  get isListening() {
    return this._listening;
  }

  init(
    onCommand: (cmd: VoiceCommand) => void,
    onError: (msg: string) => void,
    onListeningChange: (v: boolean) => void
  ) {
    this._onCommand = onCommand;
    this._onError = onError;
    this._onListeningChange = onListeningChange;

    if (isVoiceAvailable) {
      Voice.onSpeechResults = (e: any) => {
        const results: string[] = e.value || [];
        for (const r of results) {
          const cmd = matchCommand(r);
          if (cmd) {
            this._onCommand?.(cmd);
            break;
          }
        }
        this._setListening(false);
      };
      Voice.onSpeechError = (e: any) => {
        this._onError?.(e.error?.message || "Voice recognition error");
        this._setListening(false);
      };
      Voice.onSpeechEnd = () => {
        this._setListening(false);
      };
    }
  }

  private _setListening(v: boolean) {
    this._listening = v;
    this._onListeningChange?.(v);
  }

  async start(): Promise<void> {
    if (isVoiceAvailable) {
      try {
        await Voice.start("en-US");
        this._setListening(true);
      } catch (e: any) {
        this._onError?.(e.message || "Failed to start voice");
      }
      return;
    }

    this._setListening(true);
    if (this._mockTimeout) clearTimeout(this._mockTimeout);
    this._mockTimeout = setTimeout(() => {
      this._setListening(false);
    }, 3000);
  }

  async stop(): Promise<void> {
    if (isVoiceAvailable) {
      try {
        await Voice.stop();
      } catch {}
    }
    if (this._mockTimeout) {
      clearTimeout(this._mockTimeout);
      this._mockTimeout = null;
    }
    this._setListening(false);
  }

  async destroy(): Promise<void> {
    if (isVoiceAvailable) {
      try {
        await Voice.destroy();
      } catch {}
    }
  }

  simulateCommand(cmd: VoiceCommand) {
    this._onCommand?.(cmd);
  }
}

export const voiceService = new VoiceService();
