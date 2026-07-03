import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type PaymentStatusModalProps = {
  visible: boolean;
  success: boolean;
  title?: string;
  message: string;
  amount?: string;
  reference?: string;
  dateText: string;
  onDone: () => void;
};

export default function PaymentStatusModal({
  visible,
  success,
  title = 'PAYMENT STATUS',
  message,
  amount,
  reference,
  dateText,
  onDone,
}: PaymentStatusModalProps) {
  const panelBg = success ? '#38A800' : '#D32F2F';
  const doneTextColor = success ? '#2D8A00' : '#B71C1C';
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDone}>
      <View style={styles.overlay}>
        <View style={[styles.panel, { backgroundColor: panelBg }]}>
          <Text style={styles.title}>{title}</Text>
          <Ionicons
            name={success ? 'checkmark' : 'close'}
            size={84}
            color="#fff"
            style={styles.icon}
          />
          <Text style={styles.message}>{message}</Text>
          {reference ? <Text style={styles.reference}>{reference}</Text> : null}
          {amount ? <Text style={styles.amount}>₹ {amount}</Text> : null}
          <Text style={styles.date}>{dateText}</Text>
          <TouchableOpacity style={styles.doneBtn} onPress={onDone}>
            <Text style={[styles.doneText, { color: doneTextColor }]}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  panel: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 28,
    paddingTop: 26,
    paddingBottom: 24,
    minHeight: '52%',
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 44 / 2,
    fontWeight: '800',
    marginTop: 10,
  },
  icon: {
    marginTop: 26,
    marginBottom: 20,
  },
  message: {
    color: '#fff',
    fontSize: 21 / 1.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  reference: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
  },
  amount: {
    color: '#fff',
    fontSize: 58 / 2,
    fontWeight: '800',
    marginTop: 14,
  },
  date: {
    color: '#fff',
    fontSize: 18 / 1.2,
    marginTop: 18,
  },
  doneBtn: {
    marginTop: 24,
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    minHeight: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneText: {
    color: '#2D8A00',
    fontSize: 40 / 2,
    fontWeight: '700',
  },
});
