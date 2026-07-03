import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';

import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import { apiService } from '../services/apiService';
import { appConfigService } from '../services/appConfigService';

type SliderItem = {
  startupSliderId?: number;
  startupSliderName?: string;
  startupSliderDescription?: string;
  startupSliderImageUrl?: string;
  startupSliderWebUrl?: string;
};

export default function StartupScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];
  const width = Dimensions.get('window').width;

  const [sliders, setSliders] = useState<SliderItem[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [autoPlayIntervalMs, setAutoPlayIntervalMs] = useState(5000);
  const navigateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lastIndex = Math.max(0, sliders.length - 1);
  const canSkip = sliders.length === 0 || index >= lastIndex;

  const resolveIntervalMs = (appData: any): number => {
    // Some backends send an interval in seconds/ms; try common keys.
    const candidates = [
      appData?.startupSliderIntervalMs,
      appData?.startupSliderInterval,
      appData?.startupSliderTimeMs,
      appData?.startupSliderTime,
      appData?.startupSliderSeconds,
      appData?.startupSliderIntervalSeconds,
      appData?.startupSliderDurationSeconds,
    ];

    for (const v of candidates) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        // Heuristic: values <= 60 are probably seconds.
        return v <= 60 ? Math.round(v * 1000) : Math.round(v);
      }
    }
    return 5000;
  };

  useEffect(() => {
    const load = async () => {
      try {
        // Prefer cached config, but try fetching once if missing.
        const cached = await appConfigService.getAppConfig();
        if (cached?.startupSliders?.length) {
          setSliders(cached.startupSliders);
          setAutoPlayIntervalMs(resolveIntervalMs(cached));
          return;
        }

        const versionResponse = await apiService.getAppVersion();
        if (versionResponse.success && versionResponse.data?.response?.startupSliderList) {
          const appData = versionResponse.data.response;
          await appConfigService.storeAppConfig(appData);
          setSliders(appData.startupSliderList ?? []);
          setAutoPlayIntervalMs(resolveIntervalMs(appData));
        }
      } catch {
        // ignore and fall back to login
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!loading && sliders.length === 0) {
      router.replace('/login');
    }
  }, [loading, sliders.length]);

  useEffect(() => {
    // Auto-navigate to login after the last slide has been shown for one interval.
    if (navigateTimerRef.current) {
      clearTimeout(navigateTimerRef.current);
      navigateTimerRef.current = null;
    }

    if (!loading && sliders.length > 0 && index >= lastIndex) {
      navigateTimerRef.current = setTimeout(() => {
        router.replace('/login');
      }, autoPlayIntervalMs);
    }

    return () => {
      if (navigateTimerRef.current) {
        clearTimeout(navigateTimerRef.current);
        navigateTimerRef.current = null;
      }
    };
  }, [autoPlayIntervalMs, index, lastIndex, loading, router, sliders.length]);

  const data = useMemo(() => sliders, [sliders]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Carousel
        width={width}
        height={Math.min(width * 1.25, 520)}
        data={data}
        loop={false}
        autoPlay={data.length > 1}
        autoPlayInterval={autoPlayIntervalMs}
        onSnapToItem={setIndex}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <View style={[styles.imageCard, { backgroundColor: colors.cardBackground }]}>
              <Image
                source={{ uri: item.startupSliderImageUrl }}
                style={styles.image}
                // Show full image without zoom/crop.
                resizeMode="contain"
              />
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {data.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === index ? colors.primary : colors.border },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.buttonText}>{canSkip ? 'Continue' : 'Skip'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  slide: { flex: 1, width: '100%', paddingHorizontal: 18 },
  imageCard: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  footer: { width: '100%', paddingHorizontal: 24, paddingBottom: 24, paddingTop: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 99 },
  button: { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '900', fontSize: 16 },
});

