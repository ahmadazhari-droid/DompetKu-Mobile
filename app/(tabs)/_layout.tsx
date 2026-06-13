import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      headerShown: false, // Hilangkan header atas bawaan
      tabBarStyle: { display: 'none' } // HILANGKAN NAVBAR BAWAAN EXPO!
    }}>
      <Tabs.Screen name="index" />
    </Tabs>
  );
}