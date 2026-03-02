import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import {
  bluetoothService,
  BluetoothDevice,
  ROBOT_COMMANDS,
} from "@/lib/bluetooth-service";

interface BluetoothContextValue {
  isSimulated: boolean;
  isEnabled: boolean;
  isScanning: boolean;
  isConnecting: boolean;
  connectedDevice: BluetoothDevice | null;
  devices: BluetoothDevice[];
  startScan: () => Promise<void>;
  stopScan: () => Promise<void>;
  connect: (device: BluetoothDevice) => Promise<boolean>;
  disconnect: () => Promise<void>;
  sendCommand: (command: string) => Promise<boolean>;
}

const BluetoothContext = createContext<BluetoothContextValue | null>(null);

export function BluetoothProvider({ children }: { children: ReactNode }) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<BluetoothDevice | null>(null);
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);

  useEffect(() => {
    const init = async () => {
      const granted = await bluetoothService.requestPermission();
      if (granted) {
        const enabled = await bluetoothService.isEnabled();
        setIsEnabled(enabled);
        const bonded = await bluetoothService.getBondedDevices();
        setDevices(bonded);
      }
    };
    init();
  }, []);

  const startScan = useCallback(async () => {
    setIsScanning(true);
    try {
      const found = await bluetoothService.startDiscovery();
      setDevices((prev) => {
        const merged = [...prev];
        for (const d of found) {
          if (!merged.find((m) => m.id === d.id)) {
            merged.push(d);
          }
        }
        return merged;
      });
    } finally {
      setIsScanning(false);
    }
  }, []);

  const stopScan = useCallback(async () => {
    await bluetoothService.cancelDiscovery();
    setIsScanning(false);
  }, []);

  const connect = useCallback(async (device: BluetoothDevice): Promise<boolean> => {
    setIsConnecting(true);
    try {
      const ok = await bluetoothService.connect(device);
      if (ok) {
        setConnectedDevice(device);
      }
      return ok;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    await bluetoothService.disconnect();
    setConnectedDevice(null);
  }, []);

  const sendCommand = useCallback(async (command: string): Promise<boolean> => {
    return bluetoothService.sendCommand(command);
  }, []);

  const value = useMemo(
    () => ({
      isSimulated: bluetoothService.isSimulated,
      isEnabled,
      isScanning,
      isConnecting,
      connectedDevice,
      devices,
      startScan,
      stopScan,
      connect,
      disconnect,
      sendCommand,
    }),
    [
      isEnabled,
      isScanning,
      isConnecting,
      connectedDevice,
      devices,
      startScan,
      stopScan,
      connect,
      disconnect,
      sendCommand,
    ]
  );

  return (
    <BluetoothContext.Provider value={value}>
      {children}
    </BluetoothContext.Provider>
  );
}

export function useBluetooth() {
  const ctx = useContext(BluetoothContext);
  if (!ctx) throw new Error("useBluetooth must be used within BluetoothProvider");
  return ctx;
}
