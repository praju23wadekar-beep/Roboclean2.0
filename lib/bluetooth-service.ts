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

let RNBluetoothClassic: any = null;

try {
  RNBluetoothClassic = require("react-native-bluetooth-classic").default;
} catch {
}

const isBluetoothAvailable = !!RNBluetoothClassic && Platform.OS !== "web";

export const MOCK_DEVICES: BluetoothDevice[] = [
  { id: "1", name: "RoboClean_2A3F", address: "AA:BB:CC:DD:EE:01", bonded: true },
  { id: "2", name: "RoboClean_X7B1", address: "AA:BB:CC:DD:EE:02", bonded: false },
  { id: "3", name: "HC-05_Robot", address: "00:21:13:01:F2:C0", bonded: false },
];

class BluetoothService {
  private connectedDevice: any = null;
  private _isSimulated = !isBluetoothAvailable;

  get isSimulated() {
    return this._isSimulated;
  }

  async requestPermission(): Promise<boolean> {
    if (!isBluetoothAvailable) return true;
    try {
      const enabled = await RNBluetoothClassic.isBluetoothEnabled();
      if (!enabled) {
        await RNBluetoothClassic.requestBluetoothEnabled();
      }
      return true;
    } catch (e) {
      console.error("BT permission error:", e);
      return false;
    }
  }

  async isEnabled(): Promise<boolean> {
    if (!isBluetoothAvailable) return true;
    try {
      return await RNBluetoothClassic.isBluetoothEnabled();
    } catch {
      return false;
    }
  }

  async getBondedDevices(): Promise<BluetoothDevice[]> {
    if (!isBluetoothAvailable) return MOCK_DEVICES;
    try {
      const devices = await RNBluetoothClassic.getBondedDevices();
      return devices.map((d: any) => ({
        id: d.address,
        name: d.name || "Unknown Device",
        address: d.address,
        bonded: true,
      }));
    } catch {
      return MOCK_DEVICES;
    }
  }

  async startDiscovery(): Promise<BluetoothDevice[]> {
    if (!isBluetoothAvailable) {
      return new Promise((resolve) =>
        setTimeout(() => resolve(MOCK_DEVICES), 2000)
      );
    }
    try {
      const devices = await RNBluetoothClassic.startDiscovery();
      return devices.map((d: any) => ({
        id: d.address,
        name: d.name || "Unknown Device",
        address: d.address,
        bonded: false,
      }));
    } catch {
      return [];
    }
  }

  async cancelDiscovery(): Promise<void> {
    if (!isBluetoothAvailable) return;
    try {
      await RNBluetoothClassic.cancelDiscovery();
    } catch {}
  }

  async connect(device: BluetoothDevice): Promise<boolean> {
    if (!isBluetoothAvailable) {
      this.connectedDevice = device;
      return new Promise((resolve) => setTimeout(() => resolve(true), 1500));
    }
    try {
      const conn = await RNBluetoothClassic.connectToDevice(device.address);
      this.connectedDevice = conn;
      return true;
    } catch (e) {
      console.error("BT connect error:", e);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (!isBluetoothAvailable || !this.connectedDevice) {
      this.connectedDevice = null;
      return;
    }
    try {
      await this.connectedDevice.disconnect();
    } catch {}
    this.connectedDevice = null;
  }

  async sendCommand(command: string): Promise<boolean> {
    if (!isBluetoothAvailable || !this.connectedDevice) {
      console.log("SIMULATED BT CMD:", command.trim());
      return true;
    }
    try {
      await this.connectedDevice.write(command);
      return true;
    } catch (e) {
      console.error("BT send error:", e);
      return false;
    }
  }

  isConnected(): boolean {
    return !!this.connectedDevice;
  }
}

export const bluetoothService = new BluetoothService();
