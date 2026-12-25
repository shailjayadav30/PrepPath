import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { shadow } from "@/lib/theme";
import { formatClock } from "@/lib/studySession";
import { useStudyClock, useStudySession } from "./StudySessionProvider";
import { flipColors } from "./FlipClock";

const MARGIN = 10;
const PAUSED_COLOR = "#FFD166";

// "24:18", or "1:05:09" once past an hour
function miniClock(seconds: number) {
  const [h, m, s] = formatClock(seconds).split(":");
  return h === "00" ? `${m}:${s}` : `${Number(h)}:${m}:${s}`;
}
// Movement before a touch counts as a drag (smaller ones stay taps)
const DRAG_THRESHOLD = 6;

// Floating mini timer shown on every screen while a session is open. Starts at the top,
// can be dragged anywhere and snaps to the nearer side. Tap to open the subject; the
// button pauses or resumes.
export default function StudyTimerPill({ bottomInset }: { bottomInset: number }) {
  const { session, busy, pause, resume } = useStudySession();
  const elapsed = useStudyClock();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();

  const startY = insets.top + 8;
  // State, not refs, so render may read them; created once for the pill's lifetime
  const [position] = useState(() => new Animated.ValueXY({ x: MARGIN, y: startY }));
  // Where the pill rests, its measured size, and the area it may move in. Refs, because
  // the gesture handlers below are created once.
  const resting = useRef({ x: MARGIN, y: startY });
  const size = useRef({ w: 280, h: 52 });
  const bounds = useRef({ screenW, top: startY, bottom: screenH - bottomInset - MARGIN });

  // Keep it on screen and snap to the nearer side
  const settle = (x: number, y: number) => {
    const { screenW, top, bottom } = bounds.current;
    const { w, h } = size.current;
    const maxX = Math.max(MARGIN, screenW - w - MARGIN);
    const target = {
      x: x + w / 2 < screenW / 2 ? MARGIN : maxX,
      y: Math.min(Math.max(y, top), Math.max(top, bottom - h)),
    };
    resting.current = target;
    Animated.spring(position, {
      toValue: target,
      useNativeDriver: false,
      friction: 7,
      tension: 60,
    }).start();
  };

  // Created once. The refs are only read inside the gesture callbacks, which run on touch,
  // never during render; the rule can't see that, so it's turned off for this line.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      // Capture so a drag starting on the text or the button still moves the pill
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > DRAG_THRESHOLD || Math.abs(g.dy) > DRAG_THRESHOLD,
      onPanResponderGrant: () => {
        position.setOffset(resting.current);
        position.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: position.x, dy: position.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, g) => {
        position.flattenOffset();
        settle(resting.current.x + g.dx, resting.current.y + g.dy);
      },
      onPanResponderTerminate: (_, g) => {
        position.flattenOffset();
        settle(resting.current.x + g.dx, resting.current.y + g.dy);
      },
    }),
  );

  // The area it may move in; on rotation or a size change, move it back inside
  useEffect(() => {
    bounds.current = {
      screenW,
      top: insets.top + 4,
      bottom: screenH - bottomInset - MARGIN,
    };
    settle(resting.current.x, resting.current.y);
    // settle only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenW, screenH, bottomInset, insets.top]);

  // The subject's own screen already shows the big timer
  if (!session || (session.roadmapId && pathname.endsWith(`/${session.roadmapId}`))) {
    return null;
  }

  const open = () => {
    if (session.roadmapId) {
      router.push({
        pathname: "/(tabs)/(createroadmap)/[id]",
        params: { id: session.roadmapId },
      });
    }
  };

  return (
    <Animated.View
      style={[styles.floating, { transform: position.getTranslateTransform() }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        size.current = { w: width, h: height };
      }}
      {...responder.panHandlers}
    >
      <Pressable
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Studying ${session.roadmapName}, ${formatClock(elapsed)}. Open timer`}
        accessibilityHint="Drag to move it"
      >
        <View style={[styles.dot, !session.running && styles.dotPaused]} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {session.roadmapName}
          </Text>
          <Text
            style={[styles.status, !session.running && styles.statusPaused]}
            numberOfLines={1}
          >
            {session.running ? "Studying" : "Paused · tap to resume"}
          </Text>
        </View>
        <View style={styles.digits}>
          {miniClock(elapsed).split("").map((ch, i) =>
            ch === ":" ? (
              <Text key={i} style={styles.sep}>
                :
              </Text>
            ) : (
              <View key={i} style={styles.tile}>
                <Text style={styles.tileText}>{ch}</Text>
              </View>
            ),
          )}
        </View>
        <TouchableOpacity
          style={[styles.btn, !session.running && styles.btnResume]}
          onPress={session.running ? pause : resume}
          disabled={busy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={session.running ? "Pause timer" : "Resume timer"}
        >
          <Ionicons
            name={session.running ? "pause" : "play"}
            size={16}
            color={session.running ? flipColors.digit : flipColors.accentText}
          />
        </TouchableOpacity>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Positioned by the transform from the top-left corner
  floating: { position: "absolute", top: 0, left: 0, zIndex: 100, elevation: 12 },
  // Dark flip bar, matching the flip clock card
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 52,
    maxWidth: 340,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 16,
    backgroundColor: flipColors.card,
    ...shadow.raised,
  },
  pressed: { opacity: 0.9 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: flipColors.accent },
  dotPaused: { backgroundColor: PAUSED_COLOR },
  info: { flexShrink: 1, maxWidth: 150 },
  name: { fontSize: 13, fontWeight: "700", color: flipColors.digit },
  status: { fontSize: 11, fontWeight: "600", color: flipColors.accent },
  statusPaused: { color: PAUSED_COLOR },
  digits: { flexDirection: "row", alignItems: "center", gap: 3 },
  tile: {
    minWidth: 20,
    height: 30,
    paddingHorizontal: 2,
    borderRadius: 6,
    backgroundColor: flipColors.tile,
    alignItems: "center",
    justifyContent: "center",
  },
  tileText: {
    fontSize: 16,
    fontWeight: "800",
    color: flipColors.digit,
    fontVariant: ["tabular-nums"],
  },
  sep: { fontSize: 15, fontWeight: "800", color: flipColors.colon },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: flipColors.tile,
    alignItems: "center",
    justifyContent: "center",
  },
  btnResume: { backgroundColor: flipColors.accent },
});
