import React from 'react';
import { Tabs } from 'expo-router';
import { Flame, Dumbbell, Settings } from 'lucide-react-native';
import { Platform, View } from 'react-native';

function TabBarIcon({ icon: Icon, color, focused }) {
  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        width: 48,
        height: 30,
        borderRadius: 15,
        backgroundColor: focused ? 'rgba(255, 90, 31, 0.14)' : 'transparent',
      }}
    >
      <Icon size={20} color={focused ? '#FF5A1F' : color} strokeWidth={focused ? 2.4 : 1.75} />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0D0D10',
          borderTopColor: 'rgba(255, 255, 255, 0.07)',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 66,
          paddingBottom: Platform.OS === 'ios' ? 26 : 10,
          paddingTop: 8,
          elevation: 0,
        },
        tabBarActiveTintColor: '#FAFAFA',
        tabBarInactiveTintColor: '#52525B',
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarIcon: ({ color, focused }) => <TabBarIcon icon={Flame} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: 'Train',
          tabBarIcon: ({ color, focused }) => <TabBarIcon icon={Dumbbell} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => <TabBarIcon icon={Settings} color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
