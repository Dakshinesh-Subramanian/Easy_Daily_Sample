import React, { useState, useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import HistoryDashboardScreen from './HistoryDashboardScreen';
import SubscriptionHistoryScreen from './SubscriptionHistoryScreen';
import ProductHistoryScreen from './ProductHistoryScreen';
import PickupHistoryScreen from './PickupHistoryScreen';
import BonusHistoryScreen from './BonusHistoryScreen';
import CancellationHistoryScreen from './CancellationHistoryScreen';
import RescheduleHistoryScreen from './RescheduleHistoryScreen';

export type HistoryRoute =
  | { screen: 'dashboard' }
  | { screen: 'subscription' }
  | { screen: 'product' }
  | { screen: 'pickup' }
  | { screen: 'bonus' }
  | { screen: 'cancellation' }
  | { screen: 'reschedule' };

interface HistoryNavigatorProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setDrawerHeaderRight: (node: React.ReactNode | null) => void;
  setShowBottomTabBar?: (show: boolean) => void;
}

export default function HistoryNavigator({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setDrawerHeaderRight,
  setShowBottomTabBar,
}: HistoryNavigatorProps) {
  const [history, setHistory] = useState<HistoryRoute[]>([{ screen: 'dashboard' }]);

  const currentRoute = history[history.length - 1] || { screen: 'dashboard' };

  useEffect(() => {
    if (setShowBottomTabBar) {
      setShowBottomTabBar(currentRoute.screen === 'dashboard');
    }
  }, [currentRoute.screen, setShowBottomTabBar]);

  const pushScreen = useCallback((route: HistoryRoute) => {
    setHistory((prev) => [...prev, route]);
  }, []);

  const popScreen = useCallback(() => {
    setHistory((prev) => {
      if (prev.length > 1) {
        return prev.slice(0, prev.length - 1);
      }
      return prev;
    });
  }, []);

  const isFocused = useIsFocused();

  // Synchronize drawer title and back arrow navigation handler
  useEffect(() => {
    if (!isFocused) return;

    const getScreenTitle = (screenName: HistoryRoute['screen']) => {
      switch (screenName) {
        case 'dashboard': return 'History';
        case 'subscription': return 'Subscription History';
        case 'product': return 'Product History';
        case 'pickup': return 'Pickup History';
        case 'bonus': return 'Bonus History';
        case 'cancellation': return 'Cancellation History';
        case 'reschedule': return 'Reschedule History';
        default: return 'History';
      }
    };

    const title = getScreenTitle(currentRoute.screen);
    setDrawerHeaderTitle(title);
    
    const showBack = currentRoute.screen !== 'dashboard';
    setShowDrawerBackButton(showBack);

    if (showBack) {
      setOnDrawerBackPress(() => popScreen);
    } else {
      setOnDrawerBackPress(null);
    }

    return () => {
      setDrawerHeaderTitle('');
      setShowDrawerBackButton(false);
      setOnDrawerBackPress(null);
      setDrawerHeaderRight(null);
    };
  }, [isFocused, currentRoute.screen, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress, setDrawerHeaderRight, popScreen]);

  // Intercept native hardware back button or back gesture on Android/iOS
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (history.length > 1) {
          popScreen();
          return true; // Consumes the back press event
        }
        return false; // Propagates event to standard hardware back handling
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

      return () => {
        subscription.remove();
      };
    }, [history, popScreen])
  );

  switch (currentRoute.screen) {
    case 'dashboard':
      return (
        <HistoryDashboardScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onNavigate={(screen) => pushScreen({ screen })}
        />
      );
    case 'subscription':
      return (
        <SubscriptionHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onBack={popScreen}
        />
      );
    case 'product':
      return (
        <ProductHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          setDrawerHeaderRight={setDrawerHeaderRight}
          onBack={popScreen}
        />
      );
    case 'pickup':
      return (
        <PickupHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          setDrawerHeaderRight={setDrawerHeaderRight}
          onBack={popScreen}
        />
      );
    case 'bonus':
      return (
        <BonusHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          setDrawerHeaderRight={setDrawerHeaderRight}
          onBack={popScreen}
        />
      );
    case 'cancellation':
      return (
        <CancellationHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          setDrawerHeaderRight={setDrawerHeaderRight}
          onBack={popScreen}
        />
      );
    case 'reschedule':
      return (
        <RescheduleHistoryScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          setDrawerHeaderRight={setDrawerHeaderRight}
          onBack={popScreen}
        />
      );
    default:
      return null;
  }
}
