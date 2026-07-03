import { Ionicons } from '@expo/vector-icons';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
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

export type RecipeVideoItem = {
  productRecipeId: number;
  productRecipeName: string;
  productRecipeDescription?: string;
  productRecipeImg?: string;
  productRecipeImgUrl?: string;
  productRecipeWebUrl?: string;
  productRecipeThumbnail?: string;
  productRecipeViewCount?: number;
  productRecipeCreatedAt?: string;
};

type Props = {
  navigation: any;
  route: any;
  storedTheme?: AppTheme | null;
};

const VideoCard = memo(function VideoCard(props: {
  item: RecipeVideoItem;
  onPress: (item: RecipeVideoItem) => void;
}) {
  const { item, onPress } = props;
  return (
    <TouchableOpacity activeOpacity={0.92} style={styles.card} onPress={() => onPress(item)}>
      <View style={styles.cardImageWrap}>
        {item.productRecipeThumbnail ? (
          <Image source={{ uri: item.productRecipeThumbnail }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.cardImageFallback]} />
        )}
      </View>
      <View style={styles.cardInfo}>
        <Text numberOfLines={1} style={styles.cardTitle}>
          {item.productRecipeName || 'Recipe'}
        </Text>
        <View style={styles.cardViews}>
          <Ionicons name="eye-outline" size={20} color="#111" />
          <Text style={styles.cardViewText}>{String(item.productRecipeViewCount ?? 0)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function VideoBlogListScreen({ navigation, route, storedTheme }: Props) {
  const insets = useSafeAreaInsets();
  const { authToken, isGuest } = useAuth();
  const colorScheme = useColorScheme();
  const ht = useMemo(
    () => resolveHomeTheme(null, (colorScheme ?? 'light') as any, storedTheme ?? null),
    [colorScheme, storedTheme],
  );

  const categoryId: string = route?.params?.categoryId ?? '';
  const categoryName: string = route?.params?.categoryName ?? 'Video Blog';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [items, setItems] = useState<RecipeVideoItem[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (opts?: { refresh?: boolean }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (opts?.refresh) setRefreshing(true);
      else setLoading(true);

      setError('');
      try {
        const token = isGuest ? '' : authToken;
        const res = await apiService.getRecipesByCategory(token, { productRecipeCatId: String(categoryId) }, { signal: controller.signal });
        if (!res.success) {
          setError(res.error || 'Failed to load recipes');
          setItems([]);
          return;
        }
        const list = (res.data as any)?.response?.productRecipeList ?? (res.data as any)?.response ?? (res.data as any) ?? [];
        setItems(Array.isArray(list) ? list : []);
      } catch (e: any) {
        if (e?.name !== 'AbortError') {
          setError(e?.message || 'Failed to load recipes');
          setItems([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authToken, categoryId, isGuest],
  );

  useEffect(() => {
    void load();
    return () => abortRef.current?.abort();
  }, [load]);

  const onPressItem = useCallback(
    (item: RecipeVideoItem) => {
      navigation.navigate('Recipe Player', {
        recipe: item,
        title: item.productRecipeName || categoryName,
      });
    },
    [navigation, categoryName],
  );

  const header = (
    <View style={[styles.header, { paddingTop: insets.top, backgroundColor: ht.primary }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack?.()} style={styles.headerIconBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={ht.toolbarText} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: ht.toolbarText }]}>Video Blog</Text>
        <View style={styles.headerRightSpace} />
      </View>
    </View>
  );

  const content = (() => {
    if (loading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={ht.primary} />
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => load()} style={[styles.retryBtn, { backgroundColor: ht.primary }]}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (items.length === 0) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No videos found</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={items}
        keyExtractor={(it) => String(it.productRecipeId)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load({ refresh: true })} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => <VideoCard item={item} onPress={onPressItem} />}
      />
    );
  })();

  return (
    <View style={[styles.root, { backgroundColor: ht.pageBg }]}>
      {header}
      {content}
    </View>
  );
}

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
    fontSize: 24,
    fontWeight: '700',
    marginLeft: 6,
  },
  headerRightSpace: { width: 44 },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 16,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  cardImageWrap: {
    height: 220,
    backgroundColor: '#eee',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  cardImageFallback: {
    backgroundColor: '#DDE5D7',
  },
  cardInfo: {
    height: 54,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '500',
    color: '#111',
  },
  cardViews: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardViewText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  errorText: { color: '#B00020', textAlign: 'center', fontWeight: '600', marginBottom: 12 },
  emptyText: { color: '#6B6E6B', textAlign: 'center', fontWeight: '600' },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '800' },
});
