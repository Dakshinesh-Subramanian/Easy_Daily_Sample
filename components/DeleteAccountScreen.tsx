import { Ionicons } from '@expo/vector-icons';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import appConfigService from '@/services/appConfigService';
import { apiService } from '@/services/apiService';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { useAuth } from './AuthContext';
import { useColorScheme } from '../hooks/useColorScheme';

const BODY_BG = '#F9F9F2';

/**
 * Settings → Delete Account. Validation GET → optional proceed dialog → DELETE GET → clear session → startup.
 */
const DeleteAccountScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const router = useRouter();
  const { authToken, logout } = useAuth();
  const scheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const [ht, setHt] = useState(() => resolveHomeTheme(null, scheme));
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    void (async () => {
      const t = await appConfigService.getSelectedTheme();
      setHt(resolveHomeTheme(t, scheme));
    })();
  }, [scheme]);

  const toolbar = ht.toolbarText || '#fff';

  const runValidationThenMaybeDelete = async () => {
    if (!authToken) {
      Alert.alert('', 'You need to be signed in.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiService.deleteAccountValidation(authToken);
      setBusy(false);
      if (!res.success) {
        Alert.alert('', res.error || 'Could not validate account deletion.', [{ text: 'OK' }]);
        return;
      }
      const payload = res.data as any;
      const msg =
        typeof payload?.response === 'string'
          ? payload.response
          : payload?.response?.message != null
            ? String(payload.response.message)
            : String(payload?.message ?? 'Do you want to proceed with deleting your account?');

      Alert.alert('', msg, [
        { text: 'CANCEL', style: 'cancel' },
        {
          text: 'PROCEED',
          style: 'destructive',
          onPress: () => void executeDelete(),
        },
      ]);
    } catch {
      setBusy(false);
      Alert.alert('', 'Something went wrong. Try again.');
    }
  };

  const executeDelete = async () => {
    if (!authToken) return;
    setBusy(true);
    try {
      const res = await apiService.deleteAccount(authToken);
      setBusy(false);
      if (!res.success) {
        Alert.alert('', res.error || 'Could not delete account.', [{ text: 'OK' }]);
        return;
      }
      Alert.alert('Account deleted', 'Your account has been deleted.', [
        {
          text: 'OK',
          onPress: async () => {
            await logout();
            router.replace('/startup');
          },
        },
      ]);
    } catch {
      setBusy(false);
      Alert.alert('', 'Something went wrong. Try again.');
    }
  };

  const onDeletePress = () => {
    Alert.alert(
      'Delete account',
      'This action cannot be undone. All your data will be permanently removed.',
      [
        { text: 'CANCEL', style: 'cancel' },
        {
          text: 'DELETE',
          style: 'destructive',
          onPress: () => void runValidationThenMaybeDelete(),
        },
      ],
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={[styles.appBar, { backgroundColor: ht.primary }]}>
        <Pressable onPress={() => navigation.navigate('Settings')} hitSlop={12} style={styles.appBarBtn}>
          <Ionicons name="arrow-back" size={24} color={toolbar} />
        </Pressable>
        <Text style={[styles.appBarTitle, { color: toolbar }]}>Delete Account</Text>
        <View style={styles.appBarRightSpacer} />
      </View>

      <ScrollView contentContainerStyle={[styles.scrollBody, { paddingBottom: 24 + insets.bottom }]}>
        <Text style={styles.bodyText}>
          If you delete your account, your profile and related information will be removed. Subscription and order
          history may be retained as required by law or business records.
        </Text>
        <Text style={[styles.bodyText, { marginTop: 12 }]}>
          Tap Delete Account below to continue. You may be asked to confirm again after we check your account status.
        </Text>

        <Pressable
          style={[styles.deleteBtn, busy && styles.deleteBtnDisabled]}
          onPress={onDeletePress}
          disabled={busy}
        >
          <Text style={styles.deleteBtnText}>DELETE ACCOUNT</Text>
        </Pressable>

        <Pressable style={styles.backBtn} onPress={() => navigation.navigate('Settings')} disabled={busy}>
          <Text style={[styles.backBtnText, { color: ht.primary }]}>GO BACK</Text>
        </Pressable>
      </ScrollView>

      {busy ? (
        <View style={styles.busyOverlay}>
          <ActivityIndicator size="large" color={ht.primary} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BODY_BG },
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
  scrollBody: { padding: 20 },
  bodyText: { fontSize: 15, color: '#424242', lineHeight: 22 },
  deleteBtn: {
    marginTop: 28,
    backgroundColor: '#E53935',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteBtnDisabled: { opacity: 0.7 },
  deleteBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  backBtn: {
    marginTop: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  backBtnText: { fontSize: 16, fontWeight: '700' },
  busyOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default DeleteAccountScreen;
