import React, { useState, useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect, useNavigation, useIsFocused } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import ComplaintsHomeScreen from './ComplaintsHomeScreen';
import SubcategoriesScreen from './SubcategoriesScreen';
import SubmitComplaintScreen from './SubmitComplaintScreen';
import ComplaintsListScreen from './ComplaintsListScreen';

export type ComplaintsRoute =
  | { screen: 'home' }
  | { screen: 'subcategories'; category: string; categoryId: string | number }
  | { screen: 'submit'; category: string; subcategory: string }
  | { screen: 'list'; status: 'unresolved' | 'progress' | 'resolved' };

interface ComplaintsNavigatorProps {
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
  setShowBottomTabBar?: (show: boolean) => void;
}

export default function ComplaintsNavigator({
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
  setShowBottomTabBar,
}: ComplaintsNavigatorProps) {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const [history, setHistory] = useState<ComplaintsRoute[]>([{ screen: 'home' }]);

  const currentRoute = history[history.length - 1] || { screen: 'home' };

  useEffect(() => {
    if (setShowBottomTabBar) {
      setShowBottomTabBar(currentRoute.screen === 'home');
    }
  }, [currentRoute.screen, setShowBottomTabBar]);

  const pushScreen = useCallback((route: ComplaintsRoute) => {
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

  const resetToHome = useCallback(() => {
    setHistory([{ screen: 'home' }]);
  }, []);

  const resetToUnresolvedList = useCallback(() => {
    setHistory([
      { screen: 'home' },
      { screen: 'list', status: 'unresolved' }
    ]);
  }, []);

  const isFocused = useIsFocused();

  // Synchronize drawer title and back arrow navigation handler
  useEffect(() => {
    if (!isFocused) return;

    const getScreenTitle = (route: ComplaintsRoute) => {
      switch (route.screen) {
        case 'home': return 'Complaints';
        case 'subcategories': return String(route.category);
        case 'submit': return String(route.subcategory);
        case 'list': {
          if (route.status === 'unresolved') return 'Unresolved Complaints';
          if (route.status === 'progress') return 'In Progress Complaints';
          if (route.status === 'resolved') return 'Resolved Complaints';
          return 'Complaints List';
        }
        default: return 'Complaints';
      }
    };

    const title = getScreenTitle(currentRoute);
    setDrawerHeaderTitle(title);
    
    const showBack = currentRoute.screen !== 'home';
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
    };
  }, [isFocused, currentRoute, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress, popScreen]);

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
    }, [history])
  );

  switch (currentRoute.screen) {
    case 'home':
      return (
        <ComplaintsHomeScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onNavigateToCategory={(category, categoryId) => pushScreen({ screen: 'subcategories', category, categoryId })}
          onNavigateToStatus={(status) => pushScreen({ screen: 'list', status })}
        />
      );
    case 'subcategories':
      return (
        <SubcategoriesScreen
          category={currentRoute.category}
          categoryId={currentRoute.categoryId}
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onBack={popScreen}
          onSelectSubcategory={(subcategory) => {
            const lower = subcategory.toLowerCase();
            if (lower.includes('address') || lower.includes('profile')) {
              resetToHome();
              navigation.navigate('Profile');
            } else {
              pushScreen({ screen: 'submit', category: currentRoute.category, subcategory });
            }
          }}
        />
      );
    case 'submit':
      return (
        <SubmitComplaintScreen
          category={currentRoute.category}
          subcategory={currentRoute.subcategory}
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onBack={popScreen}
          onSubmitSuccess={resetToUnresolvedList}
        />
      );
    case 'list':
      return (
        <ComplaintsListScreen
          status={currentRoute.status}
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onBack={resetToHome} // Going back from the list should return cleanly to the home screen
        />
      );
    default:
      return (
        <ComplaintsHomeScreen
          setDrawerHeaderTitle={setDrawerHeaderTitle}
          setShowDrawerBackButton={setShowDrawerBackButton}
          setOnDrawerBackPress={setOnDrawerBackPress}
          onNavigateToCategory={() => {}}
          onNavigateToStatus={() => {}}
        />
      );
  }
}
