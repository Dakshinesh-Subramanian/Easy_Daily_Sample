import { Colors } from '@/constants/Colors';
import apiService from '@/services/apiService';
import { getDeviceId, setUserSession } from '@/utils/sessionStorage';
import { useRouter, usePathname } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View
} from 'react-native';
import { useAuth } from './AuthContext';

type DeliveryMode = string;
type DeliveryType = string;

export type SessionDraft = {
  deliveryMode: DeliveryMode;
  deliveryType: DeliveryType;
  deliveryDate?: string;
  deliverySlot?: string;
  pickupId?: string;
  pickShopName?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onSaved?: (session: any) => void;
};

export default function SessionModeSelectionModal({
  visible,
  onClose,
  onSaved,
}: Props) {
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];

  const { authToken, isGuest, userData } = useAuth();

  const [draft, setDraft] = useState<SessionDraft>({
    deliveryMode: 'DELIVERY',
    deliveryType: 'Schedule Cart',
  });

  const router = useRouter();
  const pathname = usePathname();
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [loadingModes, setLoadingModes] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const [deliveryOptions, setDeliveryOptions] = useState<any[]>([]);
  const [orderModes, setOrderModes] = useState<any[]>([]);
  const [pickupLocations, setPickupLocations] = useState<any[]>([]);
  const [pickupPickerOpen, setPickupPickerOpen] = useState(false);

  const canConfirm = useMemo(() => {
    if (String(draft.deliveryMode).toLowerCase() === 'pickup') {
      return !!draft.pickupId && draft.pickupId !== '0';
    }

    if (
      String(draft.deliveryType).toLowerCase().includes('single')
    ) {
      return !!draft.deliveryDate && !!draft.deliverySlot;
    }

    return true;
  }, [draft]);

  useEffect(() => {
    if (!visible) return;

    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    );

    return () => sub.remove();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    void (async () => {
      setInitializing(true);
      setLoadingModes(true);
      setError(null);

      const res = await apiService.getSessionModes({
        authToken: isGuest ? null : authToken,
      });

      setLoadingModes(false);

      if (!res.success || !res.data) {
        setError(res.error || 'Failed to load session modes.');
        setInitializing(false);
        return;
      }

      const resp =
        (res.data as any)?.response ?? (res.data as any);

      const d = resp?.deliveryOptionList ?? [];
      const o = resp?.productOrderModeList ?? [];
      const p = resp?.pickUpLocationList ?? [];

      const deliverySorted = (
        Array.isArray(d) ? [...d] : []
      ).sort((a, b) => {
        const an = String(
          a?.deliveryOptionName ?? '',
        ).toLowerCase();

        const bn = String(
          b?.deliveryOptionName ?? '',
        ).toLowerCase();

        const rank = (n: string) =>
          n === 'delivery' ? 0 : n === 'pickup' ? 1 : 2;

        return rank(an) - rank(bn);
      });

      const orderSorted = (
        Array.isArray(o) ? [...o] : []
      ).sort((a, b) => {
        const an = String(
          a?.productOrderModeCartLabel ??
          a?.productOrderModeName ??
          '',
        ).toLowerCase();

        const bn = String(
          b?.productOrderModeCartLabel ??
          b?.productOrderModeName ??
          '',
        ).toLowerCase();

        const rank = (n: string) =>
          n.includes('schedule') ? 0 : 1;

        return rank(an) - rank(bn);
      });

      setDeliveryOptions(deliverySorted);
      setOrderModes(orderSorted);
      setPickupLocations(Array.isArray(p) ? p : []);

      const firstDelivery =
        deliverySorted.find(
          (x) =>
            String(
              x?.deliveryOptionName ?? '',
            ).toLowerCase() === 'delivery',
        )?.deliveryOptionName ??
        (deliverySorted[0]?.deliveryOptionName ??
          'DELIVERY');

      const schedule =
        orderSorted.find((x) =>
          String(
            x?.productOrderModeCartLabel ??
            x?.productOrderModeName ??
            '',
          )
            .toLowerCase()
            .includes('schedule'),
        ) ?? orderSorted[0];

      const firstOrder =
        schedule?.productOrderModeName ??
        schedule?.name ??
        'Schedule Cart';

      setDraft((prev) => ({
        ...prev,
        deliveryMode: firstDelivery,
        deliveryType: firstOrder,
      }));

      setInitializing(false);
    })();
  }, [authToken, isGuest, visible]);

  const buildPayload = (): Record<string, any> => {
    const userId =
      (userData as any)?.id ??
      (userData as any)?.user?.id ??
      (userData as any)?.usersID ??
      '';

    const sessionId = getDeviceId();

    return {
      orderType: draft.deliveryMode,
      productCategoryId: '0',
      deliveryMode: draft.deliveryMode,
      deliverySlot: draft.deliverySlot ?? '',
      deliveryType: draft.deliveryType,
      deliverySlotName: draft.deliverySlot ?? '',
      pickupId: String(draft.pickupId ?? '0'),
      pickShopName: draft.pickShopName ?? '',
      deliveryDate: draft.deliveryDate ?? '',
      orderDate: draft.deliveryDate ?? '',
      userId: String(userId),
      sessionId: String(sessionId),
    };
  };

  const onConfirm = async () => {
    if (!canConfirm) {
      setError('Please complete required selections.');
      return;
    }

    setSaving(true);
    setError(null);

    const res = await apiService.saveUserSession({
      authToken: isGuest ? null : authToken,
      body: buildPayload(),
    });

    setSaving(false);

    if (!res.success || !res.data) {
      setError(res.error || 'Failed to save session.');
      return;
    }

    const sessionObj =
      (res.data as any)?.response ?? (res.data as any);

    await setUserSession(sessionObj);

    onSaved?.(sessionObj);

    onClose();
  };

  const onClear = async () => {
    setClearing(true);
    setError(null);

    const userId =
      (userData as any)?.id ??
      (userData as any)?.user?.id ??
      (userData as any)?.usersID ??
      null;

    const res = await apiService.clearSession({
      authToken: isGuest ? null : authToken,
      userId,
      sessionId: getDeviceId(),
    });

    setClearing(false);

    if (!res.success) {
      setError(res.error || 'Failed to clear session.');
      return;
    }

    await setUserSession(null);
    onSaved?.(null);
    onCancel();
  };

  const onCancel = () => {
    if (pathname.includes('productList')) {
      router.replace('/home');
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => { }}
    >
      <View style={styles.overlay}>
        {initializing ? (
          <View
            style={[
              styles.loaderContainer,
              { backgroundColor: colors.cardBackground },
            ]}
          >
            <ActivityIndicator
              size="large"
              color="#1a7f2e"
            />

            <Text
              style={{
                marginTop: 14,
                color: colors.text,
              }}
            >
              Loading delivery options...
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.cardBackground },
            ]}
          >
            <Text
              style={[
                styles.title,
                { color: colors.text },
              ]}
            >
              SELECT DELIVERY MODE
            </Text>

            <ScrollView
              style={{ maxHeight: 420 }}
              contentContainerStyle={{
                paddingBottom: 12,
              }}
            >
              {loadingModes ? (
                <ActivityIndicator
                  size="small"
                  color="#1a7f2e"
                />
              ) : (
                <View style={styles.rowWrap}>
                  {deliveryOptions.map((opt, idx) => {
                    const name = String(
                      opt?.deliveryOptionName ?? '',
                    );

                    const label = String(
                      opt?.productOrderModeCartLabel ??
                      name,
                    );

                    const active =
                      String(draft.deliveryMode) === name;

                    return (
                      <TouchableOpacity
                        key={`${name}-${idx}`}
                        onPress={() =>
                          setDraft((d) => ({
                            ...d,
                            deliveryMode: name,
                          }))
                        }
                        style={[
                          styles.modeChip,
                          active &&
                          styles.modeChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.modeChipText,
                            active &&
                            styles.modeChipTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <Text
                style={[
                  styles.sectionLabel,
                  { color: colors.textSecondary },
                ]}
              >
                SELECT ORDER TYPE
              </Text>

              {orderModes.map((m, idx) => {
                const name = String(
                  m?.productOrderModeName ?? '',
                );

                const label = String(
                  m?.productOrderModeCartLabel ??
                  name,
                );

                const desc = String(
                  m?.productOrderModeDescription ??
                  '',
                );

                const active =
                  String(draft.deliveryType) ===
                  name ||
                  String(draft.deliveryType) ===
                  label;

                return (
                  <TouchableOpacity
                    key={`${name}-${idx}`}
                    onPress={() =>
                      setDraft((d) => ({
                        ...d,
                        deliveryType: name || label,
                      }))
                    }
                    style={[
                      styles.orderTile,
                      active &&
                      styles.orderTileActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.orderTileTitle,
                        active &&
                        styles.orderTileTitleActive,
                      ]}
                    >
                      {label}
                    </Text>

                    {!!desc && (
                      <Text
                        style={[
                          styles.orderTileDesc,
                          active &&
                          styles.orderTileDescActive,
                        ]}
                      >
                        {desc}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}

              {!!error && (
                <Text
                  style={[
                    styles.error,
                    { color: colors.error },
                  ]}
                >
                  {error}
                </Text>
              )}
            </ScrollView>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: '#666' }]}
                onPress={onCancel}
              >
                <Text style={[styles.btnText, { color: '#fff' }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btn, { backgroundColor: '#d9342b' }]}
                disabled={clearing}
                onPress={onClear}
              >
                <Text style={[styles.btnText, { color: '#fff' }]}>Clear</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btn,
                  {
                    backgroundColor: '#f4c400',
                    opacity: canConfirm && !saving ? 1 : 0.6,
                  },
                ]}
                disabled={!canConfirm || saving}
                onPress={onConfirm}
              >
                <Text style={[styles.btnText, { color: '#fff' }]}>
                  {saving ? 'Saving...' : 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 16,
  },

  loaderContainer: {
    borderRadius: 16,
    paddingVertical: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sheet: {
    borderRadius: 16,
    padding: 16,
  },

  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },

  sectionLabel: {
    marginTop: 10,
    marginBottom: 6,
    fontSize: 12,
    fontWeight: '600',
  },

  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  modeChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#bbb',
    backgroundColor: '#f1f1f1',
  },

  modeChipActive: {
    backgroundColor: '#f4c400',
    borderColor: '#f4c400',
  },

  modeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#555',
  },

  modeChipTextActive: {
    color: '#111',
  },

  orderTile: {
    marginTop: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1a7f2e',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },

  orderTileActive: {
    backgroundColor: '#1a7f2e',
  },

  orderTileTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111',
  },

  orderTileTitleActive: {
    color: '#fff',
  },

  orderTileDesc: {
    marginTop: 2,
    fontSize: 11,
    color: '#666',
  },

  orderTileDescActive: {
    color: 'rgba(255,255,255,0.85)',
  },

  error: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '600',
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  btn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },

  btnText: {
    fontWeight: '700',
  },
});