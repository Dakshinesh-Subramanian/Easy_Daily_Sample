import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../components/AuthContext';
import { useLanguage } from '../../components/LanguageContext';
import { IconSymbol } from '../../components/ui/IconSymbol';
import { Colors } from '../../constants/Colors';
import { useColorScheme } from '../../hooks/useColorScheme';

const Settings: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const { userData, logout } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const handleLanguageSelect = (lang: 'en' | 'ta') => {
    setLanguage(lang);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>
      
      {/* User Information Section */}
      {userData && (
        <View style={[styles.section, { backgroundColor: colors.background }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>User Information</Text>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>{userData.name}</Text>
            <Text style={[styles.userEmail, { color: colors.text }]}>{userData.email}</Text>
          </View>
        </View>
      )}
      
      {/* Language Section */}
      <View style={[styles.section, { backgroundColor: colors.background }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Language</Text>
        <Text style={[styles.sectionDescription, { color: colors.text }]}>
          Choose your preferred language for the app
        </Text>
        
        <View style={styles.languageContainer}>
          <TouchableOpacity 
            style={[
              styles.languageButton, 
              { 
                borderColor: colors.text === '#000' ? '#e0e0e0' : '#444',
                backgroundColor: colors.background
              },
              language === 'en' && styles.languageButtonActive
            ]} 
            onPress={() => handleLanguageSelect('en')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.languageButtonText,
              { color: colors.text },
              language === 'en' && { color: colors.primary }
            ]}>
              English
            </Text>
            {language === 'en' && (
              <IconSymbol name="checkmark.circle.fill" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[
              styles.languageButton, 
              { 
                borderColor: colors.text === '#000' ? '#e0e0e0' : '#444',
                backgroundColor: colors.background
              },
              language === 'ta' && styles.languageButtonActive
            ]} 
            onPress={() => handleLanguageSelect('ta')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.languageButtonText,
              { color: colors.text },
              language === 'ta' && { color: colors.primary }
            ]}>
              தமிழ்
            </Text>
            {language === 'ta' && (
              <IconSymbol name="checkmark.circle.fill" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* App Information Section */}
      <View style={[styles.section, { backgroundColor: colors.background }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>App Information</Text>
        <View style={styles.infoItem}>
          <Text style={[styles.infoLabel, { color: colors.text }]}>Version</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>1.0.0</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={[styles.infoLabel, { color: colors.text }]}>Developer</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>EasyDaily Solutions</Text>
        </View>
      </View>

      {/* Logout Section */}
      <View style={[styles.section, { backgroundColor: colors.background }]}>
        <TouchableOpacity 
          style={[styles.logoutButton, { backgroundColor: colors.error }]}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <IconSymbol name="rectangle.portrait.and.arrow.right" size={20} color="#ffffff" />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  section: {
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
  userInfo: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  languageContainer: {
    gap: 12,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 2,
  },
  languageButtonActive: {
    borderColor: '#004c73',
    backgroundColor: '#f0f8f0',
  },
  languageButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default Settings; 