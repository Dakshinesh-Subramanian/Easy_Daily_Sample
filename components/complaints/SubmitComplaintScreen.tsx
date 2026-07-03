import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from '../../hooks/useColorScheme';
import { resolveHomeTheme } from '../../utils/homeTheme';
import { useStoredAppTheme } from '../HomePage';

interface SubmitComplaintScreenProps {
  category: string;
  subcategory: string;
  onBack: () => void;
  onSubmitSuccess: () => void;
  setDrawerHeaderTitle: (title: string) => void;
  setShowDrawerBackButton: (show: boolean) => void;
  setOnDrawerBackPress: (fn: (() => void) | null) => void;
}

export default function SubmitComplaintScreen({
  category,
  subcategory,
  onBack,
  onSubmitSuccess,
  setDrawerHeaderTitle,
  setShowDrawerBackButton,
  setOnDrawerBackPress,
}: SubmitComplaintScreenProps) {
  const scheme = useColorScheme() ?? 'light';
  const configTheme = useStoredAppTheme();

  useEffect(() => {
    setDrawerHeaderTitle(subcategory);
    setShowDrawerBackButton(true);
    setOnDrawerBackPress(() => onBack);
  }, [subcategory, onBack, setDrawerHeaderTitle, setShowDrawerBackButton, setOnDrawerBackPress]);

  const ht = resolveHomeTheme(configTheme, scheme);
  const headerBg = ht.primary || '#2E7D32';

  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission needed',
        fromCamera ? 'Camera access is required.' : 'Photo library access is required.'
      );
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.85, allowsEditing: true, aspect: [4, 3] })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.85, allowsEditing: true, aspect: [4, 3] });

    if (result.canceled || !result.assets?.[0]) return;
    setImageUri(result.assets[0].uri);
  };

  const handleSelectImageSource = () => {
    Alert.alert('Attach Image', 'Choose a source', [
      { text: 'Camera', onPress: () => void pickImage(true) },
      { text: 'Gallery', onPress: () => void pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSubmit = async () => {
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      Alert.alert('Error', 'Please enter a description for your complaint.');
      return;
    }

    setSubmitting(true);
    try {
      const stored = await AsyncStorage.getItem('@easydaily_complaints');
      const list = stored ? JSON.parse(stored) : [];

      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const dateStr = `${dd}-${mm}-${yyyy}`;

      const newTicket = {
        id: Date.now().toString(),
        category,
        subcategory,
        description: trimmedDesc,
        imageUri: imageUri || undefined,
        date: dateStr,
        status: 'unresolved',
      };

      list.push(newTicket);
      await AsyncStorage.setItem('@easydaily_complaints', JSON.stringify(list));

      Alert.alert('Success', 'Your complaint has been submitted successfully.', [
        { text: 'OK', onPress: onSubmitSuccess },
      ]);
    } catch (e) {
      console.error('Error submitting complaint:', e);
      Alert.alert('Error', 'Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: ht.pageBg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={[styles.cardTitle, { color: ht.text }]}>Submit Complaint</Text>

          {/* Description Input */}
          <Text style={[styles.fieldLabel, { color: ht.textSecondary }]}>Description / Details</Text>
          <TextInput
            style={[styles.textInput, { borderColor: ht.border, color: ht.text }]}
            multiline
            numberOfLines={5}
            placeholder="Write details of your complaint here..."
            placeholderTextColor={ht.textSecondary}
            value={description}
            onChangeText={setDescription}
          />

          {/* Image Picker */}
          <Text style={[styles.fieldLabel, { color: ht.textSecondary, marginTop: 16 }]}>
            Attach Image (Optional)
          </Text>

          {imageUri ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} />
              <TouchableOpacity
                style={styles.removeImageButton}
                activeOpacity={0.7}
                onPress={() => setImageUri(null)}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.imagePickerPlaceholder, { borderColor: ht.border }]}
              activeOpacity={0.7}
              onPress={handleSelectImageSource}
            >
              <Ionicons name="camera-outline" size={36} color={ht.textSecondary} />
              <Text style={[styles.imagePickerText, { color: ht.textSecondary }]}>
                Add Photo / Screenshot
              </Text>
            </TouchableOpacity>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: headerBg, opacity: submitting ? 0.7 : 1 },
            ]}
            activeOpacity={0.8}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'Submitting...' : 'Submit'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    paddingHorizontal: 8,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    maxWidth: '70%',
  },
  headerRightPlaceholder: {
    width: 40,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    fontSize: 16,
    textAlignVertical: 'top',
    height: 120,
  },
  imagePickerPlaceholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 6,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  imagePickerText: {
    marginTop: 8,
    fontSize: 14,
  },
  imagePreviewContainer: {
    position: 'relative',
    height: 140,
    borderRadius: 6,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    borderRadius: 6,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    elevation: 2,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
