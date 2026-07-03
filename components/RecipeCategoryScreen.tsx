import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColorScheme } from '../hooks/useColorScheme';
import type { AppTheme } from '../models/homePageAPIModel/HomePageAPIModel';
import apiService from '../services/apiService';
import { resolveHomeTheme } from '../utils/homeTheme';
import { useAuth } from './AuthContext';

export type RecipeCategory = {
  productRecipeCategoryId: number;
  productRecipeCategoryName: string;
  productRecipeCategoryDescription?: string;
  productRecipeCategoryImgUrl?: string;
  productRecipeCategoryThumbnail?: string;
};

type Props = {
  navigation: any;
  storedTheme?: AppTheme | null;
};

const CARD_GAP = 10;

const RecipeCategoryCard = memo(function RecipeCategoryCard(props: {
  item: RecipeCategory;
  cardWidth: number;
  onPress: (item: RecipeCategory) => void;
}) {
  const { item, cardWidth, onPress } = props;
  const imageUrl = item.productRecipeCategoryImgUrl || item.productRecipeCategoryThumbnail;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[styles.card, { width: cardWidth }]}
      onPress={() => onPress(item)}
    >
      <View style={styles.cardImageWrap}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.cardImageFallback]} />
        )}
      </View>
      <View style={styles.cardLabelWrap}>
        <Text style={styles.cardLabel} numberOfLines={1}>
          {item.productRecipeCategoryName || 'Recipe'}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

export default function RecipeCategoryScreen({ navigation, storedTheme }: Props) {
  const insets = useSafeAreaInsets();
  const { authToken, isGuest } = useAuth();
  const colorScheme = useColorScheme();
  const ht = useMemo(
    () => resolveHomeTheme(null, (colorScheme ?? 'light') as any, storedTheme ?? null),
    [colorScheme, storedTheme],
  );

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');
  const [items, setItems] = useState<RecipeCategory[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const { cardWidth } = useMemo(() => {
    const screenW = Dimensions.get('window').width;
    const pad = 12;
    const w = Math.floor((screenW - pad * 2) / 3);
    return { cardWidth: w };
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.trim().toLowerCase();
    return items.filter((it) => (it.productRecipeCategoryName ?? '').toLowerCase().includes(q));
  }, [items, query]);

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
        const res = await apiService.getRecipeCategories(token, { signal: controller.signal });
        if (!res.success) {
          setError(res.error || 'Failed to load recipe categories');
          setItems([]);
          return;
        }
        const list =
          (res.data as any)?.response?.productRecipeCategoryList ??
          (res.data as any)?.response ??
          (res.data as any) ??
          [];
        const normalized: RecipeCategory[] = Array.isArray(list) ? list : [];
        setItems(normalized);
      } catch (e: any) {
        if (e?.name !== 'AbortError') {
          setError(e?.message || 'Failed to load recipe categories');
          setItems([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authToken, isGuest],
  );

  useEffect(() => {
    void load();
    return () => abortRef.current?.abort();
  }, [load]);

  const onPressCategory = useCallback(
    (item: RecipeCategory) => {
      navigation.navigate('Video Blog', {
        categoryId: String(item.productRecipeCategoryId),
        categoryName: item.productRecipeCategoryName,
      });
    },
    [navigation],
  );

  const header = (
    <View style={[styles.header, { paddingTop: insets.top, backgroundColor: ht.primary }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack?.()} style={styles.headerIconBtn} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={ht.toolbarText} />
        </TouchableOpacity>
        {searchOpen ? (
          <View style={styles.headerSearchWrap}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor="rgba(255,255,255,0.72)"
              style={[styles.headerSearchInput, { color: ht.toolbarText }]}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={() => {}}
            />
          </View>
        ) : (
          <Text style={[styles.headerTitle, { color: ht.toolbarText }]}>Recipe</Text>
        )}
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => {
              setSearchOpen((v) => !v);
              setQuery('');
            }}
            style={styles.headerIconBtn}
            hitSlop={10}
          >
            <Ionicons name={searchOpen ? 'close' : 'search'} size={22} color={ht.toolbarText} />
          </TouchableOpacity>
        </View>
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
    if (filtered.length === 0) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>{query.trim() ? 'No categories found' : 'No recipe categories available'}</Text>
        </View>
      );
    }

    return (
      <FlatList
        data={filtered}
        keyExtractor={(it) => String(it.productRecipeCategoryId)}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrap}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load({ refresh: true })} />}
        removeClippedSubviews
        initialNumToRender={12}
        windowSize={8}
        maxToRenderPerBatch={12}
        renderItem={({ item }) => <RecipeCategoryCard item={item} cardWidth={cardWidth} onPress={onPressCategory} />}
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
    marginLeft: 4,
  },
  headerRight: {
    width: 44,
    alignItems: 'flex-end',
  },
  headerSearchWrap: {
    flex: 1,
    marginLeft: 6,
    marginRight: 8,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  headerSearchInput: {
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: 5,
    paddingTop: 10,
    paddingBottom: 40,
  },
  columnWrap: {
    justifyContent: 'space-between',
    marginBottom: CARD_GAP,
  },
  card: {
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#fff',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    marginHorizontal: 0,
  },
  cardImageWrap: {
    height: 115,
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
  cardLabelWrap: {
    height: 44,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  errorText: { color: '#B00020', textAlign: 'center', fontWeight: '600', marginBottom: 12 },
  emptyText: { color: '#6B6E6B', textAlign: 'center', fontWeight: '600' },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: '#fff', fontWeight: '800' },
});
