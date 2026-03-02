import React, { useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ScreenOrientation from "expo-screen-orientation";
import { useRobot } from "@/context/RobotContext";
import { ROBOT_COMMANDS } from "@/lib/bluetooth-service";
import COLORS from "@/constants/colors";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

type Direction = "forward" | "backward" | "left" | "right" | null;

function ArrowButton({
  direction,
  icon,
  onPressIn,
  onPressOut,
  style,
  activeDir,
}: {
  direction: Direction;
  icon: string;
  onPressIn: (d: Direction) => void;
  onPressOut: () => void;
  style?: object;
  activeDir: Direction;
}) {
  const scale = useSharedValue(1);
  const isActive = activeDir === direction;

  useEffect(() => {
    scale.value = withSpring(isActive ? 0.9 : 1, { damping: 12, stiffness: 200 });
  }, [isActive]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        onPressIn={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPressIn(direction);
        }}
        onPressOut={onPressOut}
      >
        <LinearGradient
          colors={isActive ? [COLORS.cyan, "#0088BB"] : [COLORS.surfaceElevated, COLORS.surface]}
          style={styles.arrowButton}
        >
          <Ionicons
            name={icon as any}
            size={36}
            color={isActive ? COLORS.white : COLORS.cyan}
          />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export default function CarModeScreen() {
  const insets = useSafeAreaInsets();
  const { sendDirectionCommand, setMode } = useRobot();
  const [activeDir, setActiveDir] = useState<Direction>(null);

  useEffect(() => {
    if (Platform.OS !== "web") {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    }
    return () => {
      if (Platform.OS !== "web") {
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      }
    };
  }, []);

  const handlePressIn = useCallback(
    async (dir: Direction) => {
      setActiveDir(dir);
      if (!dir) return;
      const cmdMap: Record<string, string> = {
        forward: ROBOT_COMMANDS.FORWARD,
        backward: ROBOT_COMMANDS.BACKWARD,
        left: ROBOT_COMMANDS.LEFT,
        right: ROBOT_COMMANDS.RIGHT,
      };
      await sendDirectionCommand(cmdMap[dir]);
    },
    [sendDirectionCommand]
  );

  const handlePressOut = useCallback(async () => {
    setActiveDir(null);
    await sendDirectionCommand(ROBOT_COMMANDS.STOP);
  }, [sendDirectionCommand]);

  const handleExit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await setMode("obstacle");
    router.back();
  };

  const leftInset = Platform.OS === "web" ? 34 : insets.left;
  const rightInset = Platform.OS === "web" ? 34 : insets.right;
  const topInset = Platform.OS === "web" ? 20 : insets.top;
  const bottomInset = Platform.OS === "web" ? 20 : insets.bottom;

  return (
    <View
      style={[
        styles.container,
        {
          paddingLeft: leftInset,
          paddingRight: rightInset,
          paddingTop: topInset,
          paddingBottom: bottomInset,
        },
      ]}
    >
      <LinearGradient
        colors={["#040810", "#0A0F1A", "#040810"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Grid lines for futuristic feel */}
      <View style={styles.gridOverlay}>
        {[...Array(8)].map((_, i) => (
          <View
            key={i}
            style={[
              styles.gridLine,
              { left: `${(i + 1) * 12.5}%` as any },
            ]}
          />
        ))}
      </View>

      {/* Top bar */}
      <Animated.View entering={FadeIn.duration(400)} style={styles.topBar}>
        <View style={styles.carModeBadge}>
          <MaterialCommunityIcons name="car-sports" size={16} color={COLORS.blue} />
          <Text style={styles.carModeTitle}>CAR MODE</Text>
        </View>

        <View style={styles.topCenter}>
          <Text style={styles.instructionText}>Press and hold to move</Text>
        </View>

        <Pressable
          style={styles.exitButton}
          onPress={handleExit}
        >
          <LinearGradient
            colors={["#3A0010", "#1A0008"]}
            style={styles.exitGradient}
          >
            <Ionicons name="exit-outline" size={18} color={COLORS.red} />
            <Text style={styles.exitText}>EXIT</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* Main area */}
      <View style={styles.mainArea}>
        {/* Robot status left side */}
        <Animated.View entering={FadeIn.delay(200)} style={styles.statusPanel}>
          <View style={styles.statusItem}>
            <View style={[styles.statusDot, { backgroundColor: COLORS.green }]} />
            <Text style={styles.statusLabel}>CONNECTED</Text>
          </View>
          <View style={styles.statusItem}>
            <MaterialCommunityIcons
              name={
                activeDir === "forward"
                  ? "arrow-up-bold"
                  : activeDir === "backward"
                  ? "arrow-down-bold"
                  : activeDir === "left"
                  ? "arrow-left-bold"
                  : activeDir === "right"
                  ? "arrow-right-bold"
                  : "stop-circle-outline"
              }
              size={24}
              color={activeDir ? COLORS.cyan : COLORS.textMuted}
            />
            <Text style={[styles.statusLabel, { color: activeDir ? COLORS.cyan : COLORS.textMuted }]}>
              {activeDir ? activeDir.toUpperCase() : "STOPPED"}
            </Text>
          </View>

          {/* Mini robot indicator */}
          <View style={styles.robotIndicator}>
            <LinearGradient
              colors={[COLORS.blueDark, "#0A1530"]}
              style={styles.robotCircle}
            >
              <MaterialCommunityIcons
                name="robot-vacuum"
                size={28}
                color={COLORS.cyan}
              />
            </LinearGradient>
          </View>
        </Animated.View>

        {/* D-pad */}
        <Animated.View entering={FadeIn.delay(150).duration(500)} style={styles.dpad}>
          {/* Forward */}
          <ArrowButton
            direction="forward"
            icon="arrow-up"
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeDir={activeDir}
            style={styles.arrowTop}
          />
          {/* Middle row */}
          <View style={styles.dpadMiddleRow}>
            <ArrowButton
              direction="left"
              icon="arrow-back"
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeDir={activeDir}
            />
            {/* Stop center */}
            <Pressable
              style={styles.stopCenter}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                setActiveDir(null);
                await sendDirectionCommand(ROBOT_COMMANDS.STOP);
              }}
            >
              <LinearGradient
                colors={["#2A0010", "#1A0008"]}
                style={styles.stopCircle}
              >
                <Ionicons name="stop" size={22} color={COLORS.red} />
              </LinearGradient>
            </Pressable>
            <ArrowButton
              direction="right"
              icon="arrow-forward"
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeDir={activeDir}
            />
          </View>
          {/* Backward */}
          <ArrowButton
            direction="backward"
            icon="arrow-down"
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeDir={activeDir}
            style={styles.arrowBottom}
          />
        </Animated.View>

        {/* Right info panel */}
        <Animated.View entering={FadeIn.delay(200)} style={styles.rightPanel}>
          <Text style={styles.rightPanelLabel}>RFCOMM</Text>
          <Text style={styles.rightPanelLabel}>CTRL</Text>
          <View style={styles.signalBars}>
            {[1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={[
                  styles.signalBar,
                  { height: i * 6, backgroundColor: i <= 3 ? COLORS.green : COLORS.border },
                ]}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
  },
  gridLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 0.5,
    backgroundColor: "rgba(0,212,255,0.04)",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  carModeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.blue + "22",
    borderWidth: 1,
    borderColor: COLORS.blue + "66",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  carModeTitle: {
    fontSize: 13,
    fontFamily: "Exo2_700Bold",
    color: COLORS.blue,
    letterSpacing: 2,
  },
  topCenter: {
    flex: 1,
    alignItems: "center",
  },
  instructionText: {
    fontSize: 12,
    fontFamily: "Exo2_400Regular",
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  exitButton: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.redDim,
  },
  exitGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
  },
  exitText: {
    fontSize: 13,
    fontFamily: "Exo2_700Bold",
    color: COLORS.red,
    letterSpacing: 1.5,
  },
  mainArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  statusPanel: {
    alignItems: "center",
    gap: 16,
    width: 100,
  },
  statusItem: {
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 10,
    fontFamily: "Exo2_700Bold",
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
    textAlign: "center",
  },
  robotIndicator: {
    marginTop: 8,
  },
  robotCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: COLORS.cyanDim,
  },
  dpad: {
    alignItems: "center",
    justifyContent: "center",
  },
  arrowTop: {
    marginBottom: 8,
  },
  arrowBottom: {
    marginTop: 8,
  },
  dpadMiddleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  arrowButton: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: COLORS.borderAccent,
    shadowColor: COLORS.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  stopCenter: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: COLORS.redDim,
  },
  stopCircle: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  rightPanel: {
    alignItems: "center",
    width: 60,
    gap: 8,
  },
  rightPanelLabel: {
    fontSize: 10,
    fontFamily: "Exo2_700Bold",
    color: COLORS.textMuted,
    letterSpacing: 1,
  },
  signalBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    marginTop: 8,
  },
  signalBar: {
    width: 6,
    borderRadius: 2,
  },
});
