import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const TabDashboardScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Dashboard Tab</Text>
    </View>
  );
};

export default TabDashboardScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});