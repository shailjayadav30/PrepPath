import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import { formatClock } from "@/lib/studySession";

// Flip-clock colours for the dark live timer card
export const flipColors = {
  card: "#1C2622",
  tile: "#2B3833",
  tileTop: "#33423C",
  seam: "#111915",
  digit: "#F3FAF7",
  label: "#8FA39A",
  colon: "#5F6F68",
  accent: "#5EE0AE",
  accentText: "#0F2A1F",
  muted: "#B8C7C0",
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

// One two-digit tile; flips down when its value changes
function FlipTile({ value, label, reduceMotion }: { value: string; label: string; reduceMotion: boolean }) {
  // State, not a ref, so render may read it (one Animated.Value for the tile's lifetime)
  const [flip] = useState(() => new Animated.Value(0));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduceMotion) return;
    flip.setValue(1);
    Animated.timing(flip, { toValue: 0, duration: 260, useNativeDriver: true }).start();
  }, [value, reduceMotion, flip]);

  const rotateX = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-90deg"] });

  return (
    <View style={styles.tileWrap}>
      <View style={styles.tile}>
        <View style={styles.tileTop} />
        <Animated.Text
          style={[styles.digit, { transform: [{ perspective: 400 }, { rotateX }] }]}
        >
          {value}
        </Animated.Text>
        <View style={styles.seam} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

// HH : MM : SS as flip tiles
export default function FlipClock({ seconds }: { seconds: number }) {
  const reduceMotion = useReduceMotion();
  const [h, m, s] = formatClock(seconds).split(":");

  return (
    <View style={styles.row} accessible accessibilityLabel={`Studied ${formatClock(seconds)}`}>
      <FlipTile value={h} label="HRS" reduceMotion={reduceMotion} />
      <Text style={styles.colon}>:</Text>
      <FlipTile value={m} label="MIN" reduceMotion={reduceMotion} />
      <Text style={styles.colon}>:</Text>
      <FlipTile value={s} label="SEC" reduceMotion={reduceMotion} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
  },
  // Tiles shrink on narrow phones instead of overflowing the card
  tileWrap: { flex: 1, maxWidth: 84, alignItems: "center", gap: 6 },
  tile: {
    width: "100%",
    height: 100,
    borderRadius: 12,
    backgroundColor: flipColors.tile,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderBottomWidth: 4,
    borderBottomColor: flipColors.seam,
  },
  tileTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: flipColors.tileTop,
  },
  digit: {
    fontSize: 52,
    fontWeight: "800",
    color: flipColors.digit,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  seam: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "50%",
    height: 2,
    marginTop: -1,
    backgroundColor: flipColors.seam,
  },
  label: { fontSize: 10, fontWeight: "700", letterSpacing: 1, color: flipColors.label },
  colon: {
    fontSize: 36,
    fontWeight: "800",
    color: flipColors.colon,
    lineHeight: 100,
  },
});
