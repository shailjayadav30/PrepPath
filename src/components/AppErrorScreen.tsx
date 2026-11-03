import { Ionicons } from "@expo/vector-icons";
import { reloadAppAsync } from "expo";
import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { logger } from "@/lib/logger";
import { colors, radius } from "@/lib/theme";

// Shown instead of a blank screen when a screen throws while rendering. Expo Router uses
// it as the `ErrorBoundary` export of a layout (root and tabs). Keeps to plain components
// so it still renders if something higher up (navigation, providers) is what broke.
export default function AppErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    logger.error("Render error caught by ErrorBoundary:", error);
    // An error during startup would otherwise stay hidden behind the splash screen
    SplashScreen.hideAsync().catch(() => {});
  }, [error]);

  const tryAgain = async () => {
    setRetrying(true);
    try {
      await retry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.icon}>
          <Ionicons name="alert-circle-outline" size={44} color={colors.danger} />
        </View>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.message}>
          This screen hit an unexpected problem. Your roadmaps and progress are saved on the
          server, so nothing is lost.
        </Text>

        {/* Details only while developing; users never see stack traces */}
        {__DEV__ ? (
          <View style={styles.devBox}>
            <Text style={styles.devLabel}>Error (development only)</Text>
            <Text style={styles.devText} selectable>
              {error.message || String(error)}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.primaryBtn, retrying && styles.disabled]}
          onPress={tryAgain}
          disabled={retrying}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Ionicons name="refresh" size={18} color={colors.white} />
          <Text style={styles.primaryText}>{retrying ? "Trying again…" : "Try again"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => reloadAppAsync().catch(() => {})}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Restart the app</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  icon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.dangerTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: { fontSize: 21, fontWeight: "800", color: colors.text, textAlign: "center" },
  message: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: "center",
  },
  devBox: {
    alignSelf: "stretch",
    marginTop: 18,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  devLabel: { fontSize: 11, fontWeight: "700", color: colors.textMuted, marginBottom: 4 },
  devText: { fontSize: 12, lineHeight: 17, color: colors.danger },
  primaryBtn: {
    marginTop: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 200,
    height: 50,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  primaryText: { fontSize: 16, fontWeight: "700", color: colors.white },
  disabled: { opacity: 0.6 },
  secondaryBtn: { marginTop: 10, height: 44, justifyContent: "center", paddingHorizontal: 16 },
  secondaryText: { fontSize: 15, fontWeight: "600", color: colors.primary },
});
