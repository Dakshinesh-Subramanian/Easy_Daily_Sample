import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type PaymentOption = {
  id: string;
  label: string;
  description?: string;
};

type PaymentGatewayModalProps = {
  visible: boolean;
  title?: string;
  options: PaymentOption[];
  selectedId?: string;
  loading?: boolean;
  emptyText?: string;
  continueText?: string;
  showContinue?: boolean;
  onClose: () => void;
  onSelect: (option: PaymentOption) => void;
  onContinue?: () => void;
};

export default function PaymentGatewayModal({
  visible,
  title = 'Choose Payment Method',
  options,
  selectedId = '',
  loading = false,
  emptyText = 'No online gateways active.',
  continueText = 'CONTINUE',
  showContinue = true,
  onClose,
  onSelect,
  onContinue,
}: PaymentGatewayModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#F44336" />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {options.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>{emptyText}</Text>
              </View>
            ) : (
              options.map((option) => (
                <TouchableOpacity key={option.id} style={styles.optionRow} onPress={() => onSelect(option)}>
                  <Ionicons
                    name={selectedId === option.id ? 'radio-button-on' : 'radio-button-off'}
                    size={24}
                    color="#4CAF50"
                  />
                  <View style={styles.optionContent}>
                    <Text style={styles.optionLabel}>{option.label}</Text>
                    {option.description ? <Text style={styles.optionDesc}>{option.description}</Text> : null}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>

          {showContinue ? (
            <View style={styles.actions}>
              <TouchableOpacity style={[styles.actionBtn, styles.btnCancel]} onPress={onClose} disabled={loading}>
                <Text style={styles.btnCancelText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.btnContinue, (!selectedId || loading) ? styles.btnDisabled : null]}
                onPress={onContinue}
                disabled={!selectedId || loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnContinueText}>{continueText}</Text>}
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '80%',
    backgroundColor: '#F8F9F4',
    borderRadius: 18,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#222',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  body: {
    flexShrink: 1,
  },
  emptyWrap: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#555',
    fontSize: 14,
  },
  optionRow: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: '#D8D8D0',
    borderRadius: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  optionContent: {
    flex: 1,
    marginLeft: 12,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222',
  },
  optionDesc: {
    marginTop: 2,
    color: '#4d4d4d',
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnCancel: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  btnContinue: {
    backgroundColor: '#4CAF50',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnCancelText: {
    color: '#F44336',
    fontWeight: '800',
    fontSize: 15,
  },
  btnContinueText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
});
