import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  useColorScheme,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import apiService from '../services/apiService';
import { useAuth } from '../components/AuthContext';
import { resolveHomeTheme } from '../utils/homeTheme';
import appConfigService from '../services/appConfigService';
import { setSelectedAddress, getSelectedAddress } from '../utils/sessionStorage';

export default function ChangeAddressPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() ?? 'light';
  const { authToken } = useAuth();

  const [ht, setHt] = useState(resolveHomeTheme(null, scheme));
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const loadTheme = async () => {
      const fallback = await appConfigService.getSelectedTheme();
      setHt(resolveHomeTheme(null, scheme, fallback));
    };
    loadTheme();
  }, [scheme]);

  useEffect(() => {
    const fetchAddresses = async () => {
      if (!authToken) return;
      setLoading(true);
      try {
        const [res, current] = await Promise.all([
          apiService.getDeliveryAddressList(authToken),
          getSelectedAddress()
        ]);
        
        if (res.success) {
          const list = res.data?.response?.userLocationList || [];
          setAddresses(list);
          if (current) {
            setSelectedId(String(current.user_location_id || current.id));
          } else {
             const def = list.find((a: any) => a.is_default === '1');
             if (def) setSelectedId(String(def.user_location_id || def.id));
          }
        } else {
          Alert.alert('Error', res.error || 'Failed to load addresses');
        }
      } catch (e) {
        console.error('[ChangeAddress] Error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAddresses();
  }, [authToken]);

  const handleSelect = async (addr: any) => {
    const id = String(addr.user_location_id || addr.id);
    setSelectedId(id);
    await setSelectedAddress(addr);
    router.back();
  };

  const renderAddress = (addr: any) => {
    const id = String(addr.user_location_id || addr.id);
    const isSelected = selectedId === id;
    const name = addr.name || addr.addressTag || 'Home';
    const detail = `${addr.flatNumber ? addr.flatNumber + ', ' : ''}${addr.apartmentName ? addr.apartmentName + ', ' : ''}${addr.locality || ''} ${addr.pinCode || ''}`;

    return (
      <TouchableOpacity 
        key={id} 
        style={[styles.addrCard, { backgroundColor: ht.surface, borderColor: isSelected ? ht.primary : ht.border }]} 
        onPress={() => handleSelect(addr)}
      >
        <View style={styles.addrHeader}>
           <MaterialCommunityIcons name={name.toLowerCase() === 'work' ? 'briefcase' : 'home'} size={24} color={isSelected ? ht.primary : ht.textSecondary} />
           <Text style={[styles.addrName, { color: ht.text }]}>{name}</Text>
           {isSelected && <Ionicons name="checkmark-circle" size={24} color={ht.primary} style={styles.check} />}
        </View>
        <Text style={[styles.addrText, { color: ht.textSecondary }]}>{detail}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>
      <Stack.Screen options={{ 
        title: 'Select Address', 
        headerStyle: { backgroundColor: ht.primary }, 
        headerTintColor: ht.toolbarText,
        headerLeft: () => (
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={ht.toolbarText} />
          </TouchableOpacity>
        )
      }} />
      
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={ht.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 16 }]}>
          {addresses.length === 0 ? (
            <View style={styles.empty}>
               <Ionicons name="location-outline" size={64} color="#ccc" />
               <Text style={styles.emptyText}>No addresses found</Text>
            </View>
          ) : (
            addresses.map(renderAddress)
          )}
        </ScrollView>
      )}

      <TouchableOpacity 
        style={[styles.addBtn, { backgroundColor: ht.primary, bottom: insets.bottom + 20 }]} 
        onPress={() => Alert.alert('Notice', 'Use Profile to add a new address for now.')}
      >
        <Ionicons name="add" size={28} color={ht.toolbarText} />
        <Text style={[styles.addBtnText, { color: ht.toolbarText }]}>ADD NEW ADDRESS</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16 },
  addrCard: { borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 2, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
  addrHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  addrName: { fontSize: 16, fontWeight: '700', marginLeft: 12, flex: 1 },
  addrText: { fontSize: 14, lineHeight: 20 },
  check: { marginLeft: 8 },
  empty: { marginTop: 100, alignItems: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, color: '#999', fontWeight: '600' },
  addBtn: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: 28, elevation: 4 },
  addBtnText: { marginLeft: 8, fontSize: 16, fontWeight: '800' },
});
