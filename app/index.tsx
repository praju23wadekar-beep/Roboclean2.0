import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useBluetooth } from "@/context/BluetoothContext";
import { BluetoothDevice } from "@/lib/bluetooth-service";
import COLORS from "@/constants/colors";

function DeviceItem({
  device,
  index,
  onConnect,
  isConnecting,
}: {
  device: BluetoothDevice;
  index: number;
  onConnect: (d: BluetoothDevice) => void;
  isConnecting: boolean;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()}>
      <Pressable
        style={({ pressed }) => [styles.deviceCard, pressed && styles.deviceCardPressed]}
        onPress={() => onConnect(device)}
        disabled={isConnecting}
      >
        <View style={styles.deviceIcon}>
          <MaterialCommunityIcons
            name={device.bonded ? "bluetooth-connect" : "bluetooth"}
            size={22}
            color={device.bonded ? COLORS.green : COLORS.cyan}
          />
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{device.name}</Text>
          <Text style={styles.deviceAddress}>{device.address}</Text>
        </View>
        <View style={styles.deviceStatus}>
          {device.bonded && (
            <View style={styles.pairedBadge}>
              <Text style={styles.pairedText}>PAIRED</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function PulseRing({ delay = 0 }: { delay?: number }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withRepeat(
        withTiming(2.2, { duration: 1800, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withTiming(0, { duration: 1800, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: 70,
          height: 70,
          borderRadius: 35,
          borderWidth: 1.5,
          borderColor: COLORS.cyan,
        },
        animStyle,
      ]}
    />
  );
}

export default function BluetoothScreen() {
  const insets = useSafeAreaInsets();
  const { devices, isScanning, isConnecting, connectedDevice, startScan, connect, isSimulated } =
    useBluetooth();

  const connectingRef = useRef(false);

  useEffect(() => {
    startScan();
  }, []);

  const handleConnect = async (device: BluetoothDevice) => {
    if (connectingRef.current) return;
    connectingRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const ok = await connect(device);
    connectingRef.current = false;
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/control");
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <LinearGradient
        colors={["#0D1528", COLORS.background]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
        <View style={styles.logoWrapper}>
          <PulseRing delay={0} />
          <PulseRing delay={600} />
          <PulseRing delay={1200} />
          <LinearGradient
            colors={[COLORS.blueDark, "#0A1A3E"]}
            style={styles.logoCircle}
          >
            <MaterialCommunityIcons name="robot-vacuum" size={36} color={COLORS.cyan} />
          </LinearGradient>
        </View>
        <Text style={styles.appName}>RoboClean 2.0</Text>
        <Text style={styles.appTagline}>Intelligent Robotic Control</Text>

        {isSimulated && (
          <View style={styles.simulationBanner}>
            <Ionicons name="information-circle" size={14} color={COLORS.amber} />
            <Text style={styles.simulationText}>
              Preview Mode — Build APK for real Bluetooth
            </Text>
          </View>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Available Devices</Text>
          <Pressable
            style={({ pressed }) => [styles.scanBtn, pressed && { opacity: 0.7 }]}
            onPress={() => {
              Haptics.selectionAsync();
              startScan();
            }}
            disabled={isScanning}
          >
            {isScanning ? (
              <ActivityIndicator size="small" color={COLORS.cyan} />
            ) : (
              <>
                <Ionicons name="refresh" size={14} color={COLORS.cyan} />
                <Text style={styles.scanBtnText}>Scan</Text>
              </>
            )}
          </Pressable>
        </View>

        {isScanning && devices.length === 0 && (
          <View style={styles.scanningState}>
            <ActivityIndicator size="large" color={COLORS.cyan} />
            <Text style={styles.scanningText}>Scanning for devices...</Text>
          </View>
        )}

        <FlatList
          data={devices}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <DeviceItem
              device={item}
              index={index}
              onConnect={handleConnect}
              isConnecting={isConnecting}
            />
          )}
          ListEmptyComponent={
            !isScanning ? (
              <View style={styles.emptyState}>
                <MaterialCommunityIcons
                  name="bluetooth-off"
                  size={48}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyText}>No devices found</Text>
                <Text style={styles.emptySubText}>
                  Make sure your robot is powered on and in range
                </Text>
              </View>
            ) : null
          }
          scrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </Animated.View>

      {isConnecting && (
        <View style={styles.connectingOverlay}>
          <ActivityIndicator size="large" color={COLORS.cyan} />
          <Text style={styles.connectingText}>Connecting...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    alignItems: "center",
    paddingTop: 24,
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: COLORS.cyanDim,
  },
  appName: {
    fontSize: 28,
    fontFamily: "Exo2_700Bold",
    color: COLORS.textPrimary,
    letterSpacing: 1.5,
  },
  appTagline: {
    fontSize: 13,
    fontFamily: "Exo2_400Regular",
    color: COLORS.cyan,
    letterSpacing: 2,
    marginTop: 4,
    textTransform: "uppercase",
  },
  simulationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#2A1F00",
    borderWidth: 1,
    borderColor: COLORS.amberDim,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 16,
  },
  simulationText: {
    fontSize: 12,
    fontFamily: "Exo2_400Regular",
    color: COLORS.amber,
  },
  section: {
    flex: 1,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textSecondary,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  scanBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.cyanGlow,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.borderAccent,
  },
  scanBtnText: {
    fontSize: 13,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
  },
  listContent: {
    gap: 10,
    paddingBottom: 20,
  },
  deviceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  deviceCardPressed: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.cyanDim,
  },
  deviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.cyanGlow,
    borderWidth: 1,
    borderColor: COLORS.borderAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 15,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textPrimary,
  },
  deviceAddress: {
    fontSize: 12,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    marginTop: 2,
  },
  deviceStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pairedBadge: {
    backgroundColor: "#003322",
    borderWidth: 1,
    borderColor: COLORS.greenDim,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pairedText: {
    fontSize: 10,
    fontFamily: "Exo2_700Bold",
    color: COLORS.green,
    letterSpacing: 0.5,
  },
  scanningState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 16,
  },
  scanningText: {
    fontSize: 14,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textSecondary,
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  connectingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,15,26,0.85)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  connectingText: {
    fontSize: 18,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
  },
});
