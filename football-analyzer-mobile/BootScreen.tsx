import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Brand from "./Brand";
import { colors } from "./ui";
export default function BootScreen({
  ready,
  onDone,
}: {
  ready: boolean;
  onDone: () => void;
}) {
  const spin = useRef(new Animated.Value(0)).current,
    opacity = useRef(new Animated.Value(1)).current;
  const [minimum, setMinimum] = useState(false),
    [reduced, setReduced] = useState<boolean | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (active) setReduced(v);
      })
      .catch(() => {
        if (active) setReduced(false);
      });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setMinimum(true), 1100);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (reduced !== false) return;
    const animation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [reduced, spin]);
  useEffect(() => {
    if (!ready || (!minimum && !reduced)) return;
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: reduced ? 0 : 220,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) done.current();
    });
    return () => animation.stop();
  }, [ready, minimum, reduced, opacity]);
  return (
    <Animated.View
      accessibilityViewIsModal
      accessibilityLabel="UZAT açılıyor"
      style={[
        { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
        {
          backgroundColor: colors.black,
          alignItems: "center",
          justifyContent: "center",
          opacity,
          zIndex: 100,
        },
      ]}
    >
      <View
        style={{
          width: 180,
          height: 180,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            position: "absolute",
            inset: 0,
            borderWidth: 1,
            borderColor: "#39ff1428",
            borderRadius: 90,
          }}
        />
        <Brand nativeFont={!ready} />
        <Animated.View
          style={{
            position: "absolute",
            inset: 0,
            transform: [
              {
                rotate: spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "360deg"],
                }),
              },
            ],
          }}
        >
          <View
            style={{
              position: "absolute",
              top: -12,
              left: 76,
              width: 28,
              height: 28,
            }}
          >
            <Svg width={28} height={28} viewBox="0 0 32 32">
              <Circle
                cx={16}
                cy={16}
                r={14}
                fill="#eaffdf"
                stroke={colors.green}
                strokeWidth={2}
              />
              <Path
                d="M16 9l7 5-3 8h-8l-3-8 7-5M16 9V2M23 14l7-3M20 22l5 6M12 22l-5 6M9 14l-7-3"
                fill="#050505"
                stroke="#050505"
                strokeWidth={1.5}
              />
            </Svg>
          </View>
        </Animated.View>
      </View>
      <Text
        style={{
          color: "#fff",
          fontSize: 17,
          fontWeight: "700",
          marginTop: 34,
        }}
      >
        Son düdük senden.
      </Text>
      <Text
        accessibilityLiveRegion="polite"
        style={{ color: colors.muted, fontSize: 13, marginTop: 12 }}
      >
        Saha hazırlanıyor…
      </Text>
    </Animated.View>
  );
}
