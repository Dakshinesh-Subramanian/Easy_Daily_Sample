import { Ionicons } from '@expo/vector-icons';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import appConfigService from '@/services/appConfigService';
import { getTermsConditionsUrl } from '@/utils/termsConditionsUrl';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { useColorScheme } from '../hooks/useColorScheme';

const SCREEN_BG = '#F9F9F2';

/**
 * Profile → Settings (Drawer push). Terms opens external URL; Delete Account → DeleteAccount screen.
 */
const SettingsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const scheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const [ht, setHt] = React.useState(() => resolveHomeTheme(null, scheme));

  React.useEffect(() => {
    void (async () => {
      const t = await appConfigService.getSelectedTheme();
      setHt(resolveHomeTheme(t, scheme));
    })();
  }, [scheme]);

  const toolbar = ht.toolbarText || '#fff';

  const openTerms = async () => {
    const url = await getTermsConditionsUrl();
    const ok = await Linking.canOpenURL(url).catch(() => false);
    if (!ok) {
      return;
    }
    await Linking.openURL(url);
  };

  return (
    <View style={[styles.root, { backgroundColor: SCREEN_BG, paddingTop: insets.top }]}>
      <View style={[styles.appBar, { backgroundColor: ht.primary }]}>
        <Pressable
          onPress={() => navigation.navigate('Profile')}
          hitSlop={12}
          style={styles.appBarBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={24} color={toolbar} />
        </Pressable>
        <Text style={[styles.appBarTitle, { color: toolbar }]}>Settings</Text>
        <View style={styles.appBarRightSpacer} />
      </View>

      <View style={styles.listWrap}>
        <Pressable style={styles.row} onPress={() => void openTerms()} android_ripple={{ color: '#00000012' }}>
          <Ionicons name="document-text-outline" size={24} color={ht.primary} style={styles.rowIcon} />
          <Text style={styles.rowLabel}>Terms and Conditions</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </Pressable>
        <View style={styles.divider} />

        <Pressable
          style={styles.row}
          onPress={() => navigation.navigate('DeleteAccount')}
          android_ripple={{ color: '#00000012' }}
        >
          <Ionicons name="trash-outline" size={24} color="#E53935" style={styles.rowIcon} />
          <Text style={styles.rowLabelDanger}>Delete Account</Text>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    minHeight: 56,
  },
  appBarBtn: { padding: 8 },
  appBarTitle: { flex: 1, fontSize: 18, fontWeight: '600', textAlign: 'center', marginRight: 40 },
  appBarRightSpacer: { width: 40 },
  listWrap: {
    marginTop: 0,
    backgroundColor: SCREEN_BG,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 56,
  },
  rowIcon: { marginRight: 14 },
  rowLabel: { flex: 1, fontSize: 16, color: '#1A1D21' },
  rowLabelDanger: { flex: 1, fontSize: 16, color: '#E65100', fontWeight: '500' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E0E0E0',
    marginLeft: 54,
  },
});

export default SettingsScreen;
