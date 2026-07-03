import React, { useRef, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
const GREEN = '#28a745';

export default function PhonePeWebViewPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { url, body } = useLocalSearchParams<{ url: string; body: string }>();
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef<WebView>(null);

  // PhonePe requires a hidden form submission with base64 encoded body
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>PhonePe Payment</title>
      </head>
      <body>
        <form id="paymentForm" action="${url}" method="POST">
          <input type="hidden" name="request" value="${body}" />
        </form>
        <script>
          document.getElementById('paymentForm').submit();
        </script>
      </body>
    </html>
  `;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>PhonePe Payment</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <WebView
          ref={webViewRef}
          source={{ html }}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          style={{ flex: 1 }}
          onNavigationStateChange={(navState) => {
            console.log('[PhonePe] Nav State:', navState.url);
            if (navState.url.includes('payment_success')) {
              router.replace('/home');
            } else if (navState.url.includes('payment_fail')) {
              router.back();
            }
          }}
        />
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={GREEN} />
            <Text style={styles.loadingText}>Initializing secure payment...</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  content: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: { marginTop: 12, fontSize: 15, color: '#555', fontWeight: '600' },
});
