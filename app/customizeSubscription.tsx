import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Switch,
  FlatList,
  useColorScheme,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { subscriptionApi } from '../services/subscriptionApi';
import apiService from '../services/apiService';
import { useAuth } from '../components/AuthContext';
import { resolveHomeTheme } from '../utils/homeTheme';
import appConfigService from '../services/appConfigService';
import { getSelectedAddress, setSelectedAddress } from '../utils/sessionStorage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

const ORANGE_RED = '#E64A19';

type MenuMode = 'Weekly' | 'Monthly' | 'Custom';

export default function CustomizeSubscriptionPage() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() ?? 'light';
  const { authToken } = useAuth();
  const params = useLocalSearchParams<{ product: string }>();

  const [ht, setHt] = useState(resolveHomeTheme(null, scheme));

  const productRaw = useMemo(() => {
    try {
      const p = JSON.parse(params.product || '{}');
      return p;
    } catch (e) {
      console.error('[Customize] Parse error:', e);
      return {};
    }
  }, [params.product]);

  // -- States --
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [initialData, setInitialData] = useState<any>(null);
  const [address, setAddress] = useState<any>(null);

  const [activeMenu, setActiveMenu] = useState<MenuMode>('Weekly');
  const [rbSubsType, setRbSubsType] = useState<'Prepaid' | 'Postpaid'>('Prepaid');
  
  const [weeklyQtys, setWeeklyQtys] = useState<Record<string, number>>({
    'Monday': 0, 'Tuesday': 0, 'Wednesday': 0, 'Thursday': 0, 'Friday': 0, 'Saturday': 0, 'Sunday': 0
  });
  const [monthlyQtys, setMonthlyQtys] = useState<Record<number, number>>({});
  const [customDates, setCustomDates] = useState<Record<string, number>>({});

  const [startDate, setStartDate] = useState<string>('');
  const [initialAllowedDate, setInitialAllowedDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [deliverySlots, setDeliverySlots] = useState<any[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [previewData, setPreviewData] = useState<any>(null);

  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [useWallet, setUseWallet] = useState(true);
  const [useCash, setUseCash] = useState(true);

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [viewMonth, setViewMonth] = useState(new Date());

  const productId = String(productRaw.productId || productRaw.id || '');
  const pName = productRaw.name || 'Product';
  const pImg = productRaw.imageURL || 'https://via.placeholder.com/120';
  const mrp = productRaw.mrpPrice || '0';
  const salePrice = productRaw.price || '0';

  useEffect(() => {
    const loadTheme = async () => {
      const fallback = await appConfigService.getSelectedTheme();
      setHt(resolveHomeTheme(null, scheme, fallback));
    };
    loadTheme();
  }, [scheme]);

  const loadAddress = useCallback(async () => {
    if (!authToken) return;
    try {
      const sessionAddr = await getSelectedAddress();
      if (sessionAddr) {
        setAddress(sessionAddr);
        return;
      }
      const res = await apiService.getDeliveryAddressList(authToken);
      if (res.success) {
        const list = res.data?.response?.userLocationList || [];
        const def = list.find((a: any) => a.is_default === '1') || list[0];
        if (def) {
          setAddress(def);
          await setSelectedAddress(def);
        }
      }
    } catch (e) {
      console.error('[Customize] loadAddress error:', e);
    }
  }, [authToken]);

  const init = useCallback(async () => {
    if (!authToken || !productId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [initRes] = await Promise.all([
        subscriptionApi.getCustomizeMenuModeAndSlot({ productId, authToken }),
        loadAddress(),
      ]);
      if (initRes.success) {
        setInitialData(initRes.data);
        const modes = initRes.data?.response?.subscriptionModeList || [];
        if (modes.length > 0) setActiveMenu(modes[0].subscriptionModeName as MenuMode);
      }
    } catch (e) {
      console.error('[Customize] Init error:', e);
    } finally {
      setLoading(false);
    }
  }, [authToken, productId, loadAddress]);

  useFocusEffect(
    useCallback(() => {
      void loadAddress();
    }, [loadAddress])
  );

  useEffect(() => { void init(); }, [init]);

  // -- Qty Helpers --
  const updateWeekly = (day: string, delta: number) => {
    setWeeklyQtys(prev => ({ ...prev, [day]: Math.max(0, prev[day] + delta) }));
  };

  const updateMonthly = (day: number, delta: number) => {
    setMonthlyQtys(prev => ({ ...prev, [day]: Math.max(0, (prev[day] || 0) + delta) }));
  };

  const updateCustom = (date: string, delta: number) => {
    setCustomDates(prev => ({ ...prev, [date]: Math.max(0, (prev[date] || 0) + delta) }));
  };

  // Trigger preview when qtys or other relevant state change
  useEffect(() => {
    if (authToken && selectedSlotId && startDate) {
      const timer = setTimeout(triggerPreview, 500);
      return () => clearTimeout(timer);
    }
  }, [weeklyQtys, monthlyQtys, customDates, activeMenu, rbSubsType, selectedSlotId, startDate]);

  const triggerPreview = async () => {
    if (!authToken || !selectedSlotId || !startDate) return;
    
    let menuData: any[] = [];
    if (activeMenu === 'Weekly') {
      menuData = Object.entries(weeklyQtys)
        .filter(([_, q]) => q > 0)
        .map(([day, q]) => ({ day, quantity: q }));
    } else if (activeMenu === 'Monthly') {
      menuData = Object.entries(monthlyQtys)
        .filter(([_, q]) => q > 0)
        .map(([day, q]) => ({ day: Number(day), quantity: q }));
    } else {
      menuData = Object.entries(customDates)
        .filter(([_, q]) => q > 0)
        .map(([date, q]) => ({ date, quantity: q }));
    }

    if (menuData.length === 0) {
       setPreviewData(null);
       return;
    }

    setBusy(true);
    const body: any = {
      productId,
      subscriptionMode: activeMenu,
      subscriptionType: rbSubsType,
      deliverySlots: [selectedSlotId],
      scheduleStartDate: startDate,
    };

    if (activeMenu === 'Weekly') body.weekDays = menuData;
    else if (activeMenu === 'Monthly') body.monthDays = menuData;
    else body.customDays = menuData;
    
    const res = await (rbSubsType === 'Prepaid' 
      ? subscriptionApi.getPrepaidMenuPreview({ body, authToken })
      : subscriptionApi.getPostpaidPreview({ body, authToken }));

    setBusy(false);
    if (res.success) {
      setPreviewData(res.data);
      if (res.data?.response?.scheduleEndDate) setEndDate(res.data.response.scheduleEndDate);
    }
  };

  const onDateSelect = async (date: string) => {
    if (activeMenu === 'Custom') {
       // For custom menu, selecting a date in the calendar adds it to customDates
       setCalendarVisible(false);
       setCustomDates(prev => ({ ...prev, [date]: prev[date] || 1 }));
       if (!startDate) setStartDate(date);
       return;
    }

    setCalendarVisible(false);
    setStartDate(date);
    setBusy(true);
    const res = await subscriptionApi.getDeliverySlots({ productId, deliveryDate: date, authToken });
    setBusy(false);
    if (res.success) {
      const slots = res.data?.response?.deliverySlotList?.filter((s: any) => s.isActive === '1') ?? [];
      setDeliverySlots(slots);
      if (slots.length > 0) {
        setSelectedSlotId(slots[0].deliverySlotId);
      }
    }
  };

  const handleFinalSubmit = async () => {
     if (!address) {
       Alert.alert('Address Missing', 'Please select a delivery address.');
       return;
     }
     setPaymentModalVisible(false);
     setBusy(true);

     let menuData: any[] = [];
     if (activeMenu === 'Weekly') {
       menuData = Object.entries(weeklyQtys).filter(([_, q]) => q > 0).map(([day, q]) => ({ day, quantity: q }));
     } else if (activeMenu === 'Monthly') {
       menuData = Object.entries(monthlyQtys).filter(([_, q]) => q > 0).map(([day, q]) => ({ day: Number(day), quantity: q }));
     } else {
       menuData = Object.entries(customDates).filter(([_, q]) => q > 0).map(([date, q]) => ({ date, quantity: q }));
     }

     const body: any = {
       productId,
       subscriptionMode: activeMenu,
       subscriptionType: rbSubsType,
       deliverySlots: [selectedSlotId],
       scheduleStartDate: startDate,
       locationID: address.user_location_id,
       useWallet: useWallet ? '1' : '0',
       useCash: useCash ? '1' : '0',
     };

     if (activeMenu === 'Weekly') body.weekDays = menuData;
     else if (activeMenu === 'Monthly') body.monthDays = menuData;
     else body.customDays = menuData;

     const res = await subscriptionApi.startMenuSubscription({ body, authToken });
     setBusy(false);
     if (res.success) {
       Alert.alert('Success', 'Menu subscription started successfully!', [
         { text: 'OK', onPress: () => router.replace('/home') }
       ]);
     } else {
       Alert.alert('Error', res.error || 'Failed to start subscription.');
     }
  };

  const renderWeekly = () => (
    <View style={[styles.menuCard, { backgroundColor: ht.surface }]}>
      {Object.keys(weeklyQtys).map(day => (
        <View key={day} style={styles.menuRow}>
          <Text style={[styles.menuDay, { color: ht.text }]}>{day}</Text>
          <View style={styles.stepper}>
            <TouchableOpacity onPress={() => updateWeekly(day, -1)} activeOpacity={0.7}>
              <Ionicons name="remove-circle-outline" size={30} color={weeklyQtys[day] > 0 ? ht.primary : '#ccc'} />
            </TouchableOpacity>
            <Text style={[styles.stepperVal, { color: ht.text }]}>{weeklyQtys[day]}</Text>
            <TouchableOpacity onPress={() => updateWeekly(day, 1)} activeOpacity={0.7}>
              <Ionicons name="add-circle-outline" size={30} color={ht.primary} />
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );

  const renderMonthly = () => (
    <View style={styles.gridContainer}>
      {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
        <View key={day} style={[styles.gridItem, { backgroundColor: ht.surface }, (monthlyQtys[day] || 0) > 0 && { backgroundColor: ht.primary, borderColor: ht.primary }]}>
           <Text style={[styles.gridDay, { color: ht.text }, (monthlyQtys[day] || 0) > 0 && { color: ht.toolbarText }]}>{day}</Text>
           <View style={styles.miniStepper}>
              <TouchableOpacity onPress={() => updateMonthly(day, -1)}><Ionicons name="remove-circle" size={22} color={(monthlyQtys[day] || 0) > 0 ? ht.toolbarText : '#ccc'} /></TouchableOpacity>
              <Text style={[styles.miniVal, { color: ht.primary }, (monthlyQtys[day] || 0) > 0 && { color: ht.toolbarText }]}>{monthlyQtys[day] || 0}</Text>
              <TouchableOpacity onPress={() => updateMonthly(day, 1)}><Ionicons name="add-circle" size={22} color={(monthlyQtys[day] || 0) > 0 ? ht.toolbarText : ht.primary} /></TouchableOpacity>
           </View>
        </View>
      ))}
    </View>
  );

  const renderCustom = () => (
    <View style={[styles.menuCard, { backgroundColor: ht.surface }]}>
       <TouchableOpacity style={[styles.addDateBtn, { backgroundColor: ht.pageBg }]} onPress={() => setCalendarVisible(true)}>
          <Ionicons name="calendar-outline" size={20} color={ht.primary} />
          <Text style={[styles.addDateBtnText, { color: ht.primary }]}>Select Dates</Text>
       </TouchableOpacity>
       {Object.entries(customDates).filter(([_, q]) => q > 0).map(([date, q]) => (
         <View key={date} style={styles.menuRow}>
           <Text style={[styles.menuDay, { color: ht.text }]}>{date}</Text>
           <View style={styles.stepper}>
             <TouchableOpacity onPress={() => updateCustom(date, -1)}><Ionicons name="remove-circle-outline" size={28} color={ht.primary} /></TouchableOpacity>
             <Text style={[styles.stepperVal, { color: ht.text }]}>{q}</Text>
             <TouchableOpacity onPress={() => updateCustom(date, 1)}><Ionicons name="add-circle-outline" size={28} color={ht.primary} /></TouchableOpacity>
           </View>
         </View>
       ))}
    </View>
  );

  const parseDashedDate = (dStr: string) => {
    const [d, m, y] = dStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const renderCalendar = () => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));

    const allowedDate = new Date();
    allowedDate.setHours(0,0,0,0);

    return (
      <View style={styles.calGrid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={`${d}-${i}`} style={[styles.calWeekDay, { color: ht.textSecondary }]}>{d}</Text>)}
        {days.map((date, idx) => {
          if (!date) return <View key={`b-${idx}`} style={styles.calDay} />;
          const dStr = `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
          const isSelected = activeMenu === 'Custom' ? !!customDates[dStr] : startDate === dStr;
          const isToday = new Date().toDateString() === date.toDateString();
          
          let disabled = date.getTime() < allowedDate.getTime();

          return (
            <TouchableOpacity key={dStr} disabled={disabled} style={[styles.calDay, isSelected && { backgroundColor: ht.primary, borderRadius: 20 }, !isSelected && isToday && { borderBottomWidth: 2, borderBottomColor: ht.primary }]} onPress={() => onDateSelect(dStr)}>
              <Text style={[styles.calDayText, isSelected && { color: ht.toolbarText }, disabled && { color: '#ccc' }]}>{date.getDate()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: ht.pageBg }]}>
      <Stack.Screen options={{ 
        title: 'Customize Menu', 
        headerStyle: { backgroundColor: ht.primary }, 
        headerTintColor: ht.toolbarText,
        headerTitleStyle: { fontWeight: '800' },
        headerLeft: () => (
          <TouchableOpacity onPress={() => router.back()} style={{ padding: 8, marginLeft: -8 }}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={ht.toolbarText} />
          </TouchableOpacity>
        )
      }} />
      
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={ht.primary} />
        </View>
      ) : (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
        {/* Product Card */}
        <View style={[styles.pCard, { backgroundColor: ht.surface }]}>
           <Image source={{ uri: pImg }} style={styles.pCardImg} />
           <View style={styles.pCardInfo}>
              <Text style={[styles.pCardName, { color: ht.text }]}>{pName}</Text>
              <View style={styles.pCardPriceRow}>
                 <Text style={[styles.pCardPrice, { color: ht.primary }]}>₹{salePrice}</Text>
                 <Text style={[styles.pCardMrp, { color: ht.textSecondary }]}>₹{mrp}</Text>
              </View>
           </View>
        </View>

        {/* Mode Selector */}
        <View style={[styles.tabBar, { backgroundColor: ht.surface }]}>
           {['Weekly', 'Monthly', 'Custom'].map(m => (
             <TouchableOpacity 
               key={m} 
               style={[styles.tab, activeMenu === m && { backgroundColor: ht.primary }]} 
               onPress={() => {
                 setActiveMenu(m as MenuMode);
                 setPreviewData(null);
               }}
             >
               <Text style={[styles.tabText, activeMenu === m && { color: ht.toolbarText }]}>{m} Menu</Text>
             </TouchableOpacity>
           ))}
        </View>

        {activeMenu === 'Weekly' && renderWeekly()}
        {activeMenu === 'Monthly' && renderMonthly()}
        {activeMenu === 'Custom' && renderCustom()}

        {/* Address Section */}
        <View style={styles.sectionHeader}>
           <Text style={[styles.sectionTitle, { color: ht.textSecondary }]}>DELIVERY ADDRESS</Text>
           <TouchableOpacity onPress={() => navigation.navigate('home', { screen: 'Profile' })}><Text style={[styles.changeLink, { color: ht.accent }]}>CHANGE</Text></TouchableOpacity>
        </View>
        <View style={[styles.addressCard, { backgroundColor: ht.surface }]}>
           <Ionicons name="location" size={20} color={ORANGE_RED} />
           <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.addressName, { color: ht.text }]}>{address?.name || address?.addressTag || 'Home'}</Text>
              <Text style={[styles.addressText, { color: ht.textSecondary }]} numberOfLines={2}>
                {address ? `${address.flatNumber ? address.flatNumber + ', ' : ''}${address.apartmentName ? address.apartmentName + ', ' : ''}${address.locality || ''} ${address.pinCode || ''}` : 'No address selected'}
              </Text>
           </View>
        </View>

        {/* Options */}
        <View style={[styles.optionsCard, { backgroundColor: ht.surface }]}>
           <TouchableOpacity style={styles.optionRow} onPress={() => setCalendarVisible(true)}>
              <View style={[styles.optionIconBox, { backgroundColor: ht.pageBg }]}><Ionicons name="calendar" size={18} color={ht.primary} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                 <Text style={[styles.optionLabel, { color: ht.textSecondary }]}>Subscription Start Date</Text>
                 <Text style={[styles.optionVal, { color: ht.text }]}>{startDate || 'Select a date'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#999" />
           </TouchableOpacity>

           {deliverySlots.length > 0 && (
             <View style={styles.slotSection}>
                <Text style={[styles.slotTitle, { color: ht.text }]}>Select Delivery Slot</Text>
                <View style={styles.slotGrid}>
                   {deliverySlots.map(s => (
                     <TouchableOpacity 
                       key={s.deliverySlotId} 
                       style={[styles.slotItem, { backgroundColor: ht.pageBg }, selectedSlotId === s.deliverySlotId && { backgroundColor: ht.primary, borderColor: ht.primary }]}
                       onPress={() => setSelectedSlotId(s.deliverySlotId)}
                     >
                        <Text style={[styles.slotItemText, { color: ht.text }, selectedSlotId === s.deliverySlotId && { color: ht.toolbarText }]}>
                          {s.deliverySlotName}
                        </Text>
                     </TouchableOpacity>
                   ))}
                </View>
             </View>
           )}
        </View>

        {previewData && (
          <View style={[styles.summaryCard, { backgroundColor: ht.surface }]}>
             <Text style={[styles.summaryTitle, { color: ht.textSecondary }]}>ORDER SUMMARY</Text>
             <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: ht.textSecondary }]}>Total Days</Text>
                <Text style={[styles.summaryVal, { color: ht.text }]}>{previewData?.response?.totalDays || '--'}</Text>
             </View>
             <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: ht.textSecondary }]}>End Date</Text>
                <Text style={[styles.summaryVal, { color: ht.text }]}>{endDate || '--'}</Text>
             </View>
             <View style={[styles.summaryRow, { marginTop: 10, borderTopWidth: 1, borderTopColor: ht.border, paddingTop: 10 }]}>
                <Text style={[styles.totalLabel, { color: ht.text }]}>Total Payable Amount</Text>
                <Text style={[styles.totalVal, { color: ht.primary }]}>₹{previewData?.response?.TOTALAMOUNT || '0.00'}</Text>
             </View>
          </View>
        )}
      </ScrollView>
      )}

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16), backgroundColor: ht.surface }]}>
         <View style={styles.footerInfo}>
            <Text style={[styles.footerPrice, { color: ht.primary }]}>₹{previewData?.response?.TOTALAMOUNT || '0.00'}</Text>
            <Text style={[styles.footerSub, { color: ht.textSecondary }]}>Final Amount</Text>
         </View>
         <TouchableOpacity 
           style={[styles.payBtn, { backgroundColor: ht.primary }, (!startDate || !selectedSlotId || !previewData) && { backgroundColor: '#ccc' }]} 
           disabled={!startDate || !selectedSlotId || !previewData}
           onPress={() => setPaymentModalVisible(true)}
         >
            <Text style={[styles.payBtnText, { color: ht.toolbarText }]}>PROCEED TO PAY</Text>
         </TouchableOpacity>
      </View>

      {/* Date Picker Modal */}
      <Modal visible={calendarVisible} transparent animationType="fade">
         <View style={styles.modalOverlay}>
            <View style={[styles.calCard, { backgroundColor: ht.surface }]}>
               <View style={[styles.calHeader, { backgroundColor: ht.primary }]}>
                  <TouchableOpacity onPress={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}><Ionicons name="chevron-back" size={24} color={ht.toolbarText} /></TouchableOpacity>
                  <Text style={[styles.calMonth, { color: ht.toolbarText }]}>{viewMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</Text>
                  <TouchableOpacity onPress={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}><Ionicons name="chevron-forward" size={24} color={ht.toolbarText} /></TouchableOpacity>
               </View>
               {renderCalendar()}
               <TouchableOpacity style={styles.calClose} onPress={() => setCalendarVisible(false)}>
                  <Text style={[styles.calCloseText, { color: ht.primary }]}>CLOSE</Text>
               </TouchableOpacity>
            </View>
         </View>
      </Modal>

      {/* Payment Modal */}
      <Modal visible={paymentModalVisible} transparent animationType="slide">
         <View style={styles.modalOverlay}>
            <View style={[styles.payCard, { backgroundColor: ht.surface }]}>
               <View style={styles.paymentHeader}>
                  <Text style={[styles.paymentTitle, { color: ht.text }]}>Payment Summary</Text>
                  <TouchableOpacity onPress={() => setPaymentModalVisible(false)}><Ionicons name="close" size={24} color={ht.text} /></TouchableOpacity>
               </View>
               
               <View style={styles.payRow}>
                  <Text style={[styles.payLabel, { color: ht.text }]}>Wallet Balance</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                     <Text style={[styles.payVal, { color: ht.primary }]}>₹{initialData?.response?.walletBalance || '0.00'}</Text>
                     <Switch value={useWallet} onValueChange={setUseWallet} trackColor={{ true: ht.primary }} style={{ marginLeft: 10 }} />
                  </View>
               </View>
               <View style={styles.payRow}>
                  <Text style={[styles.payLabel, { color: ht.text }]}>Cash Balance</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                     <Text style={[styles.payVal, { color: ht.primary }]}>₹{initialData?.response?.cashBalance || '0.00'}</Text>
                     <Switch value={useCash} onValueChange={setUseCash} trackColor={{ true: ht.primary }} style={{ marginLeft: 10 }} />
                  </View>
               </View>

               <View style={styles.payFinal}>
                  <Text style={[styles.payFinalLabel, { color: ht.text }]}>Total Amount to Pay</Text>
                  <Text style={[styles.payFinalVal, { color: ht.primary }]}>₹{previewData?.response?.TOTALAMOUNT || '0.00'}</Text>
               </View>

               <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: ht.primary }]} onPress={handleFinalSubmit}>
                  <Text style={[styles.confirmBtnText, { color: ht.toolbarText }]}>CONFIRM & SUBSCRIBE</Text>
               </TouchableOpacity>
            </View>
         </View>
      </Modal>

      {busy && <View style={styles.busyOverlay}><ActivityIndicator size="large" color="#fff" /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  scrollPad: { padding: 16, paddingBottom: 120 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pCard: { flexDirection: 'row', borderRadius: 16, padding: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, marginBottom: 20 },
  pCardImg: { width: 80, height: 80, borderRadius: 12, backgroundColor: '#f0f0f0' },
  pCardInfo: { flex: 1, marginLeft: 16, justifyContent: 'center' },
  pCardName: { fontSize: 18, fontWeight: '800', marginBottom: 6 },
  pCardPriceRow: { flexDirection: 'row', alignItems: 'center' },
  pCardPrice: { fontSize: 20, fontWeight: '900' },
  pCardMrp: { fontSize: 14, textDecorationLine: 'line-through', marginLeft: 8 },
  tabBar: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 20, elevation: 2 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 10 },
  tabText: { fontSize: 14, fontWeight: '700', color: '#666' },
  menuCard: { borderRadius: 16, padding: 12, elevation: 3, marginBottom: 20 },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  menuDay: { fontSize: 16, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepperVal: { fontSize: 20, fontWeight: '800', minWidth: 24, textAlign: 'center' },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-start', marginBottom: 20 },
  gridItem: { width: '18.5%', padding: 8, borderRadius: 12, alignItems: 'center', elevation: 2, borderWidth: 1, borderColor: '#eee' },
  gridDay: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  miniStepper: { alignItems: 'center', gap: 4 },
  miniVal: { fontSize: 15, fontWeight: '900' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 12 },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  changeLink: { fontSize: 13, fontWeight: '700' },
  addressCard: { flexDirection: 'row', borderRadius: 16, padding: 16, elevation: 2, alignItems: 'center', marginBottom: 20 },
  addressName: { fontSize: 15, fontWeight: '700' },
  addressText: { fontSize: 13, marginTop: 2 },
  optionsCard: { borderRadius: 16, padding: 4, elevation: 2, marginBottom: 20 },
  optionRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  optionIconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  optionLabel: { fontSize: 12, fontWeight: '600' },
  optionVal: { fontSize: 15, fontWeight: '700', marginTop: 1 },
  slotSection: { padding: 16 },
  slotTitle: { fontSize: 14, fontWeight: '700', marginBottom: 12 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotItem: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E0E0E0' },
  slotItemText: { fontSize: 13, fontWeight: '600' },
  summaryCard: { borderRadius: 16, padding: 16, elevation: 2, marginBottom: 20 },
  summaryTitle: { fontSize: 13, fontWeight: '800', marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  summaryLabel: { fontSize: 14 },
  summaryVal: { fontSize: 14, fontWeight: '700' },
  totalLabel: { fontSize: 16, fontWeight: '800' },
  totalVal: { fontSize: 18, fontWeight: '900' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#eee', elevation: 10 },
  footerInfo: { flex: 1 },
  footerPrice: { fontSize: 24, fontWeight: '900' },
  footerSub: { fontSize: 12, fontWeight: '600' },
  payBtn: { paddingHorizontal: 28, paddingVertical: 16, borderRadius: 14, elevation: 3 },
  payBtnText: { fontSize: 16, fontWeight: '900' },
  busyOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  calCard: { borderRadius: 20, width: '100%', overflow: 'hidden', elevation: 5 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  calMonth: { fontSize: 18, fontWeight: '700' },
  calGrid: { padding: 16, flexDirection: 'row', flexWrap: 'wrap' },
  calWeekDay: { width: '14.28%', textAlign: 'center', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  calDay: { width: '14.28%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  calDayText: { fontSize: 15, fontWeight: '600' },
  calClose: { padding: 16, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  calCloseText: { fontWeight: '800' },
  payCard: { borderRadius: 24, width: '100%', padding: 24, position: 'absolute', bottom: 0 },
  paymentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  paymentTitle: { fontSize: 20, fontWeight: '800' },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  payLabel: { fontSize: 15, fontWeight: '600' },
  payVal: { fontSize: 16, fontWeight: '800' },
  payFinal: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 24 },
  payFinalLabel: { fontSize: 18, fontWeight: '800' },
  payFinalVal: { fontSize: 22, fontWeight: '900' },
  confirmBtn: { width: '100%', padding: 18, borderRadius: 16, alignItems: 'center' },
  confirmBtnText: { fontSize: 18, fontWeight: '900' },
  addDateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 10, marginBottom: 12 },
  addDateBtnText: { marginLeft: 8, fontSize: 14, fontWeight: '700' },
});
