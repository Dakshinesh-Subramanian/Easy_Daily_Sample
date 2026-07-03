import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';

interface ComplaintsListScreenProps {
  status: 'unresolved' | 'progress' | 'resolved';
  onBack: () => void;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
}

interface ComplaintTicket {
  id: string;
  category: string;
  subcategory: string;
  description: string;
  imageUri?: string;
  date: string;
  status: 'unresolved' | 'progress' | 'resolved';
}

export default function ComplaintsListScreen({
  status,
  onBack,
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
}: ComplaintsListScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();

  const getHeaderTitleText = () => {
    switch (status) {
      case 'unresolved':
        return 'Unresolved Complaints';
      case 'progress':
        return 'In-Progress Complaints';
      case 'resolved':
        return 'Resolved Complaints';
      default:
        return 'Complaints List';
    }
  };

  useEffect(() => {
    setDrawerHeaderTitle(getHeaderTitleText());
    setShowDrawerBackButton(true);
    setOnDrawerBackPress(() => onBack);
  }, [status, onBack, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  const ht = resolveHomeTheme(configTheme, scheme);

  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState<ComplaintTicket[]>([]);

  useEffect(() => {
    loadComplaints();
  }, [status]);

  const loadComplaints = async () => {
    try {
      const stored = await AsyncStorage.getItem('@easydaily_complaints');
      if (stored) {
        const list = JSON.parse(stored);
        if (Array.isArray(list)) {
          const filtered = list.filter((c) => c.status === status);
          setComplaints(filtered);
        }
      }
    } catch (e) {
      console.error('Error loading complaints:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Complaint',
      'Are you sure you want to delete this complaint?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const stored = await AsyncStorage.getItem('@easydaily_complaints');
              if (stored) {
                const list: ComplaintTicket[] = JSON.parse(stored);
                const updated = list.filter((c) => c.id !== id);
                await AsyncStorage.setItem('@easydaily_complaints', JSON.stringify(updated));
                // Reload list
                setComplaints((prev) => prev.filter((c) => c.id !== id));
              }
            } catch (e) {
              console.error('Error deleting complaint:', e);
              Alert.alert('Error', 'Failed to delete complaint.');
            }
          },
        },
      ]
    );
  };

  const getStatusBadge = (ticketStatus: string) => {
    switch (ticketStatus) {
      case 'unresolved':
        return (
          <View style={[styles.badge, styles.badgeUnresolved]}>
            <Text style={styles.badgeTextUnresolved}>Unresolved</Text>
          </View>
        );
      case 'progress':
        return (
          <View style={[styles.badge, styles.badgeProgress]}>
            <Text style={styles.badgeTextProgress}>In Progress</Text>
          </View>
        );
      case 'resolved':
        return (
          <View style={[styles.badge, styles.badgeResolved]}>
            <Text style={styles.badgeTextResolved}>Resolved</Text>
          </View>
        );
      default:
        return null;
    }
  };


  const renderItem = ({ item }: { item: ComplaintTicket }) => {
    return (
      <View style={styles.ticketCard}>
        {/* Left Side Thumbnail or Placeholder */}
        <View style={styles.thumbnailContainer}>
          {item.imageUri ? (
            <Image source={{ uri: item.imageUri }} style={styles.thumbnail} />
          ) : (
            <View style={styles.placeholderThumbnail}>
              <Ionicons name="image-outline" size={32} color="#BDBDBD" />
            </View>
          )}
        </View>

        {/* Center / Right Content */}
        <View style={styles.contentContainer}>
          {/* Title Row */}
          <View style={styles.titleRow}>
            <Text style={styles.subcategoryTitle} numberOfLines={1}>
              {item.subcategory}
            </Text>
          </View>

          {/* Date & Status Badge Row */}
          <View style={styles.metaRow}>
            <Text style={[styles.dateText, { color: ht.textSecondary }]}>
              Date: {item.date}
            </Text>
            {getStatusBadge(item.status)}
          </View>

          {/* Description */}
          <Text style={styles.descriptionText}>{item.description}</Text>
        </View>

        {/* Circular Delete Button positioned absolutely */}
        <TouchableOpacity
          onPress={() => handleDelete(item.id)}
          activeOpacity={0.7}
          style={styles.deleteButton}
        >
          <Ionicons name="trash" size={14} color="#D32F2F" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={ht.primary} />
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#BDBDBD" />
              <Text style={[styles.emptyText, { color: ht.textSecondary }]}>
                No complaints found under this section.
              </Text>
            </View>
          }
        />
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    minHeight: 104,
  },
  thumbnailContainer: {
    width: 80,
    height: 80,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
    alignSelf: 'center',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderThumbnail: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subcategoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    flex: 1,
    marginRight: 8,
  },
  deleteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1.41,
    zIndex: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeUnresolved: {
    backgroundColor: '#FFEBEE',
    borderColor: '#FFCDD2',
  },
  badgeTextUnresolved: {
    color: '#C62828',
    fontSize: 10,
    fontWeight: '600',
  },
  badgeProgress: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FFE0B2',
  },
  badgeTextProgress: {
    color: '#EF6C00',
    fontSize: 10,
    fontWeight: '600',
  },
  badgeResolved: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  badgeTextResolved: {
    color: '#2E7D32',
    fontSize: 10,
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 14,
    color: '#757575',
    lineHeight: 18,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
});
