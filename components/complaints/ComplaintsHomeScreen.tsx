import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useColorScheme } from '../../hooks/useColorScheme';
import { useIsFocused } from '@react-navigation/native';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';
import { useStoredAppTheme } from '../HomePage';

interface ComplaintsHomeScreenProps {
  onNavigateToCategory: (category: string, categoryId: string | number) => void;
  onNavigateToStatus: (status: 'unresolved' | 'progress' | 'resolved') => void;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
}

const FALLBACK_CATEGORIES = [
  { complaintCategoryId: 1, complaintCategoryName: 'Products' },
  { complaintCategoryId: 2, complaintCategoryName: 'Payment' },
  { complaintCategoryId: 8, complaintCategoryName: 'Others' },
  { complaintCategoryId: 10, complaintCategoryName: 'Delivery Boy' },
  { complaintCategoryId: 11, complaintCategoryName: 'Billing complaint' },
];

export default function ComplaintsHomeScreen({
  onNavigateToCategory,
  onNavigateToStatus,
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
}: ComplaintsHomeScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  
  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();
  const isFocused = useIsFocused();

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [stats, setStats] = useState({
    unresolved: 0,
    progress: 0,
    resolved: 0,
  });

  useEffect(() => {
    if (isFocused) {
      setDrawerHeaderTitle('Complaints');
      setShowDrawerBackButton(false);
      setOnDrawerBackPress(null);
      loadComplaintStats();
      loadCategories();
    }
  }, [isFocused, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  const loadComplaintStats = async () => {
    try {
      // Calculate stats locally from AsyncStorage since complaints are managed locally
      await loadComplaintStatsLocal();
    } catch (e) {
      console.error('Error loading complaint stats:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadComplaintStatsLocal = async () => {
    try {
      const stored = await AsyncStorage.getItem('@easydaily_complaints');
      if (stored) {
        const list = JSON.parse(stored);
        if (Array.isArray(list)) {
          const unresolved = list.filter((c) => c.status === 'unresolved').length;
          const progress = list.filter((c) => c.status === 'progress').length;
          const resolved = list.filter((c) => c.status === 'resolved').length;
          setStats({ unresolved, progress, resolved });
        }
      }
    } catch (e) {
      console.error('Error loading local complaint stats:', e);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await apiService.getComplaintsCategories(authToken);
      if (res.success && res.data?.response?.USERCOMPLAINTSCATEGORYLIST) {
        setCategories(res.data.response.USERCOMPLAINTSCATEGORYLIST);
      } else {
        setCategories(FALLBACK_CATEGORIES);
      }
    } catch (e) {
      console.error('Error loading complaints categories:', e);
      setCategories(FALLBACK_CATEGORIES);
    }
  };

  const getCategoryTheme = (name: string | null | undefined, index: number) => {
    const isOdd = index % 2 === 0;
    const bg = isOdd ? '#0C5C11' : '#339c45ff';

    let iconName = 'help-circle-outline';
    let iconType = 'ionicons';

    const safeName = String(name || '').trim();
    const lower = safeName.toLowerCase();
    if (lower.includes('delivery') || lower.includes('boy')) {
      iconName = 'truck-delivery';
      iconType = 'material-community';
    } else if (lower.includes('product')) {
      iconName = 'package-variant-closed';
      iconType = 'material-community';
    } else if (lower.includes('payment') || lower.includes('bill') || lower.includes('invoice')) {
      iconName = 'receipt';
      iconType = 'material';
    } else {
      iconName = 'ellipsis-horizontal';
      iconType = 'ionicons';
    }

    return { bg, iconName, iconType };
  };

  const renderCategoryIcon = (name: string | null | undefined, index: number, color: string) => {
    const { iconName, iconType } = getCategoryTheme(name, index);
    const size = 32;
    if (iconType === 'material-community') {
      return <MaterialCommunityIcons name={iconName as any} size={size} color={color} />;
    } else if (iconType === 'material') {
      return <MaterialIcons name={iconName as any} size={size} color={color} />;
    } else {
      return <Ionicons name={iconName as any} size={size} color={color} />;
    }
  };

  const renderCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Stats Row */}
        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="small" color={ht.primary} />
          </View>
        ) : (
          <View style={styles.statsRow}>
            <TouchableOpacity
              style={styles.statCard}
              activeOpacity={0.8}
              onPress={() => onNavigateToStatus('unresolved')}
            >
              <Text style={styles.statNumber}>{stats.unresolved}</Text>
              <Text style={styles.statLabel}>ISSUES</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.statCard}
              activeOpacity={0.8}
              onPress={() => onNavigateToStatus('progress')}
            >
              <Text style={styles.statNumber}>{stats.progress}</Text>
              <Text style={styles.statLabel}>PROGRESS</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.statCard}
              activeOpacity={0.8}
              onPress={() => onNavigateToStatus('resolved')}
            >
              <Text style={styles.statNumber}>{stats.resolved}</Text>
              <Text style={styles.statLabel}>RESOLVED</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Categories List */}
        <View style={styles.categoriesContainer}>
          {renderCategories.map((category, index) => {
            const { bg } = getCategoryTheme(category.complaintCategoryName, index);

            return (
              <TouchableOpacity
                key={category.complaintCategoryId}
                style={[styles.categoryCard, { backgroundColor: bg }]}
                activeOpacity={0.9}
                onPress={() => onNavigateToCategory(category.complaintCategoryName, category.complaintCategoryId)}
              >
                <View style={styles.iconContainer}>
                  {renderCategoryIcon(category.complaintCategoryName, index, bg)}
                </View>
                <Text style={styles.categoryText}>{category.complaintCategoryName}</Text>
                <Ionicons name="chevron-forward" size={24} color="#FFFFFF" style={styles.chevron} />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    position: 'relative',
  },
  menuButton: {
    position: 'absolute',
    left: 16,
    bottom: 12,
    padding: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: 16,
  },
  loaderContainer: {
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 6,
    marginHorizontal: 4,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#3a9449ff',
  },
  statLabel: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '600',
    marginTop: 4,
  },
  categoriesContainer: {
    gap: 16,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 16,
    height: 96,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  categoryText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  chevron: {
    marginLeft: 8,
  },
});
