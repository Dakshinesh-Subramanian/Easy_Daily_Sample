import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';

interface HistoryDashboardScreenProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  onNavigate: (screen: 'subscription' | 'product' | 'pickup' | 'bonus' | 'cancellation' | 'reschedule') => void;
}

export default function HistoryDashboardScreen({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  onNavigate,
}: HistoryDashboardScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();
  const ht = resolveHomeTheme(configTheme, scheme);

  useEffect(() => {
    setDrawerHeaderTitle('History');
    setShowDrawerBackButton(false);
    setOnDrawerBackPress(null);
  }, [setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  const cards = [
    {
      id: 'subscription',
      title: 'Subscription History',
      icon: (color: string) => <MaterialCommunityIcons name="bell-circle-outline" size={48} color={color} />,
      color: '#4CAF50', // Light Green
      action: () => onNavigate('subscription'),
    },
    {
      id: 'product',
      title: 'Product History',
      icon: (color: string) => <MaterialCommunityIcons name="package-variant-closed" size={48} color={color} />,
      color: '#2E7D32', // Dark Green
      action: () => onNavigate('product'),
    },
    {
      id: 'pickup',
      title: 'Pickup History',
      icon: (color: string) => <MaterialCommunityIcons name="truck-delivery-outline" size={48} color={color} />,
      color: '#2E7D32', // Dark Green
      action: () => onNavigate('pickup'),
    },
    {
      id: 'cancellation',
      title: 'Cancellation History',
      icon: (color: string) => <MaterialCommunityIcons name="calendar-remove-outline" size={48} color={color} />,
      color: '#4CAF50', // Light Green
      action: () => onNavigate('cancellation'),
    },
    {
      id: 'reschedule',
      title: 'Reschedule History',
      icon: (color: string) => <MaterialCommunityIcons name="history" size={48} color={color} />,
      color: '#4CAF50', // Light Green
      action: () => onNavigate('reschedule'),
    },
    {
      id: 'bonus',
      title: 'Bonus History',
      icon: (color: string) => <MaterialCommunityIcons name="gift-outline" size={48} color={color} />,
      color: '#2E7D32', // Dark Green
      action: () => onNavigate('bonus'),
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: ht.pageBg }]}>
      <View style={styles.grid}>
        {cards.map((card) => (
          <TouchableOpacity
            key={card.id}
            onPress={card.action}
            style={[styles.card, { backgroundColor: card.color }]}
            activeOpacity={0.85}
          >
            <View style={styles.iconContainer}>
              {card.icon('#FFFFFF')}
            </View>
            <Text style={styles.cardTitle}>{card.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const { width } = Dimensions.get('window');
const cardWidth = (width - 48) / 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: 16,
    gap: 16,
  },
  card: {
    width: cardWidth,
    height: cardWidth * 1.1,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    marginBottom: 16,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 20,
  },
});
