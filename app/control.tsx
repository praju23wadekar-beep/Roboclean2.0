import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  Modal,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
} from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useBluetooth } from "@/context/BluetoothContext";
import { useRobot, RobotMode } from "@/context/RobotContext";
import { VOICE_COMMANDS } from "@/lib/voice-service";
import COLORS from "@/constants/colors";

const { width: SCREEN_W } = Dimensions.get("window");

function SlideToggle({
  label,
  icon,
  value,
  onToggle,
}: {
  label: string;
  icon: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, { damping: 15, stiffness: 150 });
  }, [value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [2, 28], Extrapolation.CLAMP),
      },
    ],
  }));

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolate(
      progress.value,
      [0, 1],
      [0, 1],
      Extrapolation.CLAMP
    ) > 0.5 ? "#003322" : "#1A0A0A",
    borderColor: progress.value > 0.5 ? COLORS.greenDim : COLORS.redDim,
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(!value);
  };

  return (
    <Pressable style={styles.toggleContainer} onPress={handlePress}>
      <MaterialCommunityIcons
        name={icon as any}
        size={18}
        color={value ? COLORS.green : COLORS.textMuted}
      />
      <Text style={[styles.toggleLabel, { color: value ? COLORS.textPrimary : COLORS.textSecondary }]}>
        {label}
      </Text>
      <Pressable onPress={handlePress} hitSlop={8}>
        <Animated.View style={[styles.track, trackStyle]}>
          <Animated.View
            style={[
              styles.thumb,
              thumbStyle,
              { backgroundColor: value ? COLORS.green : COLORS.red },
            ]}
          />
        </Animated.View>
      </Pressable>
      <Text style={[styles.toggleState, { color: value ? COLORS.green : COLORS.red }]}>
        {value ? "ON" : "OFF"}
      </Text>
    </Pressable>
  );
}

function VoiceButton({
  isListening,
  onPress,
}: {
  isListening: boolean;
  onPress: () => void;
}) {
  const pulse1 = useSharedValue(1);
  const pulse2 = useSharedValue(1);
  const pulse3 = useSharedValue(1);
  const btnScale = useSharedValue(1);

  useEffect(() => {
    if (isListening) {
      pulse1.value = withRepeat(
        withTiming(1.5, { duration: 1000, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      pulse2.value = withRepeat(
        withTiming(1.8, { duration: 1400, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      pulse3.value = withRepeat(
        withTiming(2.1, { duration: 1800, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
    } else {
      pulse1.value = withSpring(1);
      pulse2.value = withSpring(1);
      pulse3.value = withSpring(1);
    }
  }, [isListening]);

  const makeRingStyle = (sv: Animated.SharedValue<number>, baseOpacity: number) =>
    useAnimatedStyle(() => ({
      transform: [{ scale: sv.value }],
      opacity: isListening
        ? interpolate(sv.value, [1, 2.1], [baseOpacity, 0], Extrapolation.CLAMP)
        : 0,
    }));

  const ring1Style = makeRingStyle(pulse1, 0.5);
  const ring2Style = makeRingStyle(pulse2, 0.35);
  const ring3Style = makeRingStyle(pulse3, 0.2);

  const btnPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const handlePressIn = () => {
    btnScale.value = withSpring(0.94);
  };
  const handlePressOut = () => {
    btnScale.value = withSpring(1);
  };

  return (
    <View style={styles.voiceButtonWrapper}>
      <Animated.View style={[styles.voiceRing, ring3Style, { borderColor: COLORS.cyan }]} />
      <Animated.View style={[styles.voiceRing, ring2Style, { borderColor: COLORS.cyan }]} />
      <Animated.View style={[styles.voiceRing, ring1Style, { borderColor: COLORS.cyan }]} />

      <Animated.View style={btnPressStyle}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            onPress();
          }}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          <LinearGradient
            colors={
              isListening
                ? [COLORS.cyan, "#0088BB"]
                : [COLORS.surfaceElevated, COLORS.surface]
            }
            style={styles.voiceButton}
          >
            <View
              style={[
                styles.voiceInner,
                {
                  borderColor: isListening ? "rgba(255,255,255,0.3)" : COLORS.cyanDim,
                  backgroundColor: isListening
                    ? "rgba(255,255,255,0.1)"
                    : COLORS.cyanGlow,
                },
              ]}
            >
              <Ionicons
                name={isListening ? "mic" : "mic-outline"}
                size={44}
                color={isListening ? COLORS.white : COLORS.cyan}
              />
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      <Text style={[styles.voiceHint, { color: isListening ? COLORS.cyan : COLORS.textMuted }]}>
        {isListening ? "Listening..." : "Tap to speak"}
      </Text>
    </View>
  );
}

function ModeButton({
  label,
  icon,
  active,
  onPress,
  color,
}: {
  label: string;
  icon: string;
  active: boolean;
  onPress: () => void;
  color: string;
}) {
  const glow = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    glow.value = withSpring(active ? 1 : 0);
  }, [active]);

  const containerStyle = useAnimatedStyle(() => ({
    shadowOpacity: glow.value * 0.6,
    borderColor: active ? color + "BB" : COLORS.border,
  }));

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
    >
      <Animated.View
        style={[
          styles.modeButton,
          containerStyle,
          active && { backgroundColor: color + "22" },
          { shadowColor: color },
        ]}
      >
        <MaterialCommunityIcons
          name={icon as any}
          size={22}
          color={active ? color : COLORS.textMuted}
        />
        <Text
          style={[
            styles.modeLabel,
            { color: active ? color : COLORS.textMuted },
          ]}
        >
          {label}
        </Text>
        {active && <View style={[styles.activeDot, { backgroundColor: color }]} />}
      </Animated.View>
    </Pressable>
  );
}

function BatteryIndicator({ level }: { level: number }) {
  const color =
    level > 50 ? COLORS.green : level > 20 ? COLORS.amber : COLORS.red;
  const fillWidth = `${Math.max(0, Math.min(100, level))}%` as any;

  return (
    <Animated.View entering={FadeIn.delay(400)} style={styles.batteryContainer}>
      <View style={styles.batteryIcon}>
        <View style={styles.batteryBody}>
          <View style={[styles.batteryFill, { width: fillWidth, backgroundColor: color }]} />
        </View>
        <View style={[styles.batteryTip, { backgroundColor: color }]} />
      </View>
      <Text style={[styles.batteryText, { color }]}>
        {Math.round(level)}%
      </Text>
      {level < 20 && (
        <View style={styles.lowBatteryBadge}>
          <Text style={styles.lowBatteryText}>LOW</Text>
        </View>
      )}
    </Animated.View>
  );
}

function MenuDrawer({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [showCommands, setShowCommands] = useState(false);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.menuOverlay} onPress={onClose}>
        <Pressable style={styles.menuPanel} onPress={() => {}}>
          <LinearGradient
            colors={[COLORS.surfaceElevated, COLORS.surface]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.menuHeader}>
            <MaterialCommunityIcons name="robot-vacuum" size={20} color={COLORS.cyan} />
            <Text style={styles.menuTitle}>RoboClean 2.0</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Feather name="x" size={20} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.menuDivider} />

          <Pressable
            style={styles.menuItem}
            onPress={() => setShowCommands(!showCommands)}
          >
            <Ionicons name="mic-outline" size={18} color={COLORS.cyan} />
            <Text style={styles.menuItemText}>Voice Commands</Text>
            <Ionicons
              name={showCommands ? "chevron-up" : "chevron-down"}
              size={16}
              color={COLORS.textMuted}
            />
          </Pressable>

          {showCommands && (
            <ScrollView style={styles.commandsList} nestedScrollEnabled>
              {VOICE_COMMANDS.map((cmd) => (
                <View key={cmd} style={styles.commandItem}>
                  <View style={styles.commandDot} />
                  <Text style={styles.commandText}>"{cmd}"</Text>
                </View>
              ))}
            </ScrollView>
          )}

          <View style={styles.menuDivider} />

          <Pressable style={styles.menuItem} onPress={onClose}>
            <Ionicons name="settings-outline" size={18} color={COLORS.textSecondary} />
            <Text style={[styles.menuItemText, { color: COLORS.textSecondary }]}>
              Settings
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function ControlScreen() {
  const insets = useSafeAreaInsets();
  const { connectedDevice, disconnect } = useBluetooth();
  const {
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
  } = useRobot();

  const [menuVisible, setMenuVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleVoiceTap = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleCarMode = async () => {
    await setMode("car");
    router.push("/car-mode");
  };

  const handleObstacleMode = async () => {
    await setMode("obstacle");
  };

  const getModeColor = () => {
    if (mode === "dock") return COLORS.amber;
    if (mode === "car") return COLORS.blue;
    return COLORS.cyan;
  };

  const getModeLabel = () => {
    if (mode === "dock") return "DOCKING";
    if (mode === "car") return "CAR MODE";
    return "OBSTACLE AVOID";
  };

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <LinearGradient
        colors={["#060810", COLORS.background, "#060810"]}
        style={StyleSheet.absoluteFill}
        locations={[0, 0.5, 1]}
      />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(500)} style={styles.headerRow}>
        <View style={styles.connectionDot}>
          <View style={[styles.dot, { backgroundColor: connectedDevice ? COLORS.green : COLORS.red }]} />
          <Text style={styles.connectedName}>
            {connectedDevice ? connectedDevice.name : "Not Connected"}
          </Text>
        </View>

        {/* Control Panel card */}
        <View style={styles.controlPanelCard}>
          <LinearGradient
            colors={["#1A2A4A", COLORS.surfaceElevated]}
            style={styles.controlPanelGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <MaterialCommunityIcons name="robot-vacuum" size={16} color={COLORS.cyan} />
            <Text style={styles.controlPanelText}>Control Panel</Text>
          </LinearGradient>
        </View>

        <Pressable
          style={styles.menuBtn}
          onPress={() => {
            Haptics.selectionAsync();
            setMenuVisible(true);
          }}
        >
          <View style={styles.menuLines}>
            <View style={styles.menuLine} />
            <View style={[styles.menuLine, { width: 16 }]} />
            <View style={[styles.menuLine, { width: 12 }]} />
          </View>
        </Pressable>
      </Animated.View>

      {/* Mode badge */}
      <Animated.View entering={FadeInDown.delay(150)} style={styles.modeBadgeRow}>
        <View style={[styles.modeBadge, { borderColor: getModeColor() + "66", backgroundColor: getModeColor() + "11" }]}>
          <View style={[styles.modeDot, { backgroundColor: getModeColor() }]} />
          <Text style={[styles.modeBadgeText, { color: getModeColor() }]}>{getModeLabel()}</Text>
        </View>
      </Animated.View>

      {/* Voice button */}
      <Animated.View entering={FadeIn.delay(200).duration(600)} style={styles.voiceSection}>
        <VoiceButton isListening={isListening} onPress={handleVoiceTap} />
        {lastCommand !== "" && (
          <Text style={styles.lastCommand} numberOfLines={1}>
            "{lastCommand}"
          </Text>
        )}
      </Animated.View>

      {/* Toggles */}
      <Animated.View entering={FadeInDown.delay(300)} style={styles.togglesCard}>
        <LinearGradient
          colors={[COLORS.surfaceElevated, COLORS.surface]}
          style={styles.togglesGradient}
        >
          <SlideToggle
            label="Vacuum"
            icon="robot-vacuum"
            value={vacuumOn}
            onToggle={setVacuum}
          />
          <View style={styles.toggleDivider} />
          <SlideToggle
            label="Brushes"
            icon="brush"
            value={brushesOn}
            onToggle={setBrushes}
          />
          <View style={styles.toggleDivider} />
          <SlideToggle
            label="Pump"
            icon="water-pump"
            value={pumpOn}
            onToggle={setPump}
          />
        </LinearGradient>
      </Animated.View>

      {/* Battery */}
      <Animated.View entering={FadeInDown.delay(350)}>
        <BatteryIndicator level={batteryLevel} />
      </Animated.View>

      {/* Mode Buttons */}
      <Animated.View entering={FadeInDown.delay(400)} style={styles.modeRow}>
        <ModeButton
          label="Obstacle"
          icon="radar"
          active={mode === "obstacle"}
          color={COLORS.cyan}
          onPress={handleObstacleMode}
        />
        <ModeButton
          label="Car Mode"
          icon="car-sports"
          active={mode === "car"}
          color={COLORS.blue}
          onPress={handleCarMode}
        />
      </Animated.View>

      {mode === "dock" && (
        <Animated.View entering={FadeIn} style={styles.dockBanner}>
          <MaterialCommunityIcons name="battery-charging" size={18} color={COLORS.amber} />
          <Text style={styles.dockText}>Navigating to charging station...</Text>
        </Animated.View>
      )}

      <MenuDrawer visible={menuVisible} onClose={() => setMenuVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  connectionDot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connectedName: {
    fontSize: 11,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    maxWidth: 90,
  },
  controlPanelCard: {
    borderRadius: 30,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.borderAccent,
  },
  controlPanelGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 7,
  },
  controlPanelText: {
    fontSize: 14,
    fontFamily: "Exo2_700Bold",
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
  menuBtn: {
    flex: 1,
    alignItems: "flex-end",
    paddingRight: 4,
  },
  menuLines: {
    gap: 4,
    alignItems: "flex-end",
  },
  menuLine: {
    height: 2,
    width: 22,
    backgroundColor: COLORS.textSecondary,
    borderRadius: 1,
  },
  modeBadgeRow: {
    alignItems: "center",
    paddingVertical: 6,
  },
  modeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    gap: 7,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeBadgeText: {
    fontSize: 11,
    fontFamily: "Exo2_700Bold",
    letterSpacing: 1.5,
  },
  voiceSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  voiceButtonWrapper: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  voiceRing: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1.5,
  },
  voiceButton: {
    width: 130,
    height: 130,
    borderRadius: 65,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  voiceInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  voiceHint: {
    fontSize: 13,
    fontFamily: "Exo2_400Regular",
    letterSpacing: 0.5,
    marginTop: 8,
  },
  lastCommand: {
    fontSize: 12,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.cyan,
    marginTop: 4,
    maxWidth: 240,
    textAlign: "center",
    fontStyle: "italic",
  },
  togglesCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  togglesGradient: {
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  toggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  toggleLabel: {
    fontSize: 14,
    fontFamily: "Exo2_600SemiBold",
    flex: 1,
  },
  toggleState: {
    fontSize: 11,
    fontFamily: "Exo2_700Bold",
    letterSpacing: 1,
    width: 28,
    textAlign: "right",
  },
  track: {
    width: 52,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: "center",
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },
  toggleDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  batteryContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 14,
  },
  batteryIcon: {
    flexDirection: "row",
    alignItems: "center",
  },
  batteryBody: {
    width: 36,
    height: 16,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    padding: 2,
    overflow: "hidden",
  },
  batteryFill: {
    height: "100%",
    borderRadius: 1,
  },
  batteryTip: {
    width: 3,
    height: 8,
    borderRadius: 1,
    marginLeft: 1,
  },
  batteryText: {
    fontSize: 16,
    fontFamily: "Exo2_700Bold",
    letterSpacing: 0.5,
  },
  lowBatteryBadge: {
    backgroundColor: "#3A0010",
    borderWidth: 1,
    borderColor: COLORS.redDim,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  lowBatteryText: {
    fontSize: 10,
    fontFamily: "Exo2_700Bold",
    color: COLORS.red,
    letterSpacing: 1,
  },
  modeRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  modeButton: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: COLORS.surface,
    gap: 8,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 12,
    elevation: 6,
    position: "relative",
  },
  modeLabel: {
    fontSize: 12,
    fontFamily: "Exo2_600SemiBold",
    letterSpacing: 0.5,
  },
  activeDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dockBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#1A1200",
    borderWidth: 1,
    borderColor: COLORS.amberDim,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  dockText: {
    fontSize: 13,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.amber,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
  },
  menuPanel: {
    width: 280,
    maxHeight: "80%",
    marginTop: 60,
    marginRight: 12,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  menuHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  menuTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Exo2_700Bold",
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 0,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  menuItemText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Exo2_600SemiBold",
    color: COLORS.textPrimary,
  },
  commandsList: {
    maxHeight: 280,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  commandItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    gap: 10,
  },
  commandDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.cyan,
  },
  commandText: {
    fontSize: 13,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textSecondary,
  },
});
