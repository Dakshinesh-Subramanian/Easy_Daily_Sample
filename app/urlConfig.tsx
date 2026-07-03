import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import { UrlConfigManager } from '../utils/UrlConfigManager';

export default function UrlConfigScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme ?? 'light'];

  const servers = useMemo(() => UrlConfigManager.getPredefinedServers(), []);

  const initialUrl = servers[0] ?? UrlConfigManager.DEFAULT_BASE_URL;
  const [selectedUrl, setSelectedUrl] = useState<string>(initialUrl);
  // This field is displayed but disabled; it mirrors the selected server URL.
  const [customUrl, setCustomUrl] = useState<string>(initialUrl);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onContinue = async () => {
    setError(null);
    const candidate = (customUrl || selectedUrl).trim();

    if (!UrlConfigManager.isValidUrl(candidate)) {
      setError('Please enter a valid http/https URL.');
      return;
    }

    setSaving(true);
    try {
      await UrlConfigManager.setBaseUrl(candidate);
      await UrlConfigManager.markUrlConfigured(true);
      router.replace('/startup');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Welcome!</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Configure your server URL to get started
        </Text>

        <Text style={[styles.label, { color: colors.text }]}>Select Server:</Text>
        <TouchableOpacity
          style={[styles.select, { borderColor: colors.border, backgroundColor: colors.cardBackground }]}
          onPress={() => setPickerOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={{ color: colors.text }}>{UrlConfigManager.getServerName(selectedUrl)}</Text>
          <Text style={{ color: colors.textSecondary }}>▼</Text>
        </TouchableOpacity>

        <View style={styles.orRow}>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
          <Text style={{ color: colors.textSecondary, marginHorizontal: 12 }}>OR</Text>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>

        <Text style={[styles.label, { color: colors.text }]}>Enter Custom URL:</Text>
        <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.cardBackground }]}>
          <Text style={{ color: colors.tint, marginRight: 8 }}>🔗</Text>
          <TextInput
            value={customUrl}
            editable={false}
            placeholder={UrlConfigManager.DEFAULT_BASE_URL}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={[styles.input, { color: colors.text }]}
          />
        </View>

        {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#2E7D32', opacity: saving ? 0.7 : 1 }]}
          onPress={onContinue}
          disabled={saving}
        >
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Continue'}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setPickerOpen(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Server</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {servers.map((url) => {
                const active = url === selectedUrl;
                return (
                  <TouchableOpacity
                    key={url}
                    style={[styles.modalItem, active && { backgroundColor: colors.border }]}
                    onPress={() => {
                      setSelectedUrl(url);
                      // Selecting a server should also populate the custom URL field (editable).
                      setCustomUrl(url);
                      setPickerOpen(false);
                    }}
                  >
                    <Text style={{ color: colors.text, fontWeight: active ? '700' : '500' }}>
                      {UrlConfigManager.getServerName(url)}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{url}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  content: { paddingHorizontal: 24 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  select: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  line: { height: 1, flex: 1 },
  inputRow: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: { flex: 1, fontSize: 14 },
  button: { marginTop: 22, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '800', fontSize: 16 },
  error: { marginTop: 10, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 18 },
  modalCard: { borderRadius: 16, padding: 14 },
  modalTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  modalItem: { paddingVertical: 12, paddingHorizontal: 10, borderRadius: 12, marginBottom: 8 },
});

