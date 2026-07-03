import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppTheme } from '@/models/homePageAPIModel/HomePageAPIModel';
import { apiService } from '@/services/apiService';
import appConfigService from '@/services/appConfigService';
import { launchRazorpay } from '@/services/paymentGatewayService';
import { resolveHomeTheme } from '@/utils/homeTheme';
import { getDeviceId } from '@/utils/sessionStorage';
import { useColorScheme } from '../hooks/useColorScheme';
import { useAuth } from './AuthContext';
import PaymentGatewayModal from './PaymentGatewayModal';
import PaymentStatusModal from './PaymentStatusModal';

// High Fidelity Screenshot Colors
const HEADER_GREEN = '#43A047'; // Vibrant Green matching the header
const SOFT_BLUE_GRAY = '#EEF4F8'; // Soft light blue-gray background behind the card
const CARD_BG = '#FFFFFF';
const BORDER_GREY = '#E0E0E0'; // Spreadsheet-style grid borders
const TEXT_DARK = '#111827';
const TEXT_SECONDARY = '#999999'; // Gray date text
const TEXT_BODY = '#333333'; // Description body
const DEEP_REDDISH_ORANGE = '#E64A19'; // Reddish Orange button
const RED_DEBIT = '#E53935';
const GREEN_CREDIT = '#43A047';

interface WalletScreenProps {
  showAddMoneyDialogOnMount?: boolean;
}

function rootOf(data: any): any {
  return data?.response ?? data?.data?.response ?? data?.data ?? data ?? {};
}

function textOf(...values: any[]): string {
  for (const v of values) {
    if (v != null && String(v).trim().length > 0) return String(v);
  }
  return '';
}

export const WalletScreen: React.FC<WalletScreenProps> = ({ showAddMoneyDialogOnMount = false }) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigation = useNavigation<any>();
  const scheme = (useColorScheme() ?? 'light') as 'light' | 'dark';
  const { authToken, userData } = useAuth();

  const userDataRef = useRef(userData);
  useEffect(() => {
    userDataRef.current = userData;
  }, [userData]);

  const [configTheme, setConfigTheme] = useState<AppTheme | null>(null);
  const ht = resolveHomeTheme(configTheme, scheme);

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [walletDetails, setWalletDetails] = useState<any>(null);
  const [myCashDetails, setMyCashDetails] = useState<any>(null);
  const [rewardDetails, setRewardDetails] = useState<any>(null);
  const [paymentGateways, setPaymentGateways] = useState<any[]>([]);

  // Config visibility states
  const [showMyCash, setShowMyCash] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // Modal states
  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [gatewayList, setGatewayList] = useState<any[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<any>(null);

  // Rewards states
  const [rewardConvertOpen, setRewardConvertOpen] = useState(false);
  const [convertPointsInput, setConvertPointsInput] = useState('');
  const [isConvertingRewards, setIsConvertingRewards] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSuccess, setStatusSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusAmount, setStatusAmount] = useState('');
  const [statusReference, setStatusReference] = useState('');
  const [statusDateText, setStatusDateText] = useState('');

  // Load theme configuration
  useEffect(() => {
    void (async () => {
      const theme = await appConfigService.getSelectedTheme();
      setConfigTheme(theme);
    })();
  }, []);

  const loadAllDetails = useCallback(async () => {
    if (!authToken) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      // 1. Fetch wallet balance & history
      const walletRes = await apiService.getWalletHistory(authToken);
      if (walletRes.success && walletRes.data) {
        setWalletDetails(walletRes.data.response ?? walletRes.data);
      }

      // 2. Fetch gateways list
      const gateways = await appConfigService.getPaymentGateways();
      if (Array.isArray(gateways)) {
        setPaymentGateways(gateways);
        const mapped = gateways.map((g) => ({
          id: String(g.id ?? g.paymentGatewayId ?? g.paymentGatewayName ?? '1'),
          label: String(g.paymentGatewayName ?? g.name ?? g.label ?? 'Gateway'),
          gateway: g,
        }));
        setGatewayList(mapped);
      }

      // 3. Fetch homepage details for dynamic tab flags
      const sessionId = (userDataRef.current as any)?.id ?? getDeviceId();
      const homeRes = await apiService.homePage({
        authToken,
        lat: '',
        lng: '',
        sessionId,
      });

      let showMyCashTab = false;
      let showRewardsTab = false;

      if (homeRes.success && homeRes.data) {
        showMyCashTab = homeRes.data.response?.myCashView ?? false;
        showRewardsTab = homeRes.data.response?.rewardView ?? false;
        setShowMyCash(showMyCashTab);
        setShowRewards(showRewardsTab);
      }

      // 4. Fetch my cash details if tab enabled
      if (showMyCashTab) {
        const cashRes = await apiService.getMyCashHistory(authToken);
        if (cashRes.success && cashRes.data) {
          setMyCashDetails(cashRes.data.response ?? cashRes.data);
        }
      }

      // 5. Fetch reward details if tab enabled
      if (showRewardsTab) {
        const rewardRes = await apiService.getRewardHistory(authToken);
        if (rewardRes.success && rewardRes.data) {
          setRewardDetails(rewardRes.data.response ?? rewardRes.data);
        }
      }
    } catch (err) {
      console.error('Error loading wallet system:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authToken]);

  useEffect(() => {
    setLoading(true);
    void loadAllDetails();
  }, [loadAllDetails]);

  // Handle dialog triggers on mount
  useEffect(() => {
    if (showAddMoneyDialogOnMount && !loading) {
      setAddMoneyOpen(true);
    }
  }, [showAddMoneyDialogOnMount, loading]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void loadAllDetails();
  }, [loadAllDetails]);

  // Dynamic tabs mapping
  const tabsList = useMemo(() => {
    const list = [{ id: 0, label: 'Wallet' }];
    if (showMyCash) {
      list.push({ id: 1, label: 'My Cash' });
    }
    if (showRewards) {
      list.push({ id: 2, label: 'Rewards' });
    }
    return list;
  }, [showMyCash, showRewards]);

  // Quick Chips
  const quickSelectChips = useMemo(() => {
    const defaultChips = ['500', '1000', '1500'];
    const slotString = walletDetails?.walletAmounSlot;
    if (typeof slotString === 'string' && slotString.trim().length > 0) {
      return slotString.split(',').map((x) => x.trim()).filter((x) => x.length > 0);
    }
    return defaultChips;
  }, [walletDetails]);

  // Date formatting helper: 2026-05-16 12:27:06 -> 16-05-2026
  const formatDate = (rawStr: string) => {
    if (!rawStr) return '—';
    try {
      const parts = rawStr.split(' ')[0].split('-');
      if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    } catch (e) {
      // fallback
    }
    return rawStr;
  };

  // Back Button Navigation
  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  // Reward points conversion submit
  const handleConvertRewards = async () => {
    const pointsNum = Number(convertPointsInput);
    const maxPoints = Number(rewardDetails?.rewardAmount ?? 0);

    if (isNaN(pointsNum) || pointsNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount of reward points.');
      return;
    }
    if (pointsNum > maxPoints) {
      Alert.alert('Error', `You only have ${maxPoints} reward points available.`);
      return;
    }

    setIsConvertingRewards(true);
    const res = await apiService.convertRewardPoints(authToken!, String(pointsNum));
    setIsConvertingRewards(false);

    if (res.success) {
      const msg = res.data?.response?.message || res.data?.message || 'Reward points successfully converted to wallet balance!';
      Alert.alert('Success', msg);
      setRewardConvertOpen(false);
      setConvertPointsInput('');
      void loadAllDetails();
    } else {
      Alert.alert('Conversion Failed', res.error || 'Unable to convert points. Please try again.');
    }
  };

  const mapGatewayRows = useCallback((gateways: any[]) => {
    const mapped = gateways.map((g) => ({
      id: String(g.id ?? g.paymentGatewayId ?? g.paymentGatewayName ?? '1'),
      label: String(g.paymentGatewayName ?? g.name ?? g.label ?? 'Gateway'),
      gateway: g,
    }));
    setPaymentGateways(gateways);
    setGatewayList(mapped);
    return mapped;
  }, []);

  const refreshGatewayOptionsFromAppVersion = useCallback(async () => {
    const appVersionRes = await apiService.getAppVersion();
    if (!appVersionRes.success || !appVersionRes.data) {
      return {
        success: false,
        error: appVersionRes.error || 'Unable to fetch app configuration.',
      };
    }

    const appRoot = rootOf(appVersionRes.data);
    if (appRoot && typeof appRoot === 'object') {
      await appConfigService.storeAppConfig(appRoot);
    }

    const liveGateways = Array.isArray(appRoot?.paymentGatewayList) ? appRoot.paymentGatewayList : [];
    const fallbackGateways = liveGateways.length > 0 ? liveGateways : await appConfigService.getPaymentGateways();
    const mapped = mapGatewayRows(Array.isArray(fallbackGateways) ? fallbackGateways : []);

    if (!mapped.length) {
      return { success: false, error: 'No online gateways active.' };
    }
    return { success: true };
  }, [mapGatewayRows]);

  // Add Money Flow initiation
  const handleProceedAddMoney = () => {
    const amt = Number(amountInput);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Error', 'Please enter a valid amount greater than ₹0.');
      return;
    }

    Alert.alert(
      'Confirm Payment',
      `Are you sure you want to add ₹${amountInput} to your wallet?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            setAddMoneyOpen(false);
            setIsSubmittingPayment(true);
            const gatewayRes = await refreshGatewayOptionsFromAppVersion();
            setIsSubmittingPayment(false);
            if (!gatewayRes.success) {
              Alert.alert('Payment', gatewayRes.error || 'Unable to load payment options.');
              return;
            }
            setGatewayOpen(true);
          },
        },
      ]
    );
  };

  const openPaymentStatus = useCallback((params: {
    success: boolean;
    message: string;
    amount?: string;
    reference?: string;
  }) => {
    setStatusSuccess(params.success);
    setStatusMessage(params.message);
    setStatusAmount(params.amount || '');
    setStatusReference(params.reference || '');
    setStatusDateText(new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }));
    setStatusOpen(true);
  }, []);

  const handleWalletPaymentResponse = useCallback((res: any) => {
    if (res.success) {
      const root = rootOf(res.data);
      setAmountInput('');
      setNoteInput('');
      openPaymentStatus({
        success: true,
        message: 'PAYMENT SUCCESSFUL',
        amount: amountInput,
        reference: textOf(root?.walletPaymentId, root?.paymentId, root?.orderId),
      });
      void loadAllDetails();
      return;
    }
    openPaymentStatus({
      success: false,
      message: res.error || 'Your wallet payment failed. Please try again',
      amount: amountInput,
    });
  }, [amountInput, loadAllDetails, openPaymentStatus]);

  const triggerWalletPaymentSuccess = useCallback(async (gatewayResponse: any, proceedRoot: any) => {
    const successBody = {
      orderId: textOf(
        gatewayResponse?.razorpay_order_id,
        proceedRoot?.orderId,
        proceedRoot?.order_id,
        proceedRoot?.razorpayOrderId,
      ),
      paymentId: textOf(gatewayResponse?.razorpay_payment_id, gatewayResponse?.paymentId),
      signature: textOf(gatewayResponse?.razorpay_signature, gatewayResponse?.signature),
    };
    return apiService.walletPaymentSuccess(authToken!, successBody);
  }, [authToken]);

  const triggerWalletPaymentFail = useCallback(async (reason?: any) => {
    console.log('[Wallet][Razorpay] fail reason', textOf(reason?.description, reason?.reason, reason?.message));
    return apiService.walletPaymentFail(authToken!);
  }, [authToken]);

  const startWalletRazorpayFlow = useCallback(async (proceedRes: any) => {
    const root = rootOf(proceedRes?.data);
    const result = await launchRazorpay(root);
    if (!result.ok) {
      await triggerWalletPaymentFail({ message: result.error });
      openPaymentStatus({
        success: false,
        message: result.error || 'Your wallet payment failed. Please try again',
        amount: amountInput,
      });
      return;
    }
    const cb = await triggerWalletPaymentSuccess(result.response, root);
    handleWalletPaymentResponse(cb.success ? cb : { success: true, data: { response: { message: 'Payment successful.' } } });
  }, [amountInput, handleWalletPaymentResponse, openPaymentStatus, triggerWalletPaymentFail, triggerWalletPaymentSuccess]);

  const openAddMoney = () => {
    setNoteInput('');
    const rawWallet = Number(String(walletDetails?.walletAmount ?? '0').replace(/[^\d.-]/g, ''));
    if (Number.isFinite(rawWallet) && rawWallet < 0) {
      setAmountInput(String(Math.abs(rawWallet)));
    } else {
      setAmountInput('');
    }
    setAddMoneyOpen(true);
  };

  // Select Payment Gateway Execution
  const handleSelectGateway = async (option: any) => {
    setGatewayOpen(false);
    setIsSubmittingPayment(true);
    setSelectedGateway(option);

    const isRazorpay = /razor/i.test(option.label);
    const isPhonePe = /phonepe/i.test(option.label);

    try {
      if (isRazorpay) {
        const res = await apiService.proceedAddMoney(authToken!, {
          walletAddAmount: amountInput,
          walletNote: noteInput || 'Add wallet money',
        });
        if (!res.success) {
          setIsSubmittingPayment(false);
          Alert.alert('Checkout Failed', res.error || 'Could not initiate Razorpay checkout.');
          return;
        }
        await startWalletRazorpayFlow(res);
        setIsSubmittingPayment(false);
      } else if (isPhonePe) {
        const res = await apiService.proceedPhonePe(authToken!, {
          walletAddAmount: amountInput,
          walletNote: noteInput || 'PhonePe payment',
        });
        setIsSubmittingPayment(false);

        if (res.success && res.data) {
          const root = res.data.response ?? res.data;
          if (root.deepLink || root.upiUrl) {
            await Linking.openURL(root.deepLink || root.upiUrl);
          } else if (root.redirectUrl && root.base64Body) {
            router.push({
              pathname: '/phonepe_webview',
              params: { url: root.redirectUrl, body: root.base64Body },
            });
          } else {
            Alert.alert('Payment Failed', 'Invalid PhonePe response.');
          }
        } else {
          Alert.alert('Checkout Failed', res.error || 'Could not initiate PhonePe checkout.');
        }
      } else {
        const res = await apiService.proceedPayOnline(authToken!, {
          walletAddAmount: amountInput,
          walletNote: noteInput || 'Gateway payment',
          paymentGatewayId: option.id,
        });
        setIsSubmittingPayment(false);

        if (res.success && res.data) {
          const redirect = res.data.response?.redirectUrl ?? res.data?.redirectUrl ?? res.data.response?.url ?? res.data?.url;
          if (redirect) {
            await Linking.openURL(redirect);
          } else {
            Alert.alert('Payment Processing', 'Online checkout initialized.');
          }
        } else {
          Alert.alert('Checkout Failed', res.error || 'Gateway payment failed.');
        }
      }
    } catch (err) {
      setIsSubmittingPayment(false);
      console.error('Add Money execution failed:', err);
      Alert.alert('Error', 'An unexpected checkout failure occurred.');
    }
  };

  // Row Renderer for Wallet History (Spreadsheet border cells matching screenshot)
  const renderWalletRow = ({ item }: { item: any }) => {
    const isCredit = item.type === 'CREDIT';
    const amount = Number(item.updateAmount ?? 0).toFixed(2);
    const formattedDate = formatDate(item.createdAt);

    return (
      <View style={styles.tableRow}>
        <View style={[styles.tdCell, styles.tdDateCell]}>
          <Text style={styles.tdDateText}>{formattedDate}</Text>
        </View>
        <View style={[styles.tdCell, styles.tdDescCell]}>
          <Text style={styles.tdDescText} numberOfLines={2}>
            {item.description ?? 'Transaction'}
          </Text>
        </View>
        <View style={[styles.tdCell, styles.tdAmtCell]}>
          <Text style={styles.tdAmtText}>₹ {amount}</Text>
        </View>
        <View style={[styles.tdCell, styles.tdSignCell]}>
          <Text style={[styles.tdSignText, { color: isCredit ? GREEN_CREDIT : RED_DEBIT }]}>
            {isCredit ? '+' : '-'}
          </Text>
        </View>
      </View>
    );
  };

  // Row Renderer for My Cash History (Spreadsheet borders)
  const renderMyCashRow = ({ item }: { item: any }) => {
    const isCredit = item.type === 'CREDIT';
    const amount = Number(item.updateAmount ?? 0).toFixed(2);
    const formattedDate = formatDate(item.createdAt);

    return (
      <View style={styles.tableRow}>
        <View style={[styles.tdCell, styles.tdDateCell]}>
          <Text style={styles.tdDateText}>{formattedDate}</Text>
        </View>
        <View style={[styles.tdCell, styles.tdDescCell]}>
          <Text style={styles.tdDescText} numberOfLines={2}>
            {item.description ?? 'Cash update'}
          </Text>
        </View>
        <View style={[styles.tdCell, styles.tdAmtCell]}>
          <Text style={styles.tdAmtText}>₹ {amount}</Text>
        </View>
        <View style={[styles.tdCell, styles.tdSignCell]}>
          <Text style={[styles.tdSignText, { color: isCredit ? GREEN_CREDIT : RED_DEBIT }]}>
            {isCredit ? '+' : '-'}
          </Text>
        </View>
      </View>
    );
  };

  // Row Renderer for Reward Points History
  const renderRewardRow = ({ item }: { item: any }) => {
    const isCredit = item.type === 'CREDIT';
    const points = item.rewardPoints ?? '0';
    const formattedDate = formatDate(item.createdAt);

    return (
      <View style={styles.tableRow}>
        <View style={[styles.tdCell, styles.tdDateCell]}>
          <Text style={styles.tdDateText}>{formattedDate}</Text>
        </View>
        <View style={[styles.tdCell, styles.tdDescCell]}>
          <Text style={styles.tdDescText} numberOfLines={2}>
            {item.description ?? 'Reward update'}
          </Text>
        </View>
        <View style={[styles.tdCell, styles.tdAmtCell]}>
          <Text style={styles.tdAmtText}>{points} pts</Text>
        </View>
        <View style={[styles.tdCell, styles.tdSignCell]}>
          <Text style={[styles.tdSignText, { color: isCredit ? GREEN_CREDIT : RED_DEBIT }]}>
            {isCredit ? '+' : '-'}
          </Text>
        </View>
      </View>
    );
  };

  // Formatting active values
  const walletAmount = walletDetails?.walletAmount ? Number(walletDetails.walletAmount).toFixed(2) : '0.00';
  const cashAmount = myCashDetails?.cashAmount ? Number(myCashDetails.cashAmount).toFixed(2) : '0.00';
  const rewardAmount = rewardDetails?.rewardAmount ? String(rewardDetails.rewardAmount) : '0';

  const walletHistoryList = Array.isArray(walletDetails?.walletHistory) ? walletDetails.walletHistory : [];
  const myCashHistoryList = Array.isArray(myCashDetails?.cashHistory) ? myCashDetails.cashHistory : [];
  const rewardHistoryList = Array.isArray(rewardDetails?.rewardHistory) ? rewardDetails.rewardHistory : [];

  const rewardPointsVal = Number(rewardAmount);

  return (
    <View style={{ flex: 1, backgroundColor: SOFT_BLUE_GRAY }}>
      <StatusBar barStyle="light-content" backgroundColor={HEADER_GREEN} translucent={false} />

      {/* Screen custom header (exact matching) */}
      <View style={[styles.header, { height: 56 + insets.top, paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wallet</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Segmented tab bar if my cash / rewards enabled */}
      {tabsList.length > 1 && (
        <View style={styles.tabBar}>
          {tabsList.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabItem, isActive ? { borderColor: HEADER_GREEN } : null]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    isActive ? { color: HEADER_GREEN, fontWeight: '800' } : { color: TEXT_SECONDARY },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {loading ? (
        <View style={[styles.loadingCenter, { backgroundColor: SOFT_BLUE_GRAY }]} />
      ) : (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={HEADER_GREEN} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Wallet balance primary card */}
        <View style={styles.card}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardLabel}>Wallet Balance</Text>
            <Text style={styles.cardBalance}>₹ {activeTab === 0 ? walletAmount : activeTab === 1 ? cashAmount : rewardAmount}</Text>
          </View>

          {activeTab === 0 && (
            <TouchableOpacity style={styles.addMoneyBtn} activeOpacity={0.9} onPress={openAddMoney}>
              <Text style={styles.addMoneyBtnLabel}>Add Money</Text>
              <Text style={styles.addMoneyPlus}>+</Text>
            </TouchableOpacity>
          )}

          {activeTab === 2 && rewardPointsVal > 100 && (
            <TouchableOpacity style={styles.addMoneyBtn} activeOpacity={0.9} onPress={() => setRewardConvertOpen(true)}>
              <Text style={styles.addMoneyBtnLabel}>Convert Points</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Section title (exact copy matching screenshot) */}
        <Text style={styles.summaryTitle}>Wallet Summary</Text>

        {/* Table layout with spreadsheet bordered grid */}
        <View style={styles.tableContainer}>
          {/* Header Row */}
          <View style={styles.tableHeaderRow}>
            <View style={[styles.thCell, styles.thDateCell]}>
              <Text style={styles.thText}>Date</Text>
            </View>
            <View style={[styles.thCell, styles.thDescCell]}>
              <Text style={styles.thText}>Description</Text>
            </View>
            <View style={[styles.thCell, styles.thAmtCell]}>
              <Text style={styles.thText}>Amount</Text>
            </View>
            <View style={[styles.thCell, styles.thSignCell]}>
              <Text style={styles.thText}>+/-</Text>
            </View>
          </View>

          {/* List Views */}
          {activeTab === 0 ? (
            walletHistoryList.length === 0 ? (
              <View style={styles.emptyTable}>
                <Ionicons name="wallet-outline" size={42} color={BORDER_GREY} />
                <Text style={styles.emptyTableText}>No wallet history available</Text>
              </View>
            ) : (
              walletHistoryList.map((item: any) => renderWalletRow({ item }))
            )
          ) : activeTab === 1 ? (
            myCashHistoryList.length === 0 ? (
              <View style={styles.emptyTable}>
                <MaterialCommunityIcons name="cash-multiple" size={42} color={BORDER_GREY} />
                <Text style={styles.emptyTableText}>No cash history available</Text>
              </View>
            ) : (
              myCashHistoryList.map((item: any) => renderMyCashRow({ item }))
            )
          ) : (
            rewardHistoryList.length === 0 ? (
              <View style={styles.emptyTable}>
                <MaterialCommunityIcons name="medal-outline" size={42} color={BORDER_GREY} />
                <Text style={styles.emptyTableText}>No rewards history available</Text>
              </View>
            ) : (
              rewardHistoryList.map((item: any) => renderRewardRow({ item }))
            )
          )}
        </View>
      </ScrollView>
      )}

      {/* Loading Overlay */}
      {isSubmittingPayment && (
        <View style={styles.busyOverlay}>
          <ActivityIndicator size="large" color={HEADER_GREEN} />
          <Text style={styles.busyText}>Executing Secure Payment Gateway...</Text>
        </View>
      )}

      {/* DIALOG 1: Add Money Inputs */}
      <Modal
        visible={addMoneyOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddMoneyOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContentPanel}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Money to Wallet</Text>
              <TouchableOpacity onPress={() => setAddMoneyOpen(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color={TEXT_DARK} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Enter Amount (₹)</Text>
              <TextInput
                style={[styles.numericInput, { borderColor: HEADER_GREEN }]}
                keyboardType="numeric"
                placeholder="0"
                value={amountInput}
                onChangeText={setAmountInput}
              />

              {/* Quick Select Chips */}
              <View style={styles.chipsContainer}>
                {quickSelectChips.map((chipVal) => (
                  <TouchableOpacity
                    key={chipVal}
                    style={styles.chipButton}
                    onPress={() => setAmountInput(chipVal)}
                  >
                    <Text style={styles.chipText}>+ ₹{chipVal}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Note (Optional)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="E.g. Daily Subscription Wallet Add"
                value={noteInput}
                onChangeText={setNoteInput}
              />

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: DEEP_REDDISH_ORANGE }]}
                activeOpacity={0.88}
                onPress={handleProceedAddMoney}
              >
                <Text style={styles.submitBtnText}>PROCEED TO PAY</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <PaymentGatewayModal
        visible={gatewayOpen}
        title="Choose Gateway option"
        options={gatewayList.map((row) => ({
          id: String(row.id),
          label: String(row.label),
          description: String(
            row?.gateway?.paymentGatewayDesc ??
            row?.gateway?.description ??
            ''
          ),
        }))}
        selectedId={selectedGateway?.id ? String(selectedGateway.id) : ''}
        showContinue={false}
        emptyText="No online gateways active."
        onClose={() => setGatewayOpen(false)}
        onSelect={(option) => {
          const selected = gatewayList.find((g) => String(g.id) === String(option.id)) || option;
          void handleSelectGateway(selected);
        }}
      />
      {/* DIALOG 3: Convert Rewards Points */}
      <Modal
        visible={rewardConvertOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRewardConvertOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContentPanel}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Convert Reward Points</Text>
              <TouchableOpacity onPress={() => setRewardConvertOpen(false)} hitSlop={12}>
                <Ionicons name="close" size={24} color={TEXT_DARK} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
              <View style={styles.infoBanner}>
                <Ionicons name="information-circle" size={20} color="#007bff" style={{ marginRight: 8 }} />
                <Text style={{ flex: 1, color: '#007bff', fontSize: 13, fontWeight: '600' }}>
                  Total Points Available: {rewardAmount}. Conversion adds funds directly to your primary wallet balance!
                </Text>
              </View>

              <Text style={styles.inputLabel}>Enter Points to Convert</Text>
              <TextInput
                style={[styles.numericInput, { borderColor: HEADER_GREEN }]}
                keyboardType="numeric"
                placeholder="0"
                value={convertPointsInput}
                onChangeText={setConvertPointsInput}
              />

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: GREEN_CREDIT }]}
                activeOpacity={0.88}
                onPress={handleConvertRewards}
                disabled={isConvertingRewards}
              >
                {isConvertingRewards ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>CONVERT NOW</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <PaymentStatusModal
        visible={statusOpen}
        success={statusSuccess}
        message={statusMessage}
        amount={statusAmount}
        reference={statusReference}
        dateText={statusDateText}
        onDone={() => setStatusOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: HEADER_GREEN,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    marginLeft: 12,
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: TEXT_DARK,
  },
  cardBalance: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 8,
  },
  addMoneyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DEEP_REDDISH_ORANGE,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  addMoneyBtnLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addMoneyPlus: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: BORDER_GREY,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderColor: 'transparent',
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: TEXT_DARK,
    textAlign: 'center',
    marginVertical: 16,
  },
  tableContainer: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: BORDER_GREY,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: HEADER_GREEN,
    height: 40,
  },
  thCell: {
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  thText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  thDateCell: {
    flex: 1.1,
  },
  thDescCell: {
    flex: 2.5,
    alignItems: 'center',
  },
  thAmtCell: {
    flex: 1.2,
  },
  thSignCell: {
    flex: 0.6,
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    minHeight: 48,
  },
  tdCell: {
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
    padding: 8,
    justifyContent: 'center',
  },
  tdDateCell: {
    flex: 1.1,
    alignItems: 'center',
  },
  tdDateText: {
    color: TEXT_SECONDARY,
    fontSize: 13,
  },
  tdDescCell: {
    flex: 2.5,
    alignItems: 'flex-start',
  },
  tdDescText: {
    color: TEXT_BODY,
    fontSize: 13,
    lineHeight: 16,
  },
  tdAmtCell: {
    flex: 1.2,
    alignItems: 'center',
  },
  tdAmtText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: 'bold',
  },
  tdSignCell: {
    flex: 0.6,
    alignItems: 'center',
  },
  tdSignText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyTable: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
  },
  emptyTableText: {
    marginTop: 8,
    fontSize: 13,
    color: TEXT_SECONDARY,
    fontWeight: '500',
  },
  busyOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  busyText: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContentPanel: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_DARK,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_BODY,
    marginTop: 16,
    marginBottom: 8,
  },
  numericInput: {
    borderWidth: 2,
    borderRadius: 12,
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingVertical: 10,
    textAlign: 'center',
    color: TEXT_DARK,
    backgroundColor: '#F9FAFB',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    justifyContent: 'center',
  },
  chipButton: {
    borderWidth: 1,
    borderColor: BORDER_GREY,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  textInput: {
    borderWidth: 1,
    borderColor: BORDER_GREY,
    borderRadius: 12,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: TEXT_DARK,
    backgroundColor: '#F9FAFB',
  },
  submitButton: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  gatewayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
  },
  gatewayText: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  simContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 24,
    alignSelf: 'center',
    width: '90%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  simHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: BORDER_GREY,
    paddingBottom: 16,
  },
  simTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  simSubtitle: {
    fontSize: 12,
    color: TEXT_BODY,
    fontWeight: '600',
    marginTop: 2,
  },
  simBody: {
    paddingVertical: 20,
  },
  simLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: TEXT_BODY,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 10,
  },
  simValue: {
    fontSize: 14,
    fontWeight: '700',
    color: TEXT_DARK,
    marginTop: 4,
    backgroundColor: '#F3F4F6',
    padding: 8,
    borderRadius: 8,
  },
  simAmountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 123, 255, 0.08)',
    padding: 14,
    borderRadius: 12,
    marginTop: 18,
  },
  simAmountLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  simAmountVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#007bff',
  },
  simWarning: {
    fontSize: 11,
    color: DEEP_REDDISH_ORANGE,
    fontWeight: '600',
    lineHeight: 15,
    marginTop: 16,
    textAlign: 'center',
  },
  simFooter: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderColor: BORDER_GREY,
    paddingTop: 16,
  },
  simBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  simBtnFail: {
    backgroundColor: RED_DEBIT,
  },
  simBtnSuccess: {
    backgroundColor: GREEN_CREDIT,
  },
  simBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 123, 255, 0.08)',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'center',
  },
});
