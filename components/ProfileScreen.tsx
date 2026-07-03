import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import { getTermsConditionsUrl } from '../utils/termsConditionsUrl';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { btoa } from '../utils/base64';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppTheme } from '@/models/homePageAPIModel/HomePageAPIModel';
import { apiService } from '@/services/apiService';
import appConfigService from '@/services/appConfigService';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { useColorScheme } from '../hooks/useColorScheme';
import { useAuth } from './AuthContext';

function generateRandomKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 32; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function asArray(raw: any): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.response)) return raw.response;
  if (Array.isArray(raw.list)) return raw.list;
  if (raw.response && Array.isArray(raw.response.list)) return raw.response.list;
  return [];
}

function buildDeliveryRows(profile: Record<string, any> | null): any[] {
  if (!profile) return [];
  const list = profile.deliveryBoyList;
  if (Array.isArray(list) && list.length > 0) {
    const byId = new Map<string, any>();
    for (const d of list) {
      const id = d?.id ?? d?.deliveryBoyId;
      if (id == null) continue;
      const k = String(id);
      if (!byId.has(k)) byId.set(k, d);
    }
    return [...byId.values()];
  }
  const single = profile.deliveryBoy;
  if (single && typeof single === 'object' && single.id != null) return [single];
  return [];
}

function pickImageUrlFromUploadResponse(data: any): string | null {
  const r = data?.response;
  if (typeof r === 'string' && r.startsWith('http')) return r;
  if (r && typeof r === 'object' && typeof r.userProfileImage === 'string') return r.userProfileImage;
  return null;
}

const MOBILE_OTP_SECONDS = 60;

const PAGE_BG = '#F0F2F5';
const CARD_BG = '#FAFBF7';
const LABEL_GREY = '#8A8F98';
const ICON_GREY = '#9CA3AF';
const DIVIDER = '#E8EAED';

function displayOrDash(v: unknown): string {
  const s = String(v ?? '').trim();
  return s.length > 0 ? s : '—';
}

function deliveryBoyStatus(d: Record<string, any>): string {
  if (d.locked === true) return 'Locked';
  if (d.enable === false || d.activeStatus === false) return 'Inactive';
  if (d.enable === true || d.activeStatus === true || d.deliveryboyLoginStatus === true) return 'Active';
  return '—';
}

function PersonalInfoRow({
  label,
  value,
  onPress,
  accent,
}: {
  label: string;
  value: string;
  onPress: () => void;
  accent: string;
}) {
  return (
    <Pressable onPress={onPress} style={styles.personalRow}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.personalLabel}>{label}</Text>
        <Text style={styles.personalValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
      <Ionicons name="pencil" size={18} color={accent} style={{ marginLeft: 8 }} />
    </Pressable>
  );
}

function AddressFieldRow({
  icon,
  label,
  value,
  isLast,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.addrFieldRow, !isLast && styles.addrFieldRowBorder]}>
      <View style={styles.addrIconCol}>{icon}</View>
      <View style={styles.addrTextCol}>
        <Text style={styles.addrFieldLabel}>{label}</Text>
        <Text style={styles.addrFieldValue}>{value}</Text>
      </View>
    </View>
  );
}

const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation<any>();
  const scheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const { authToken, persistUser, updateSessionCredentials, logout } = useAuth();

  const openTerms = async () => {
    const url = await getTermsConditionsUrl();
    const ok = await Linking.canOpenURL(url).catch(() => false);
    if (!ok) {
      return;
    }
    await Linking.openURL(url);
  };

  const [configTheme, setConfigTheme] = useState<AppTheme | null>(null);
  const ht = resolveHomeTheme(configTheme, scheme);

  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [avatarBust, setAvatarBust] = useState(0);

  const appVersion = useMemo(
    () =>
      String(Constants.expoConfig?.version ?? (Constants as any).nativeAppVersion ?? Constants.nativeBuildVersion ?? '—'),
    [],
  );

  useEffect(() => {
    void (async () => {
      const t = await appConfigService.getSelectedTheme();
      setConfigTheme(t);
    })();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!authToken) {
      setError('Not signed in');
      setLoading(false);
      return;
    }
    setError('');
    const res = await apiService.getUserProfile(authToken);
    if (res.success && res.data?.response) {
      const p = res.data.response as Record<string, any>;
      setProfile(p);
      await persistUser(p);
    } else {
      setError(res.error || 'Could not load profile');
    }
    setLoading(false);
    setRefreshing(false);
  }, [authToken, persistUser]);

  useEffect(() => {
    setLoading(true);
    void loadProfile();
  }, [loadProfile]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadProfile();
  }, [loadProfile]);

  const showMsg = (msg: string) => Alert.alert('', msg);

  // --- Image ---
  const pickAndUpload = async (fromCamera: boolean) => {
    if (!authToken) return;
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', fromCamera ? 'Camera access is required.' : 'Photo library access is required.');
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.85, allowsEditing: true, aspect: [1, 1] })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.85, allowsEditing: true, aspect: [1, 1] });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const uri = asset.uri;
    const type = asset.mimeType || 'image/jpeg';
    const name = asset.fileName || 'profile.jpg';
    const up = await apiService.uploadProfileImage(authToken, { uri, name, type });
    if (!up.success || !up.data) {
      Alert.alert('Upload failed', up.error || 'Try again');
      return;
    }
    const url = pickImageUrlFromUploadResponse(up.data);
    const next = { ...(profile ?? {}), ...(url ? { userProfileImage: url } : {}) };
    setProfile(next);
    await persistUser(next);
    setAvatarBust((n) => n + 1);
    showMsg('Profile photo updated');
    void loadProfile();
  };

  const onAvatarPress = () => {
    Alert.alert('Profile photo', 'Choose a source', [
      { text: 'Camera', onPress: () => void pickAndUpload(true) },
      { text: 'Gallery', onPress: () => void pickAndUpload(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // --- Name modal ---
  const [nameOpen, setNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const openName = () => {
    setNameDraft(String(profile?.fullName ?? ''));
    setNameOpen(true);
  };
  const submitName = async () => {
    const v = nameDraft.trim();
    if (!v || !authToken) return;
    const res = await apiService.profileChangeName(authToken, v);
    if (!res.success) {
      Alert.alert('Error', res.error || 'Could not update name');
      return;
    }
    setNameOpen(false);
    showMsg('Name updated');
    void loadProfile();
  };

  // --- Email modal ---
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailNew, setEmailNew] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailOtpVisible, setEmailOtpVisible] = useState(false);
  const openEmail = () => {
    setEmailNew('');
    setEmailOtp('');
    setEmailOtpVisible(false);
    setEmailOpen(true);
  };
  const sendEmailOtp = async () => {
    if (!authToken) return;
    const id = emailNew.trim();
    if (!id) {
      Alert.alert('Error', 'Enter a new email');
      return;
    }
    const res = await apiService.userNewEmailOtp(authToken, id);
    if (!res.success) {
      Alert.alert('Error', res.error || 'Could not send OTP');
      return;
    }
    setEmailOtpVisible(true);
    const hint = (res.data as any)?.response;
    const devMsg =
      hint && typeof hint === 'object' && hint.message != null ? String(hint.message) : '';
    showMsg(devMsg ? `OTP step: ${devMsg}` : 'OTP sent');
  };
  const verifyEmail = async () => {
    if (!authToken) return;
    const id = emailNew.trim();
    const otp = emailOtp.trim();
    if (!otp) {
      Alert.alert('Error', 'Enter OTP');
      return;
    }
    const res = await apiService.userChangeEmail(authToken, id, otp);
    if (!res.success) {
      Alert.alert('Error', res.error || 'Verification failed');
      return;
    }
    setEmailOpen(false);
    showMsg('Email updated');
    void loadProfile();
  };

  // --- Mobile modal ---
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileNew, setMobileNew] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileCooldown, setMobileCooldown] = useState(0);
  const mobileHashRef = useRef(generateRandomKey());
  const mobileTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (mobileTimerRef.current) clearInterval(mobileTimerRef.current);
    };
  }, []);

  const startMobileCooldown = () => {
    if (mobileTimerRef.current) clearInterval(mobileTimerRef.current);
    setMobileCooldown(MOBILE_OTP_SECONDS);
    mobileTimerRef.current = setInterval(() => {
      setMobileCooldown((s) => {
        if (s <= 1) {
          if (mobileTimerRef.current) clearInterval(mobileTimerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const openMobile = () => {
    mobileHashRef.current = generateRandomKey();
    setMobileNew('');
    setMobileOtp('');
    setMobileOtpSent(false);
    setMobileCooldown(0);
    if (mobileTimerRef.current) clearInterval(mobileTimerRef.current);
    setMobileOpen(true);
  };

  const sendMobileOtp = async () => {
    if (!authToken || !profile) return;
    const oldNum = String(profile.mobileNumber ?? '').trim();
    const neu = mobileNew.replace(/\D/g, '');
    if (neu.length !== 10 || !/^[6-9]/.test(neu)) {
      Alert.alert('Error', 'Enter a valid 10-digit mobile number (starts with 6–9).');
      return;
    }
    const res = await apiService.userMobileNumberChangeOtp(authToken, {
      mobileNewNumber: neu,
      mobileOldNumber: oldNum,
      hash: mobileHashRef.current,
    });
    if (!res.success) {
      Alert.alert('Error', res.error || 'Could not send OTP');
      return;
    }
    setMobileOtpSent(true);
    startMobileCooldown();
    showMsg('OTP sent');
  };

  const verifyMobile = async () => {
    if (!authToken || !profile) return;
    const oldNum = String(profile.mobileNumber ?? '').trim();
    const neu = mobileNew.replace(/\D/g, '');
    const otp = mobileOtp.trim();
    if (otp.length < 4) {
      Alert.alert('Error', 'Enter OTP');
      return;
    }
    const res = await apiService.userChangeMobileNumber(authToken, {
      mobileNewNumber: neu,
      mobileOldNumber: oldNum,
      otp,
    });
    if (!res.success) {
      Alert.alert('Error', res.error || 'Verification failed');
      return;
    }
    setMobileOpen(false);
    if (mobileTimerRef.current) clearInterval(mobileTimerRef.current);
    await logout();
    showMsg('Mobile updated. Please sign in again.');
    router.replace('/login');
  };

  // --- PIN modal ---
  const [pinOpen, setPinOpen] = useState(false);
  const [pinOld, setPinOld] = useState('');
  const [pinNew, setPinNew] = useState('');
  const [pinMatch, setPinMatch] = useState('');
  const submitPin = async () => {
    if (!authToken || !profile) return;
    if (pinOld.length !== 4 || pinNew.length !== 4 || pinMatch.length !== 4) {
      Alert.alert('Error', 'PINs must be 4 digits');
      return;
    }
    if (pinNew !== pinMatch) {
      Alert.alert('Error', 'New PIN and confirm do not match');
      return;
    }
    if (pinNew === pinOld) {
      Alert.alert('Error', 'New PIN must differ from current PIN');
      return;
    }
    const res = await apiService.profileChangePin(authToken, {
      oldPin: pinOld,
      newPin: pinNew,
      matchPin: pinMatch,
    });
    if (!res.success || !res.data?.response) {
      Alert.alert('Error', res.error || 'Could not change PIN');
      return;
    }
    const newUser = res.data.response;
    const mobile = String(newUser.mobileNumber ?? profile.mobileNumber ?? '');
    const token = 'Basic ' + btoa(`${mobile}:${pinNew}`);
    await updateSessionCredentials(token, newUser);
    setPinOpen(false);
    setPinOld('');
    setPinNew('');
    setPinMatch('');
    showMsg('PIN updated');
    void loadProfile();
  };

  // --- Address modal ---
  const [addrOpen, setAddrOpen] = useState(false);
  const [addrLoading, setAddrLoading] = useState(false);
  const [locList, setLocList] = useState<any[]>([]);
  const [pinList, setPinList] = useState<any[]>([]);
  const [areaList, setAreaList] = useState<any[]>([]);
  const [aptList, setAptList] = useState<any[]>([]);
  const [addrLocationId, setAddrLocationId] = useState<string>('');
  const [addrPincodeId, setAddrPincodeId] = useState<string>('');
  const [addrPinCode, setAddrPinCode] = useState('');
  const [addrAreaId, setAddrAreaId] = useState('');
  const [addrAreaName, setAddrAreaName] = useState('');
  const [addrApartmentId, setAddrApartmentId] = useState<string>('');
  const [addrApartmentName, setAddrApartmentName] = useState('');
  const [addrApartmentOther, setAddrApartmentOther] = useState('');
  const [addrTag, setAddrTag] = useState('');
  const [addrFlat, setAddrFlat] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrLocality, setAddrLocality] = useState('');
  const [pickerKind, setPickerKind] = useState<'loc' | 'pin' | 'area' | 'apt' | null>(null);

  const resetAddressFormFromProfile = useCallback(
    async (p: Record<string, any>) => {
      if (!authToken) return;
      setAddrTag(String(p.deliveryAddressTag ?? ''));
      setAddrFlat(String(p.flatNumber ?? ''));
      setAddrLandmark(String(p.landMark ?? ''));
      setAddrLocality(String(p.locality ?? ''));
      const lid = String(p.locationId ?? '');
      setAddrLocationId(lid);
      setAddrPincodeId(String(p.pincodeId ?? ''));
      setAddrPinCode(String(p.pinCode ?? ''));
      setAddrAreaId(String(p.areaId ?? ''));
      setAddrAreaName(String(p.areaName ?? ''));

      const locRes = await apiService.getUserLocations(authToken);
      const locs = asArray(locRes.data?.response ?? locRes.data);
      setLocList(locs);

      if (lid) {
        const pr = await apiService.getPincodeNames(authToken, lid);
        const pins = asArray(pr.data?.response ?? pr.data);
        setPinList(pins);
        const pincodeIdNum = String(p.pincodeId ?? '');
        const pinStr = String(p.pinCode ?? '').trim();
        let matched = pins.find(
          (x) =>
            String(x.pincodeId ?? x.id ?? '') === pincodeIdNum ||
            String(x.pinCode ?? x.pincode ?? x.name ?? '') === pinStr,
        );
        if (!matched && pinStr) {
          matched = pins.find((x) => String(x.pinCode ?? x.pincode ?? '').includes(pinStr));
        }
        const usePid = matched ? String(matched.pincodeId ?? matched.id ?? '') : pincodeIdNum;
        if (matched) {
          setAddrPincodeId(usePid);
          setAddrPinCode(String(matched.pinCode ?? matched.pincode ?? pinStr));
        }

        if (usePid) {
          const ar = await apiService.getUserAreas(authToken, lid, usePid);
          const areas = asArray(ar.data?.response ?? ar.data);
          setAreaList(areas);
          const aid = String(p.areaId ?? '');
          const aname = String(p.areaName ?? '');
          const am = areas.find(
            (x) => String(x.areaId ?? x.id ?? '') === aid || String(x.areaName ?? x.name ?? '') === aname,
          );
          if (am) {
            setAddrAreaId(String(am.areaId ?? am.id ?? ''));
            setAddrAreaName(String(am.areaName ?? am.name ?? ''));
          }
        } else {
          setAreaList([]);
        }

        const apRes = await apiService.getApartmentActiveList(authToken);
        const allApts = asArray(apRes.data?.response ?? apRes.data);
        const filtered = allApts.filter((a) => {
          const locOk = String(a.apartmentMasterLocationId ?? a.locationId ?? '') === lid;
          const en = a.apartmentMasterEnabled;
          const enabled = en === true || en === 'true' || en == null;
          return locOk && enabled;
        });
        setAptList(filtered);
        const apName = String(p.apartmentName ?? '').trim();
        const found = filtered.find((x) => String(x.apartmentName ?? x.name ?? '') === apName);
        if (found) {
          setAddrApartmentId(String(found.apartmentMasterId ?? found.id ?? ''));
          setAddrApartmentName(String(found.apartmentName ?? found.name ?? apName));
          setAddrApartmentOther('');
        } else {
          setAddrApartmentId('');
          setAddrApartmentName(apName ? 'Others' : '');
          setAddrApartmentOther(apName);
        }
      } else {
        setPinList([]);
        setAreaList([]);
        setAptList([]);
      }
    },
    [authToken],
  );

  const openAddress = async () => {
    if (!profile) return;
    setAddrOpen(true);
    setAddrLoading(true);
    try {
      await resetAddressFormFromProfile(profile);
    } finally {
      setAddrLoading(false);
    }
  };

  const onAddrLocationChange = async (newLid: string) => {
    if (!authToken) return;
    setAddrLocationId(newLid);
    setAddrPincodeId('');
    setAddrPinCode('');
    setAddrAreaId('');
    setAddrAreaName('');
    setAddrApartmentId('');
    setAddrApartmentName('');
    setAddrApartmentOther('');
    const pr = await apiService.getPincodeNames(authToken, newLid);
    setPinList(asArray(pr.data?.response ?? pr.data));
    setAreaList([]);
    const apRes = await apiService.getApartmentActiveList(authToken);
    const allApts = asArray(apRes.data?.response ?? apRes.data);
    setAptList(
      allApts.filter((a) => {
        const locOk = String(a.apartmentMasterLocationId ?? a.locationId ?? '') === newLid;
        const en = a.apartmentMasterEnabled;
        const enabled = en === true || en === 'true' || en == null;
        return locOk && enabled;
      }),
    );
  };

  const onAddrPinSelect = async (pinRow: any) => {
    if (!authToken || !addrLocationId) return;
    const pid = String(pinRow.pincodeId ?? pinRow.id ?? '');
    setAddrPincodeId(pid);
    setAddrPinCode(String(pinRow.pinCode ?? pinRow.pincode ?? ''));
    setAddrAreaId('');
    setAddrAreaName('');
    const ar = await apiService.getUserAreas(authToken, addrLocationId, pid);
    setAreaList(asArray(ar.data?.response ?? ar.data));
  };

  const submitAddress = async () => {
    if (!authToken) return;
    const aptNameFinal =
      addrApartmentName === 'Others' ? addrApartmentOther.trim() : addrApartmentName.trim();
    const body: Record<string, string | number> = {
      addressTag: addrTag.trim(),
      flatNumber: addrFlat.trim(),
      apartmentName: aptNameFinal,
      locality: addrLocality.trim(),
      landMark: addrLandmark.trim(),
      pincodeId: Number(addrPincodeId) || 0,
      pinCode: addrPinCode.trim(),
      areaId: Number(addrAreaId) || 0,
      areaName: addrAreaName.trim(),
      locationId: Number(addrLocationId) || 0,
    };
    const res = await apiService.profileChangeAddress(authToken, body);
    if (!res.success) {
      Alert.alert('Error', res.error || 'Could not update address');
      return;
    }
    setAddrOpen(false);
    showMsg('Address updated');
    void loadProfile();
  };

  const openMap = () => {
    const lat = String(profile?.lat ?? '').trim();
    const lng = String(profile?.lang ?? profile?.lng ?? '').trim();
    if (!lat || !lng) {
      Alert.alert('Location', 'No coordinates on profile yet.');
      return;
    }
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  };

  const imgUri = profile?.userProfileImage
    ? `${String(profile.userProfileImage)}${String(profile.userProfileImage).includes('?') ? '&' : '?'}v=${avatarBust}`
    : null;

  const deliveryRows = useMemo(() => buildDeliveryRows(profile), [profile]);

  const toolbar = ht.toolbarText || '#fff';

  return (
    <View style={[styles.root, { backgroundColor: PAGE_BG }]}>
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading && !profile ? (
        <View style={[styles.centered, { backgroundColor: PAGE_BG }]} />
      ) : (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ht.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Green hero (continues app header feel) */}
        <View style={[styles.hero, { backgroundColor: ht.primary }]}>
          <View style={styles.heroInner}>
            <Pressable onPress={onAvatarPress} style={styles.avatarWrap}>
              {imgUri ? (
                <Image source={{ uri: imgUri }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPh]}>
                  <Ionicons name="person" size={42} color={toolbar} />
                </View>
              )}
              <View style={styles.camBadge}>
                <Ionicons name="camera" size={15} color="#fff" />
              </View>
            </Pressable>

            <View style={styles.heroTextCol}>
              <View style={styles.heroTitleRow}>
                <Text style={[styles.heroName, { color: toolbar }]} numberOfLines={1}>
                  {String(profile?.fullName ?? '—')}
                </Text>
                <Text style={[styles.heroVersion, { color: toolbar }]}>{appVersion}</Text>
              </View>
              <View style={styles.heroLine}>
                <Ionicons name="call-outline" size={15} color={toolbar} style={styles.heroLineIcon} />
                <Text style={[styles.heroMeta, { color: toolbar }]}>{String(profile?.mobileNumber ?? '')}</Text>
              </View>
              <View style={styles.heroLine}>
                <Ionicons name="mail-outline" size={15} color={toolbar} style={styles.heroLineIcon} />
                <Text style={[styles.heroMeta, { color: toolbar }]} numberOfLines={1}>
                  {String(profile?.email ?? '')}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Personal Information */}
        <View style={styles.card}>
          <View style={styles.cardSectionHeader}>
            <Ionicons name="person" size={20} color={ht.primary} />
            <Text style={[styles.cardSectionTitle, { color: ht.primary }]}>Personal Information</Text>
          </View>
          <PersonalInfoRow label="Full Name" value={displayOrDash(profile?.fullName)} onPress={openName} accent={ht.primary} />
          <PersonalInfoRow label="Email" value={displayOrDash(profile?.email)} onPress={openEmail} accent={ht.primary} />
          <PersonalInfoRow label="Mobile" value={displayOrDash(profile?.mobileNumber)} onPress={openMobile} accent={ht.primary} />
          <Pressable
            onPress={() => setPinOpen(true)}
            style={styles.changePasswordRow}
          >
            <MaterialCommunityIcons name="lock-outline" size={22} color={ht.primary} />
            <Text style={[styles.changePasswordText, { color: ht.primary }]}>Change Password</Text>
            <Ionicons name="chevron-forward" size={20} color={ht.primary} style={{ marginLeft: 'auto' }} />
          </Pressable>
        </View>

        {/* Address Details */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderTitleWrap}>
              <View style={styles.cardSectionHeader}>
                <Ionicons name="location" size={20} color={ht.primary} />
                <Text style={[styles.cardSectionTitle, { color: ht.primary }]}>Address Details</Text>
              </View>
            </View>
            <View style={styles.cardHeaderActions}>
              <Pressable onPress={openMap} hitSlop={8} style={styles.headerIconHit}>
                <Ionicons name="location-outline" size={22} color={ht.primary} />
              </Pressable>
              <Pressable onPress={() => void openAddress()} hitSlop={8} style={styles.headerIconHit}>
                <Ionicons name="create-outline" size={22} color={ht.primary} />
              </Pressable>
            </View>
          </View>
          <AddressFieldRow
            icon={<MaterialCommunityIcons name="tag-outline" size={20} color={ICON_GREY} />}
            label="Address Tag"
            value={displayOrDash(profile?.deliveryAddressTag)}
          />
          <AddressFieldRow
            icon={<MaterialCommunityIcons name="home-outline" size={20} color={ICON_GREY} />}
            label="Block/Flat Number"
            value={displayOrDash(profile?.flatNumber)}
          />
          <AddressFieldRow
            icon={<MaterialCommunityIcons name="office-building-outline" size={20} color={ICON_GREY} />}
            label="Apartment"
            value={displayOrDash(profile?.apartmentName)}
          />
          <AddressFieldRow
            icon={<Ionicons name="location-outline" size={20} color={ICON_GREY} />}
            label="Landmark (Optional)"
            value={displayOrDash(profile?.landMark)}
          />
          <AddressFieldRow
            icon={<MaterialCommunityIcons name="city-variant-outline" size={20} color={ICON_GREY} />}
            label="City"
            value={displayOrDash(profile?.city)}
            isLast
          />
        </View>

        {/* Settings */}
        <View style={styles.card}>
          <View style={styles.cardSectionHeader}>
            <Ionicons name="settings-sharp" size={20} color={ht.primary} />
            <Text style={[styles.cardSectionTitle, { color: ht.primary }]}>Settings</Text>
          </View>
          <Pressable
            onPress={() => void openTerms()}
            style={styles.changePasswordRow}
          >
            <MaterialCommunityIcons name="file-document-outline" size={22} color={ht.primary} />
            <Text style={[styles.changePasswordText, { color: ht.primary }]}>Terms and Conditions</Text>
            <Ionicons name="chevron-forward" size={20} color={ht.primary} style={{ marginLeft: 'auto' }} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('DeleteAccount')}
            style={styles.changePasswordRow}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={22} color="#E53935" />
            <Text style={[styles.changePasswordText, { color: '#E53935' }]}>Delete Account</Text>
            <Ionicons name="chevron-forward" size={20} color="#E53935" style={{ marginLeft: 'auto' }} />
          </Pressable>
        </View>

        {/* Delivery Boy */}
        {deliveryRows.length > 0
          ? deliveryRows.map((d) => (
              <View key={String(d.id)} style={styles.card}>
                <View style={styles.cardSectionHeader}>
                  <MaterialCommunityIcons name="truck-delivery-outline" size={20} color={ht.primary} />
                  <Text style={[styles.cardSectionTitle, { color: ht.primary }]}>Delivery Boy Details</Text>
                </View>
                <View style={styles.dbDivider} />
                <View style={styles.dbHeader}>
                  {d.imgURL ? (
                    <Image source={{ uri: String(d.imgURL) }} style={styles.dbAvatar} />
                  ) : (
                    <View style={styles.dbAvatarPh}>
                      <Ionicons name="person" size={28} color={ICON_GREY} />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.dbTitle} numberOfLines={2}>
                      {String(d.fullName ?? '—')}
                    </Text>
                    <View style={styles.dbSubtitleRow}>
                      <MaterialCommunityIcons name="briefcase-outline" size={14} color={LABEL_GREY} />
                      <Text style={styles.dbSubtitle}>{displayOrDash(d.category || d.slot)}</Text>
                    </View>
                  </View>
                </View>
                <AddressFieldRow
                  icon={<Ionicons name="call-outline" size={20} color={ICON_GREY} />}
                  label="Mobile"
                  value={displayOrDash(d.mobile ?? d.phone)}
                />
                <AddressFieldRow
                  icon={<MaterialCommunityIcons name="car-outline" size={20} color={ICON_GREY} />}
                  label="Vehicle"
                  value={displayOrDash(d.vehicleNumber)}
                />
                <AddressFieldRow
                  icon={<Ionicons name="checkmark-circle-outline" size={20} color={ICON_GREY} />}
                  label="Status"
                  value={deliveryBoyStatus(d)}
                  isLast
                />
              </View>
            ))
          : null}
      </ScrollView>
      )}

      <Pressable
        onPress={() =>
          Alert.alert(
            'Add new address',
            'Use the pencil icon on Address Details to edit, or add multi-address flow when available.',
          )
        }
        style={[
          styles.bottomCta,
          {
            backgroundColor: ht.primary,
            paddingBottom: Math.max(insets.bottom, 14),
          },
        ]}
      >
        <Text style={[styles.bottomCtaText, { color: toolbar }]}>Add New Address</Text>
      </Pressable>

      {/* Name */}
      <Modal visible={nameOpen} transparent animationType="fade" onRequestClose={() => setNameOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setNameOpen(false)}>
          <Pressable style={[styles.modalBox, { borderColor: ht.border }]} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Change name</Text>
            <TextInput value={nameDraft} onChangeText={setNameDraft} style={styles.input} placeholder="Full name" />
            <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary }]} onPress={() => void submitName()}>
              <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Save</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Email */}
      <Modal visible={emailOpen} transparent animationType="fade" onRequestClose={() => setEmailOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEmailOpen(false)}>
          <Pressable style={[styles.modalBox, { borderColor: ht.border }]} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Change email</Text>
            <Text style={styles.muted}>Current: {String(profile?.email ?? '')}</Text>
            <TextInput
              value={emailNew}
              onChangeText={setEmailNew}
              style={styles.input}
              placeholder="New email"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {emailOtpVisible ? (
              <TextInput value={emailOtp} onChangeText={setEmailOtp} style={styles.input} placeholder="OTP" keyboardType="number-pad" />
            ) : null}
            {!emailOtpVisible ? (
              <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary }]} onPress={() => void sendEmailOtp()}>
                <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Send OTP</Text>
              </Pressable>
            ) : (
              <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary }]} onPress={() => void verifyEmail()}>
                <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Verify & update</Text>
              </Pressable>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Mobile */}
      <Modal visible={mobileOpen} transparent animationType="fade" onRequestClose={() => setMobileOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setMobileOpen(false)}>
          <Pressable style={[styles.modalBox, { borderColor: ht.border }]} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Change mobile</Text>
            <Text style={styles.muted}>Current: {String(profile?.mobileNumber ?? '')}</Text>
            <TextInput
              value={mobileNew}
              onChangeText={setMobileNew}
              style={styles.input}
              placeholder="New mobile"
              keyboardType="phone-pad"
              maxLength={10}
            />
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: mobileCooldown > 0 ? '#999' : ht.primary }]}
              disabled={mobileCooldown > 0}
              onPress={() => void sendMobileOtp()}
            >
              <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>
                {mobileCooldown > 0 ? `Resend (${mobileCooldown}s)` : mobileOtpSent ? 'Resend OTP' : 'Send OTP'}
              </Text>
            </Pressable>
            <TextInput
              value={mobileOtp}
              onChangeText={(t) => setMobileOtp(t.replace(/\D/g, ''))}
              style={styles.input}
              placeholder="OTP"
              keyboardType="number-pad"
              maxLength={8}
            />
            <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary }]} onPress={() => void verifyMobile()}>
              <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Verify</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* PIN */}
      <Modal visible={pinOpen} transparent animationType="fade" onRequestClose={() => setPinOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPinOpen(false)}>
          <Pressable style={[styles.modalBox, { borderColor: ht.border }]} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Change PIN</Text>
            <TextInput value={pinOld} onChangeText={setPinOld} style={styles.input} placeholder="Current PIN" keyboardType="number-pad" maxLength={4} secureTextEntry />
            <TextInput value={pinNew} onChangeText={setPinNew} style={styles.input} placeholder="New PIN" keyboardType="number-pad" maxLength={4} secureTextEntry />
            <TextInput value={pinMatch} onChangeText={setPinMatch} style={styles.input} placeholder="Confirm PIN" keyboardType="number-pad" maxLength={4} secureTextEntry />
            <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary }]} onPress={() => void submitPin()}>
              <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Update PIN</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Address */}
      <Modal visible={addrOpen} animationType="slide" onRequestClose={() => setAddrOpen(false)}>
        <View style={[styles.addrModal, { paddingTop: insets.top }]}>
          <View style={styles.addrModalHeader}>
            <Pressable onPress={() => setAddrOpen(false)}>
              <Text style={{ color: ht.primary, fontSize: 16 }}>Close</Text>
            </Pressable>
            <Text style={styles.modalTitle}>Edit address</Text>
            <View style={{ width: 48 }} />
          </View>
          {addrLoading ? (
            <ActivityIndicator style={{ marginTop: 24 }} size="large" color={ht.primary} />
          ) : (
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
              {locList.length > 1 ? (
                <>
                  <Text style={styles.fieldLabel}>Location</Text>
                  <Pressable style={styles.selectBtn} onPress={() => setPickerKind('loc')}>
                    <Text>
                      {(() => {
                        const found = locList.find(
                          (x) => String(x.locationId ?? x.id ?? '') === addrLocationId,
                        );
                        return String(found?.locationName ?? found?.name ?? 'Select location');
                      })()}
                    </Text>
                  </Pressable>
                </>
              ) : null}
              <Text style={styles.fieldLabel}>Pincode</Text>
              <Pressable style={styles.selectBtn} onPress={() => setPickerKind('pin')}>
                <Text>{addrPinCode || 'Select pincode'}</Text>
              </Pressable>
              <Text style={styles.fieldLabel}>Area</Text>
              <Pressable style={styles.selectBtn} onPress={() => setPickerKind('area')}>
                <Text>{addrAreaName || 'Select area'}</Text>
              </Pressable>
              <Text style={styles.fieldLabel}>Apartment</Text>
              <Pressable style={styles.selectBtn} onPress={() => setPickerKind('apt')}>
                <Text>{addrApartmentName === 'Others' ? 'Others' : addrApartmentName || 'Select apartment'}</Text>
              </Pressable>
              {addrApartmentName === 'Others' ? (
                <TextInput style={styles.input} value={addrApartmentOther} onChangeText={setAddrApartmentOther} placeholder="Apartment name" />
              ) : null}
              <Text style={styles.fieldLabel}>Address tag</Text>
              <TextInput style={styles.input} value={addrTag} onChangeText={setAddrTag} />
              <Text style={styles.fieldLabel}>Flat / door</Text>
              <TextInput style={styles.input} value={addrFlat} onChangeText={setAddrFlat} />
              <Text style={styles.fieldLabel}>Landmark</Text>
              <TextInput style={styles.input} value={addrLandmark} onChangeText={setAddrLandmark} />
              <Text style={styles.fieldLabel}>Locality</Text>
              <TextInput style={styles.input} value={addrLocality} onChangeText={setAddrLocality} />
              <Pressable style={[styles.primaryBtn, { backgroundColor: ht.primary, marginTop: 16 }]} onPress={() => void submitAddress()}>
                <Text style={[styles.primaryBtnText, { color: ht.toolbarText }]}>Save address</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* Pickers */}
      <Modal visible={pickerKind != null} transparent animationType="fade" onRequestClose={() => setPickerKind(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerKind(null)}>
          <View style={[styles.pickerSheet, { borderColor: ht.border }]}>
            <ScrollView>
              {pickerKind === 'loc'
                ? locList.map((l) => {
                    const id = String(l.locationId ?? l.id ?? '');
                    const label = String(l.locationName ?? l.name ?? id);
                    return (
                      <Pressable
                        key={id}
                        style={styles.pickerRow}
                        onPress={() => {
                          void onAddrLocationChange(id);
                          setPickerKind(null);
                        }}
                      >
                        <Text>{label}</Text>
                      </Pressable>
                    );
                  })
                : null}
              {pickerKind === 'pin'
                ? pinList.map((p, i) => {
                    const label = String(p.pinCode ?? p.pincode ?? p.name ?? i);
                    return (
                      <Pressable
                        key={String(p.pincodeId ?? p.id ?? i)}
                        style={styles.pickerRow}
                        onPress={() => {
                          void onAddrPinSelect(p);
                          setPickerKind(null);
                        }}
                      >
                        <Text>{label}</Text>
                      </Pressable>
                    );
                  })
                : null}
              {pickerKind === 'area'
                ? areaList.map((a, i) => {
                    const id = String(a.areaId ?? a.id ?? i);
                    const label = String(a.areaName ?? a.name ?? id);
                    return (
                      <Pressable
                        key={id}
                        style={styles.pickerRow}
                        onPress={() => {
                          setAddrAreaId(id);
                          setAddrAreaName(label);
                          setPickerKind(null);
                        }}
                      >
                        <Text>{label}</Text>
                      </Pressable>
                    );
                  })
                : null}
              {pickerKind === 'apt' ? (
                <>
                  <Pressable
                    style={styles.pickerRow}
                    onPress={() => {
                      setAddrApartmentName('Others');
                      setAddrApartmentId('');
                      setPickerKind(null);
                    }}
                  >
                    <Text>Others</Text>
                  </Pressable>
                  {aptList.map((a, i) => {
                    const id = String(a.apartmentMasterId ?? a.id ?? i);
                    const label = String(a.apartmentName ?? a.name ?? id);
                    return (
                      <Pressable
                        key={id}
                        style={styles.pickerRow}
                        onPress={() => {
                          setAddrApartmentId(id);
                          setAddrApartmentName(label);
                          setAddrApartmentOther('');
                          setPickerKind(null);
                        }}
                      >
                        <Text>{label}</Text>
                      </Pressable>
                    );
                  })}
                </>
              ) : null}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 0,
  },
  errorBanner: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFEBEE' },
  errorText: { color: '#B71C1C', textAlign: 'center', fontSize: 14 },

  hero: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 22,
  },
  heroInner: { flexDirection: 'row', alignItems: 'flex-start' },
  heroTextCol: { flex: 1, marginLeft: 14, minWidth: 0 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  heroName: { flex: 1, fontSize: 20, fontWeight: '700' },
  heroVersion: { fontSize: 13, fontWeight: '500', opacity: 0.95, marginTop: 2 },
  heroLine: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  heroLineIcon: { marginRight: 8, opacity: 0.95 },
  heroMeta: { fontSize: 14, flex: 1 },

  avatarWrap: { position: 'relative' },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  avatarPh: {
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#9E9E9E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },

  card: {
    backgroundColor: CARD_BG,
    borderRadius: 14,
    marginBottom: 14,
    paddingBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 5,
    elevation: 2,
  },
  cardSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 4,
  },
  cardSectionTitle: { fontSize: 16, fontWeight: '700' },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
    marginHorizontal: 4,
    marginBottom: 4,
  },
  cardHeaderTitleWrap: { flex: 1, minWidth: 0 },
  cardHeaderActions: { flexDirection: 'row', alignItems: 'center' },
  headerIconHit: { padding: 8 },

  personalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  personalLabel: { fontSize: 12, color: LABEL_GREY, marginBottom: 4 },
  personalValue: { fontSize: 16, color: '#1A1D21', fontWeight: '500' },

  changePasswordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DIVIDER,
  },
  changePasswordText: { marginLeft: 10, fontSize: 16, fontWeight: '600' },

  addrFieldRow: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12 },
  addrFieldRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
    marginHorizontal: 8,
  },
  addrIconCol: { width: 36, alignItems: 'center', paddingTop: 2 },
  addrTextCol: { flex: 1, minWidth: 0 },
  addrFieldLabel: { fontSize: 12, color: LABEL_GREY, marginBottom: 4 },
  addrFieldValue: { fontSize: 16, color: '#1A1D21', fontWeight: '500' },

  dbDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14, marginBottom: 10, backgroundColor: DIVIDER },
  dbHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 12, gap: 12 },
  dbAvatar: { width: 56, height: 56, borderRadius: 28 },
  dbAvatarPh: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8EAED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dbTitle: { fontSize: 17, fontWeight: '700', color: '#1A1D21' },
  dbSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  dbSubtitle: { fontSize: 13, color: LABEL_GREY },

  bottomCta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 14,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 8,
  },
  bottomCtaText: { fontSize: 17, fontWeight: '700' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DIVIDER,
    padding: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  muted: { fontSize: 13, color: '#666', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 16,
  },
  primaryBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { fontWeight: '700', fontSize: 16 },
  addrModal: { flex: 1, backgroundColor: '#fff' },
  addrModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
  },
  fieldLabel: { fontSize: 13, color: '#555', marginBottom: 4 },
  selectBtn: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  pickerSheet: {
    maxHeight: '70%',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    marginHorizontal: 16,
  },
  pickerRow: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
});

export default ProfileScreen;
