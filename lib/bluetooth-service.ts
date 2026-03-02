/**
 * Bluetooth Classic (RFCOMM) service for RoboClean 2.0
 *
 * Uses react-native-bluetooth-classic for native Android Bluetooth Classic.
 * This module requires a standalone EAS APK build to function with real hardware.
 * In Expo Go, simulation mode is used automatically.
 *
 * EAS Build: npx eas build --platform android --profile preview
 */

import { Platform } from "react-native";

export interface BluetoothDevice {
  id: string;
  name: string;
  address: string;
  bonded: boolean;
}

export const ROBOT_COMMANDS = {
  FORWARD: "F\n",
  BACKWARD: "B\n",
  LEFT: "L\n",
  RIGHT: "R\n",
  STOP: "S\n",
  VACUUM_ON: "V1\n",
  VACUUM_OFF: "V0\n",
  PUMP_ON: "P1\n",
  PUMP_OFF: "P0\n",
  BRUSHES_ON: "BR1\n",
  BRUSHES_OFF: "BR0\n",
  OBSTACLE_MODE: "OA\n",
  CAR_MODE: "CM\n",
  DOCK: "DOCK\n",
  MOP_START: "MOP\n",
};

// Attempt to load the native Bluetooth Classic module.
// - Expo Go: require() will throw → isBluetoothAvailable = false → simulation mode
// - EAS APK:  require() succeeds  → real Bluetooth
let RNBluetooth: any = null;
let isBluetoothAvailable = false;

try {
  const mod = require("react-native-bluetooth-classic");
  RNBluetooth = mod.default ?? mod;
  // Only treat as available if the native module is actually linked
  if (RNBluetooth && typeof RNBluetooth.isBluetoothEnabled === "function") {
    isBluetoothAvailable = Platform.OS === "android" || Platform.OS === "ios";
  }
} catch {
  // Running in Expo Go or web — use simulation
}

export const MOCK_DEVICES: BluetoothDevice[] = [
  { id: "AA:BB:CC:DD:EE:01", name: "RoboClean_2A3F", address: "AA:BB:CC:DD:EE:01", bonded: true },
  { id: "AA:BB:CC:DD:EE:02", name: "RoboClean_X7B1", address: "AA:BB:CC:DD:EE:02", bonded: false },
  { id: "00:21:13:01:F2:C0", name: "HC-05_Robot",   address: "00:21:13:01:F2:C0", bonded: false },
];

class BluetoothService {
  private connectedAddress: string | null = null;
  private connectedDeviceObj: any = null;
  private _simulated = !isBluetoothAvailable;

  get isSimulated() {
    return this._simulated;
  }

  /** Ask user to enable Bluetooth (Android only). Returns true if permitted. */
  async requestPermission(): Promise<boolean> {
    if (!isBluetoothAvailable) return true;
    try {
      const enabled = await RNBluetooth.isBluetoothEnabled();
      if (!enabled) {
        await RNBluetooth.requestBluetoothEnabled();
      }
      return true;
    } catch (e) {
      console.error("[BT] requestPermission error:", e);
      return false;
    }
  }

  async isEnabled(): Promise<boolean> {
    if (!isBluetoothAvailable) return true;
    try {
      return await RNBluetooth.isBluetoothEnabled();
    } catch {
      return false;
    }
  }

  /** Returns already-paired (bonded) devices — no scanning needed. */
  async getBondedDevices(): Promise<BluetoothDevice[]> {
    if (!isBluetoothAvailable) {
      return new Promise((r) => setTimeout(() => r(MOCK_DEVICES), 800));
    }
    try {
      const raw: any[] = await RNBluetooth.getBondedDevices();
      return raw.map((d) => ({
        id: d.address,
        name: d.name || "Unknown Device",
        address: d.address,
        bonded: true,
      }));
    } catch (e) {
      console.error("[BT] getBondedDevices error:", e);
      return [];
    }
  }

  /**
   * Active discovery scan — finds nearby discoverable devices.
   * NOTE: On Android 12+ you need BLUETOOTH_SCAN permission at runtime.
   */
  async startDiscovery(): Promise<BluetoothDevice[]> {
    if (!isBluetoothAvailable) {
      return new Promise((r) => setTimeout(() => r(MOCK_DEVICES), 2500));
    }
    try {
      const raw: any[] = await RNBluetooth.startDiscovery();
      return raw.map((d) => ({
        id: d.address,
        name: d.name || "Unknown Device",
        address: d.address,
        bonded: false,
      }));
    } catch (e) {
      console.error("[BT] startDiscovery error:", e);
      return [];
    }
  }

  async cancelDiscovery(): Promise<void> {
    if (!isBluetoothAvailable) return;
    try {
      await RNBluetooth.cancelDiscovery();
    } catch {}
  }

  /** Connect to a device by RFCOMM (SPP profile). */
  async connect(device: BluetoothDevice): Promise<boolean> {
    if (!isBluetoothAvailable) {
      return new Promise((r) => {
        setTimeout(() => {
          this.connectedAddress = device.address;
          r(true);
        }, 1500);
      });
    }
    try {
      const conn = await RNBluetooth.connectToDevice(device.address, {});
      this.connectedDeviceObj = conn;
      this.connectedAddress = device.address;
      return true;
    } catch (e) {
      console.error("[BT] connect error:", e);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (!isBluetoothAvailable) {
      this.connectedAddress = null;
      this.connectedDeviceObj = null;
      return;
    }
    try {
      if (this.connectedDeviceObj?.disconnect) {
        await this.connectedDeviceObj.disconnect();
      } else if (this.connectedAddress) {
        // Fallback: module-level disconnect
        await RNBluetooth.disconnectFromDevice?.(this.connectedAddress);
      }
    } catch {}
    this.connectedAddress = null;
    this.connectedDeviceObj = null;
  }

  /**
   * Write a command string to the connected robot via RFCOMM.
   * The command strings are defined in ROBOT_COMMANDS above.
   */
  async sendCommand(command: string): Promise<boolean> {
    if (!isBluetoothAvailable) {
      console.log("[BT] SIMULATED:", command.trim());
      return true;
    }
    if (!this.connectedAddress) {
      console.warn("[BT] sendCommand: not connected");
      return false;
    }
    try {
      // Prefer device object write() if available, else module-level writeToDevice
      if (this.connectedDeviceObj?.write) {
        await this.connectedDeviceObj.write(command);
      } else {
        await RNBluetooth.writeToDevice(this.connectedAddress, command);
      }
      return true;
    } catch (e) {
      console.error("[BT] sendCommand error:", e);
      return false;
    }
  }

  isConnected(): boolean {
    return !!this.connectedAddress;
  }

  getConnectedAddress(): string | null {
    return this.connectedAddress;
  }
}

export const bluetoothService = new BluetoothService();
