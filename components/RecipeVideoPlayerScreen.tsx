import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from './AuthContext';
import apiService from '../services/apiService';
import { useColorScheme } from '../hooks/useColorScheme';
import { resolveHomeTheme } from '../utils/homeTheme';
import type { AppTheme } from '../models/homePageAPIModel/HomePageAPIModel';
import type { RecipeVideoItem } from './VideoBlogListScreen';

// NOTE: These deps must be installed in the app:
// - react-native-video
// - react-native-youtube-iframe
import Video from 'react-native-video';
import YoutubePlayer from 'react-native-youtube-iframe';
let ScreenOrientation: any = null;
try {
  // Optional dependency: improves fullscreen by locking orientation.
  // If not installed, fullscreen still works (no lock).
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  ScreenOrientation = require('expo-screen-orientation');
} catch {
  ScreenOrientation = null;
}

type Props = {
  navigation: any;
  route: any;
  storedTheme?: AppTheme | null;
};

function isYouTubeUrl(url: string): boolean {
  const u = url.toLowerCase();
  return u.includes('youtu.be') || u.includes('youtube.com');
}

function extractYouTubeId(url: string): string | null {
  try {
    // youtu.be/<id>
    const short = /youtu\.be\/([a-zA-Z0-9_-]{6,})/.exec(url);
    if (short?.[1]) return short[1];
    // youtube.com/watch?v=<id>
    const watch = /[?&]v=([a-zA-Z0-9_-]{6,})/.exec(url);
    if (watch?.[1]) return watch[1];
    // youtube.com/embed/<id>
    const embed = /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/.exec(url);
    if (embed?.[1]) return embed[1];
    return null;
  } catch {
    return null;
  }
}

function pickVideoUrl(recipe: RecipeVideoItem | null | undefined): string {
  const raw =
    recipe?.productRecipeImgUrl ||
    recipe?.productRecipeImg ||
    recipe?.productRecipeWebUrl ||
    '';
  return String(raw || '').trim();
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export default function RecipeVideoPlayerScreen({ navigation, route, storedTheme }: Props) {
  const insets = useSafeAreaInsets();
  const { authToken, isGuest } = useAuth();
  const colorScheme = useColorScheme();
  const ht = useMemo(
    () => resolveHomeTheme(null, (colorScheme ?? 'light') as any, storedTheme ?? null),
    [colorScheme, storedTheme],
  );

  const recipe: RecipeVideoItem | null = route?.params?.recipe ?? null;
  const title: string = route?.params?.title ?? recipe?.productRecipeName ?? 'Video';
  const url = pickVideoUrl(recipe);

  const isYT = url ? isYouTubeUrl(url) : false;
  const youTubeId = useMemo(() => (isYT ? extractYouTubeId(url) : null), [isYT, url]);

  const videoRef = useRef<any>(null);
  const ytRef = useRef<any>(null);

  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState('');
  const [progressWidth, setProgressWidth] = useState(0);

  // Increment view count (best effort; do not block playback).
  useEffect(() => {
    if (!recipe?.productRecipeId) return;
    const token = isGuest ? '' : authToken;
    void apiService.updateRecipeViewCount(token, { productRecipeId: String(recipe.productRecipeId) });
  }, [authToken, isGuest, recipe?.productRecipeId]);

  useEffect(() => {
    let t: any;
    if (showControls) {
      t = setTimeout(() => setShowControls(false), 2500);
    }
    return () => clearTimeout(t);
  }, [showControls, paused]);

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (!ScreenOrientation?.lockAsync) return;
      if (next) await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      else await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch {
      // Ignore orientation errors
    }
  }, [isFullscreen]);

  const seekBy = useCallback(
    (delta: number) => {
      if (isYT) {
        // YouTube seek uses seconds, best-effort with our local current state.
        const next = Math.max(0, Math.min(duration || 999999, current + delta));
        ytRef.current?.seekTo?.(next, true);
        setCurrent(next);
        return;
      }
      const next = Math.max(0, Math.min(duration, current + delta));
      videoRef.current?.seek?.(next);
      setCurrent(next);
    },
    [current, duration, isYT],
  );

  const onTapVideo = useCallback(() => {
    setShowControls((v) => !v);
  }, []);

  const onSeekFromBar = useCallback(
    (x: number, w: number) => {
      if (!w || duration <= 0) return;
      const ratio = Math.max(0, Math.min(1, x / w));
      const next = ratio * duration;
      if (isYT) {
        ytRef.current?.seekTo?.(next, true);
      } else {
        videoRef.current?.seek?.(next);
      }
      setCurrent(next);
      setShowControls(true);
    },
    [duration, isYT],
  );

  const header = (
    <View style={[styles.header, { paddingTop: insets.top, backgroundColor: ht.primary }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack?.()} style={styles.headerIconBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={ht.toolbarText} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: ht.toolbarText }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.headerRightSpace} />
      </View>
    </View>
  );

  const progress = duration > 0 ? current / duration : 0;

  return (
    <View style={[styles.root, { backgroundColor: '#0B0B0B' }]}>
      {header}

      <TouchableOpacity activeOpacity={1} onPress={onTapVideo} style={styles.playerWrap}>
        <View style={[styles.videoStage, isFullscreen && styles.videoStageFullscreen]}>
          {error ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : isYT ? (
            youTubeId ? (
              <YoutubePlayer
                ref={ytRef}
                height={stylesMeta.stageHeight}
                play={!paused}
                videoId={youTubeId}
                onReady={() => setLoading(false)}
                onChangeState={(state: string) => {
                  if (state === 'ended') setPaused(true);
                }}
                onError={() => setError('Failed to play this video')}
                webViewStyle={styles.ytWebView}
                initialPlayerParams={{ controls: false, modestbranding: true }}
              />
            ) : (
              <View style={styles.center}>
                <Text style={styles.errorText}>Invalid YouTube URL</Text>
              </View>
            )
          ) : (
            <Video
              ref={(r: any) => (videoRef.current = r)}
              source={{ uri: url }}
              style={styles.video}
              resizeMode="contain"
              paused={paused}
              controls={false}
              onLoadStart={() => {
                setLoading(true);
                setBuffering(true);
              }}
              onLoad={(meta: any) => {
                setDuration(meta?.duration ?? 0);
                setLoading(false);
                setBuffering(false);
              }}
              onProgress={(p: any) => {
                setCurrent(p?.currentTime ?? 0);
              }}
              onBuffer={({ isBuffering }: any) => setBuffering(Boolean(isBuffering))}
              onError={() => setError('Failed to play this video')}
              playInBackground={false}
              playWhenInactive={false}
              ignoreSilentSwitch="ignore"
            />
          )}

          {(loading || buffering) && !error ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator color="#fff" />
            </View>
          ) : null}

          {showControls && !error ? (
            <View style={styles.controlsOverlay} pointerEvents="box-none">
              <View style={styles.controlsCenter}>
                <TouchableOpacity style={styles.circleBtn} onPress={() => seekBy(-10)} hitSlop={10}>
                  <Ionicons name="play-back" size={20} color="#fff" />
                  <Text style={styles.circleBtnText}>10</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.playBtn, styles.circleBtn]}
                  onPress={() => {
                    setPaused((p) => !p);
                    setShowControls(true);
                  }}
                  hitSlop={10}
                >
                  <Ionicons name={paused ? 'play' : 'pause'} size={28} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.circleBtn} onPress={() => seekBy(10)} hitSlop={10}>
                  <Ionicons name="play-forward" size={20} color="#fff" />
                  <Text style={styles.circleBtnText}>10</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.bottomBar} pointerEvents="box-none">
                <Text style={styles.timeText}>
                  {formatTime(current)} / {formatTime(duration)}
                </Text>
                <View
                  style={styles.progressTrack}
                  onStartShouldSetResponder={() => true}
                  onResponderGrant={(evt) => {
                    const { locationX } = evt.nativeEvent;
                    onSeekFromBar(locationX, progressWidth);
                  }}
                  onLayout={(e) => setProgressWidth(e.nativeEvent.layout.width)}
                >
                  <View style={[styles.progressFill, { width: `${Math.floor(progress * 100)}%` }]} />
                  <View style={[styles.progressDot, { left: `${Math.floor(progress * 100)}%` }]} />
                </View>
                <TouchableOpacity style={styles.fullBtn} onPress={toggleFullscreen} hitSlop={10}>
                  <Ionicons name={isFullscreen ? 'contract' : 'expand'} size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    </View>
  );
}

const stylesMeta = {
  stageHeight: Platform.select({ ios: 360, android: 360, default: 360 }) as number,
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 6,
  },
  headerRightSpace: { width: 44 },

  playerWrap: { flex: 1 },
  videoStage: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  videoStageFullscreen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  video: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  ytWebView: {
    backgroundColor: '#000',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
  },
  controlsCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  circleBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  circleBtnText: {
    position: 'absolute',
    bottom: 8,
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
  },
  bottomBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
    width: 90,
  },
  progressTrack: {
    flex: 1,
    height: 18,
    justifyContent: 'center',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D66BFF',
  },
  progressDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D66BFF',
    marginLeft: -6,
  },
  fullBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  errorText: { color: '#fff', textAlign: 'center', fontWeight: '700' },
});
