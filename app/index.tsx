import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Platform,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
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
    <Animated.View entering={FadeInDown.delay(index * 70).springify()}>
      <Pressable
        style={({ pressed }) => [
          styles.deviceCard,
          pressed && styles.deviceCardPressed,
          isConnecting && styles.deviceCardDisabled,
        ]}
        onPress={() => onConnect(device)}
        disabled={isConnecting}
      >
        <View
          style={[
            styles.deviceIcon,
            device.bonded && { backgroundColor: COLORS.green + "18", borderColor: COLORS.green + "44" },
          ]}
        >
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
      withRepeat(withTiming(2.4, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false)
    );
    opacity.value = withDelay(
      delay,
      withRepeat(withTiming(0, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false)
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        { position: "absolute", width: 72, height: 72, borderRadius: 36, borderWidth: 1.5, borderColor: COLORS.cyan },
        animStyle,
      ]}
    />
  );
}

export default function BluetoothScreen() {
  const insets = useSafeAreaInsets();
  const { devices, isScanning, isConnecting, startScan, connect, isSimulated, permissionGranted } =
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

      {/* Header */}
      <Animated.View entering={FadeIn.duration(700)} style={styles.header}>
        <View style={styles.logoWrapper}>
          <PulseRing delay={0} />
          <PulseRing delay={700} />
          <PulseRing delay={1400} />
          <LinearGradient
            colors={[COLORS.blueDark, "#0A1A3E"]}
            style={styles.logoCircle}
          >
            <MaterialCommunityIcons name="robot-vacuum" size={36} color={COLORS.cyan} />
          </LinearGradient>
        </View>
        <Text style={styles.appName}>RoboClean 2.0</Text>
        <Text style={styles.appTagline}>Intelligent Robotic Control</Text>
      </Animated.View>

      {/* Info banners */}
      <Animated.View entering={FadeInDown.delay(200)} style={styles.bannerRow}>
        {isSimulated ? (
          /* EAS Build required banner */
          <View style={styles.infoCard}>
            <View style={styles.infoHeader}>
              <MaterialCommunityIcons name="information-outline" size={18} color={COLORS.amber} />
              <Text style={styles.infoTitle}>Preview Mode — Expo Go</Text>
            </View>
            <Text style={styles.infoBody}>
              Real Bluetooth Classic (RFCOMM) requires a standalone APK. Tap below to build.
            </Text>
            <View style={styles.infoSteps}>
              <Text style={styles.infoStep}>1. Install EAS CLI:  npm install -g eas-cli</Text>
              <Text style={styles.infoStep}>2. Login:  eas login</Text>
              <Text style={styles.infoStep}>3. Build APK:  eas build --platform android --profile preview</Text>
              <Text style={styles.infoStep}>4. Install APK on your Android device</Text>
            </View>
            <Text style={styles.infoSub}>Simulated devices shown below for UI testing.</Text>
          </View>
        ) : !permissionGranted ? (
          /* Permission denied banner */
          <View style={[styles.infoCard, { borderColor: COLORS.redDim }]}>
            <View style={styles.infoHeader}>
              <MaterialCommunityIcons name="bluetooth-off" size={18} color={COLORS.red} />
              <Text style={[styles.infoTitle, { color: COLORS.red }]}>Bluetooth Permission Denied</Text>
            </View>
            <Text style={styles.infoBody}>
              Bluetooth and Location permissions are required to scan for devices.
              Please grant them in Settings.
            </Text>
            <Pressable
              style={styles.settingsBtn}
              onPress={() => Linking.openSettings()}
            >
              <Ionicons name="settings-outline" size={14} color={COLORS.cyan} />
              <Text style={styles.settingsBtnText}>Open Settings</Text>
            </Pressable>
          </View>
        ) : (
          /* Real BT — ready */
          <View style={[styles.infoCard, { borderColor: COLORS.green + "44", backgroundColor: "#001A0D" }]}>
            <View style={styles.infoHeader}>
              <MaterialCommunityIcons name="bluetooth" size={18} color={COLORS.green} />
              <Text style={[styles.infoTitle, { color: COLORS.green }]}>
                Bluetooth Ready
              </Text>
            </View>
            <Text style={styles.infoBody}>
              Select your RoboClean device below to connect.
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Device List */}
      <Animated.View entering={FadeInDown.delay(350)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isSimulated ? "Simulated Devices" : "Nearby Devices"}
          </Text>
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
                <MaterialCommunityIcons name="bluetooth-off" size={48} color={COLORS.textMuted} />
                <Text style={styles.emptyText}>No devices found</Text>
                <Text style={styles.emptySubText}>
                  Ensure your robot is powered on, in pairing mode, and within range
                </Text>
              </View>
            ) : null
          }
          scrollEnabled
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </Animated.View>

      {/* Connecting overlay */}
      {isConnecting && (
        <View style={styles.connectingOverlay}>
          <ActivityIndicator size="large" color={COLORS.cyan} />
          <Text style={styles.connectingText}>Connecting via RFCOMM...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    alignItems: "center",
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 80,
    height: 80,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
    fontSize: 12,
    fontFamily: "Exo2_400Regular",
    color: COLORS.cyan,
    letterSpacing: 2.5,
    marginTop: 4,
    textTransform: "uppercase",
  },
  bannerRow: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  infoCard: {
    backgroundColor: "#1A1400",
    borderWidth: 1,
    borderColor: COLORS.amberDim,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: "Exo2_700Bold",
    color: COLORS.amber,
    letterSpacing: 0.3,
  },
  infoBody: {
    fontSize: 12,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  infoSteps: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  infoStep: {
    fontSize: 11,
    fontFamily: "Exo2_400Regular",
    color: COLORS.cyan,
    letterSpacing: 0.2,
  },
  infoSub: {
    fontSize: 11,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    fontStyle: "italic",
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.cyanGlow,
    borderWidth: 1,
    borderColor: COLORS.borderAccent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  settingsBtnText: {
    fontSize: 13,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
  },
  section: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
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
    fontSize: 12,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
  },
  listContent: { gap: 8, paddingBottom: 20 },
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
  deviceCardDisabled: { opacity: 0.5 },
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
  deviceInfo: { flex: 1 },
  deviceName: {
    fontSize: 15,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textPrimary,
  },
  deviceAddress: {
    fontSize: 11,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  deviceStatus: { flexDirection: "row", alignItems: "center", gap: 8 },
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
  scanningState: { alignItems: "center", paddingVertical: 32, gap: 14 },
  scanningText: {
    fontSize: 13,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textSecondary,
  },
  emptyState: { alignItems: "center", paddingVertical: 50, gap: 10 },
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
    lineHeight: 20,
  },
  connectingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(11,15,26,0.88)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  connectingText: {
    fontSize: 17,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
    letterSpacing: 0.5,
  },
});
