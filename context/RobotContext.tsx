import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  ReactNode,
} from "react";
import { ROBOT_COMMANDS } from "@/lib/bluetooth-service";
import { VoiceCommand, voiceService } from "@/lib/voice-service";
import { useBluetooth } from "@/context/BluetoothContext";

export type RobotMode = "obstacle" | "car" | "dock";

interface RobotState {
  mode: RobotMode;
  vacuumOn: boolean;
  brushesOn: boolean;
  pumpOn: boolean;
  batteryLevel: number;
  isListening: boolean;
  lastCommand: string;
}

interface RobotContextValue extends RobotState {
  setMode: (mode: RobotMode) => Promise<void>;
  setVacuum: (on: boolean) => Promise<void>;
  setBrushes: (on: boolean) => Promise<void>;
  setPump: (on: boolean) => Promise<void>;
  startListening: () => Promise<void>;
  stopListening: () => Promise<void>;
  sendDirectionCommand: (cmd: string) => Promise<void>;
}

const RobotContext = createContext<RobotContextValue | null>(null);

export function RobotProvider({ children }: { children: ReactNode }) {
  const { sendCommand, connectedDevice } = useBluetooth();

  const [mode, setModeState] = useState<RobotMode>("obstacle");
  const [vacuumOn, setVacuumOn] = useState(false);
  const [brushesOn, setBrushesOn] = useState(false);
  const [pumpOn, setPumpOn] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(78);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState("");

  const batteryRef = useRef(batteryLevel);
  batteryRef.current = batteryLevel;

  useEffect(() => {
    const interval = setInterval(() => {
      setBatteryLevel((prev) => {
        const next = Math.max(0, prev - 0.1);
        if (next < 15 && mode !== "dock") {
          handleVoiceCommand("go to charging station");
        }
        return Math.round(next * 10) / 10;
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [mode]);

  const handleVoiceCommand = useCallback(
    async (cmd: VoiceCommand) => {
      setLastCommand(cmd);
      switch (cmd) {
        case "forward":
          await sendCommand(ROBOT_COMMANDS.FORWARD);
          break;
        case "back":
          await sendCommand(ROBOT_COMMANDS.BACKWARD);
          break;
        case "left":
          await sendCommand(ROBOT_COMMANDS.LEFT);
          break;
        case "right":
          await sendCommand(ROBOT_COMMANDS.RIGHT);
          break;
        case "stop":
          await sendCommand(ROBOT_COMMANDS.STOP);
          break;
        case "start vacuuming":
          setVacuumOn(true);
          await sendCommand(ROBOT_COMMANDS.VACUUM_ON);
          break;
        case "start mopping":
          setPumpOn(true);
          await sendCommand(ROBOT_COMMANDS.MOP_START);
          break;
        case "enter obstacle avoidance mode":
          setModeState("obstacle");
          await sendCommand(ROBOT_COMMANDS.OBSTACLE_MODE);
          break;
        case "go to charging station":
          setModeState("dock");
          await sendCommand(ROBOT_COMMANDS.DOCK);
          break;
        case "brushes on":
          setBrushesOn(true);
          await sendCommand(ROBOT_COMMANDS.BRUSHES_ON);
          break;
        case "brushes off":
          setBrushesOn(false);
          await sendCommand(ROBOT_COMMANDS.BRUSHES_OFF);
          break;
        case "vacuum on":
          setVacuumOn(true);
          await sendCommand(ROBOT_COMMANDS.VACUUM_ON);
          break;
        case "vacuum off":
          setVacuumOn(false);
          await sendCommand(ROBOT_COMMANDS.VACUUM_OFF);
          break;
        case "pump on":
          setPumpOn(true);
          await sendCommand(ROBOT_COMMANDS.PUMP_ON);
          break;
        case "pump off":
          setPumpOn(false);
          await sendCommand(ROBOT_COMMANDS.PUMP_OFF);
          break;
      }
    },
    [sendCommand]
  );

  useEffect(() => {
    voiceService.init(
      handleVoiceCommand,
      (err) => console.error("Voice error:", err),
      setIsListening
    );
    return () => {
      voiceService.destroy();
    };
  }, [handleVoiceCommand]);

  const setMode = useCallback(
    async (newMode: RobotMode) => {
      setModeState(newMode);
      if (newMode === "obstacle") await sendCommand(ROBOT_COMMANDS.OBSTACLE_MODE);
      if (newMode === "car") await sendCommand(ROBOT_COMMANDS.CAR_MODE);
      if (newMode === "dock") await sendCommand(ROBOT_COMMANDS.DOCK);
    },
    [sendCommand]
  );

  const setVacuum = useCallback(
    async (on: boolean) => {
      setVacuumOn(on);
      await sendCommand(on ? ROBOT_COMMANDS.VACUUM_ON : ROBOT_COMMANDS.VACUUM_OFF);
    },
    [sendCommand]
  );

  const setBrushes = useCallback(
    async (on: boolean) => {
      setBrushesOn(on);
      await sendCommand(on ? ROBOT_COMMANDS.BRUSHES_ON : ROBOT_COMMANDS.BRUSHES_OFF);
    },
    [sendCommand]
  );

  const setPump = useCallback(
    async (on: boolean) => {
      setPumpOn(on);
      await sendCommand(on ? ROBOT_COMMANDS.PUMP_ON : ROBOT_COMMANDS.PUMP_OFF);
    },
    [sendCommand]
  );

  const startListening = useCallback(async () => {
    await voiceService.start();
  }, []);

  const stopListening = useCallback(async () => {
    await voiceService.stop();
  }, []);

  const sendDirectionCommand = useCallback(
    async (cmd: string) => {
      await sendCommand(cmd);
      setLastCommand(cmd.trim());
    },
    [sendCommand]
  );

  const value = useMemo(
    () => ({
      mode,
      vacuumOn,
      brushesOn,
      pumpOn,
      batteryLevel,
      isListening,
      lastCommand,
      setMode,
      setVacuum,
      setBrushes,
      setPump,
      startListening,
      stopListening,
      sendDirectionCommand,
    }),
    [
      mode,
      vacuumOn,
      brushesOn,
      pumpOn,
      batteryLevel,
      isListening,
      lastCommand,
      setMode,
      setVacuum,
      setBrushes,
      setPump,
      startListening,
      stopListening,
      sendDirectionCommand,
    ]
  );

  return <RobotContext.Provider value={value}>{children}</RobotContext.Provider>;
}

export function useRobot() {
  const ctx = useContext(RobotContext);
  if (!ctx) throw new Error("useRobot must be used within RobotProvider");
  return ctx;
}
