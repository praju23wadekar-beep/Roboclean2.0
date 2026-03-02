import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import { Platform, PermissionsAndroid } from "react-native";
import {
  bluetoothService,
  BluetoothDevice,
} from "@/lib/bluetooth-service";

interface BluetoothContextValue {
  isSimulated: boolean;
  isEnabled: boolean;
  isScanning: boolean;
  isConnecting: boolean;
  permissionGranted: boolean;
  connectedDevice: BluetoothDevice | null;
  devices: BluetoothDevice[];
  startScan: () => Promise<void>;
  stopScan: () => Promise<void>;
  connect: (device: BluetoothDevice) => Promise<boolean>;
  disconnect: () => Promise<void>;
  sendCommand: (command: string) => Promise<boolean>;
}

const BluetoothContext = createContext<BluetoothContextValue | null>(null);

/**
 * Request all runtime Bluetooth + Location permissions for Android.
 * Android < 12: requires ACCESS_FINE_LOCATION for BT scanning.
 * Android 12+:  requires BLUETOOTH_SCAN, BLUETOOTH_CONNECT.
 */
async function requestAndroidBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== "android") return true;

  try {
    const apiLevel = Platform.Version as number;

    if (apiLevel >= 31) {
      // Android 12+
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      return (
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
        result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED
      );
    } else {
      // Android < 12
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: "Location Permission",
          message: "Bluetooth scanning requires location access on Android.",
          buttonPositive: "Allow",
        }
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch (e) {
    console.error("[BT] Permission request error:", e);
    return false;
  }
}

export function BluetoothProvider({ children }: { children: ReactNode }) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<BluetoothDevice | null>(null);
  const [devices, setDevices] = useState<BluetoothDevice[]>([]);

  useEffect(() => {
    const init = async () => {
      // 1. Request Android runtime permissions
      const androidGranted = await requestAndroidBluetoothPermissions();
      setPermissionGranted(androidGranted);

      // 2. Ask the BT service to enable / confirm Bluetooth
      const btGranted = await bluetoothService.requestPermission();

      if (androidGranted && btGranted) {
        const enabled = await bluetoothService.isEnabled();
        setIsEnabled(enabled);

        // 3. Load already-bonded (paired) devices immediately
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
      if (ok) setConnectedDevice(device);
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
      permissionGranted,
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
      permissionGranted,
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
