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

import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useAuth } from '../AuthContext';
import { apiService } from '../../services/apiService';
import { useStoredAppTheme } from '../HomePage';

interface SubcategoriesScreenProps {
  category: string;
  categoryId: string | number;
  onBack: () => void;
  onSelectSubcategory: (subcategory: string) => void;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
}

interface SubcategoryItem {
  name: string;
  iconType: 'ionicons' | 'material' | 'material-community';
  iconName: string;
}

const SUBCATEGORIES_DATA: Record<string, SubcategoryItem[]> = {
  Delivery: [
    { name: 'Delivery Executive', iconType: 'ionicons', iconName: 'person' },
    { name: 'Late Delivery', iconType: 'material-community', iconName: 'timer-outline' },
    { name: 'Partial or Non-Delivery', iconType: 'material-community', iconName: 'package-variant' },
    { name: 'Packet Leakage', iconType: 'ionicons', iconName: 'warning' },
    { name: 'Change Delivery Address', iconType: 'ionicons', iconName: 'location' },
    { name: 'Others', iconType: 'ionicons', iconName: 'ellipsis-horizontal' },
  ],
  Products: [
    { name: 'Product Spoilage', iconType: 'ionicons', iconName: 'warning' },
    { name: 'Product Damage', iconType: 'material-community', iconName: 'image-broken-variant' },
    { name: 'Others', iconType: 'ionicons', iconName: 'ellipsis-horizontal' },
  ],
  Invoice: [
    { name: 'Account Settlement', iconType: 'material-community', iconName: 'wallet-outline' },
    { name: 'Payment Receipt', iconType: 'material-community', iconName: 'file-document-outline' },
    { name: 'Referral/Bonus', iconType: 'material-community', iconName: 'gift-outline' },
    { name: 'Others', iconType: 'ionicons', iconName: 'ellipsis-horizontal' },
  ],
};

const mapBackendSubcategoryToIcon = (name: string): { iconType: 'ionicons' | 'material' | 'material-community', iconName: string } => {
  const lower = name.toLowerCase();
  
  if (lower.includes('delivery boy') || lower.includes('executive') || lower.includes('driver')) {
    return { iconType: 'ionicons', iconName: 'person' };
  }
  if (lower.includes('late') || lower.includes('time') || lower.includes('delay')) {
    return { iconType: 'material-community', iconName: 'timer-outline' };
  }
  if (lower.includes('not delivered') || lower.includes('missing') || lower.includes('non-delivery') || lower.includes('partial')) {
    return { iconType: 'material-community', iconName: 'package-variant' };
  }
  if (lower.includes('leak') || lower.includes('damage') || lower.includes('spoil') || lower.includes('warning') || lower.includes('broken')) {
    return { iconType: 'ionicons', iconName: 'warning' };
  }
  if (lower.includes('address') || lower.includes('location')) {
    return { iconType: 'ionicons', iconName: 'location' };
  }
  
  if (lower.includes('settle') || lower.includes('refund') || lower.includes('wallet') || lower.includes('money')) {
    return { iconType: 'material-community', iconName: 'wallet-outline' };
  }
  if (lower.includes('receipt') || lower.includes('bill') || lower.includes('invoice') || lower.includes('document')) {
    return { iconType: 'material-community', iconName: 'file-document-outline' };
  }
  if (lower.includes('refer') || lower.includes('bonus') || lower.includes('gift') || lower.includes('coupon')) {
    return { iconType: 'material-community', iconName: 'gift-outline' };
  }

  return { iconType: 'ionicons', iconName: 'ellipsis-horizontal' };
};

export default function SubcategoriesScreen({
  category,
  categoryId,
  onBack,
  onSelectSubcategory,
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
}: SubcategoriesScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();

  useEffect(() => {
    const safeCategory = String(category || 'Complaints').trim();
    const displayTitle = safeCategory.toLowerCase().includes('delivery') ? 'Complaints' : safeCategory;
    setDrawerHeaderTitle(displayTitle);
    setShowDrawerBackButton(true);
    setOnDrawerBackPress(() => onBack);
  }, [category, onBack, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  const ht = resolveHomeTheme(configTheme, scheme);
  const { authToken } = useAuth();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<SubcategoryItem[]>([]);

  useEffect(() => {
    loadSubcategories();
  }, [categoryId]);

  const loadSubcategories = async () => {
    setLoading(true);
    try {
      const res = await apiService.getComplaintsBasedOnCategory(authToken, categoryId);
      if (res.success && Array.isArray(res.data?.response)) {
        // Filter subcategories by the selected categoryId
        const filtered = res.data.response.filter((item: any) => 
          item.complaintSubCategoryCompCategoryId === Number(categoryId)
        );
        
        if (filtered.length > 0) {
          const mapped: SubcategoryItem[] = filtered.map((item: any) => {
            const name = item.complaintSubCategoryName || 'Unknown';
            const { iconType, iconName } = mapBackendSubcategoryToIcon(name);
            return { name, iconType, iconName };
          });
          setItems(mapped);
        } else {
          loadFallbackItems();
        }
      } else {
        loadFallbackItems();
      }
    } catch (e) {
      console.error('Error loading subcategories from API:', e);
      loadFallbackItems();
    } finally {
      setLoading(false);
    }
  };

  const loadFallbackItems = () => {
    const name = String(category || '').trim();
    let fallbackList: SubcategoryItem[] = [];
    const lowerName = name.toLowerCase();
    
    if (lowerName.includes('delivery')) {
      fallbackList = SUBCATEGORIES_DATA['Delivery'];
    } else if (lowerName.includes('payment') || lowerName.includes('bill') || lowerName.includes('invoice')) {
      fallbackList = SUBCATEGORIES_DATA['Invoice'];
    } else if (lowerName.includes('product')) {
      fallbackList = SUBCATEGORIES_DATA['Products'];
    } else {
      fallbackList = SUBCATEGORIES_DATA['Delivery'] || [];
    }
    setItems(fallbackList);
  };

  const renderIcon = (item: SubcategoryItem, color: string) => {
    const size = 30;
    switch (item.iconType) {
      case 'ionicons':
        return <Ionicons name={item.iconName as any} size={size} color={color} />;
      case 'material':
        return <MaterialIcons name={item.iconName as any} size={size} color={color} />;
      case 'material-community':
        return <MaterialCommunityIcons name={item.iconName as any} size={size} color={color} />;
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="small" color={ht.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {items.map((item, index) => {
            // Premium forest greens based on theme colors
            const isOdd = index % 2 === 0;
            const bg = isOdd ? '#1B5E20' : '#2E7D32';

            return (
              <TouchableOpacity
                key={item.name}
                style={[styles.rowCard, { backgroundColor: bg }]}
                activeOpacity={0.9}
                onPress={() => onSelectSubcategory(item.name)}
              >
                <View style={styles.iconContainer}>
                  {renderIcon(item, bg)}
                </View>
                <Text style={styles.rowText}>{item.name}</Text>
                <Ionicons name="chevron-forward" size={24} color="#FFFFFF" style={styles.chevron} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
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
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    paddingHorizontal: 8,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  headerRightPlaceholder: {
    width: 40,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    height: 76,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rowText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  chevron: {
    marginLeft: 8,
  },
});
