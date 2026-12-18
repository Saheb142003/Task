import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import DashboardScreen from '../screens/DashboardScreen';
import InventoryScreen from '../screens/InventoryScreen';
import CategoryListScreen from '../screens/CategoryListScreen';
import ProductStack from './ProductStack';
import { COLORS } from '../utils/theme';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          const iconMap = {
            DashboardTab: 'grid-outline',
            ProductsTab: 'cube-outline',
            InventoryTab: 'layers-outline',
            CategoriesTab: 'folder-outline',
          };
          return (
            <Ionicons
              name={iconMap[route.name] || 'ellipse-outline'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen
        name="ProductsTab"
        component={ProductStack}
        options={{ title: 'Products', headerShown: false }}
      />
      <Tab.Screen
        name="InventoryTab"
        component={InventoryScreen}
        options={{ title: 'Inventory' }}
      />
      <Tab.Screen
        name="CategoriesTab"
        component={CategoryListScreen}
        options={{ title: 'Categories' }}
      />
    </Tab.Navigator>
  );
}
