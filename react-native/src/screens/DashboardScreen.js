import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { inventoryService } from '../services/inventoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import { COLORS } from '../utils/theme';
import StatCard from '../components/StatCard';
import { StockBadge } from '../components/StockBadge';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [inventoryData, setInventoryData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDashboard = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setIsLoading(true);
      setErrorMessage('');
      const data = await inventoryService.getInventory();
      setInventoryData(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(true);
    }, [loadDashboard])
  );

  if (isLoading && !inventoryData) {
    return <LoadingView message="Loading dashboard..." />;
  }

  const summary = inventoryData?.summary || {};
  const recentProducts = (inventoryData?.products || []).slice(0, 4);
  const lowStockProducts = inventoryData?.lowStockProducts || [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => {
            setIsRefreshing(true);
            loadDashboard(false);
          }}
        />
      }
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>
            Hello, {user?.name || 'Alex Morgan'}
          </Text>
          <Text style={styles.subtitle}>Inventory & catalog overview</Text>
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={logout}
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        </TouchableOpacity>
      </View>

      {!!errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {/* KPI Cards */}
      <View style={styles.statsGrid}>
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          iconName="cube-outline"
          iconColor="#2563eb"
          iconBg="#eff6ff"
        />
        <StatCard
          title="Categories"
          value={summary.totalCategories ?? 0}
          iconName="folder-outline"
          iconColor="#16a34a"
          iconBg="#dcfce7"
        />
        <StatCard
          title="Inventory Items"
          value={summary.totalInventoryItems ?? 0}
          iconName="layers-outline"
          iconColor="#7c3aed"
          iconBg="#f5f3ff"
          subtitle={formatCurrency(summary.totalInventoryValue)}
        />
        <StatCard
          title="Low Stock"
          value={summary.lowStockCount ?? 0}
          iconName="alert-circle-outline"
          iconColor="#d97706"
          iconBg="#fef3c7"
          subtitle="5 units or fewer"
        />
      </View>

      {/* Recent Products */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Products</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ProductsTab')}>
            <Text style={styles.linkText}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentProducts.length === 0 ? (
          <EmptyState title="No products yet" />
        ) : (
          recentProducts.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.listRow}
              onPress={() =>
                navigation.navigate('ProductsTab', {
                  screen: 'ProductDetails',
                  params: { productId: item.id },
                })
              }
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.sku} · {formatCurrency(item.price)}
                </Text>
              </View>
              <StockBadge quantity={item.quantity} />
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Inventory Summary / Low Stock */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Low Stock Summary</Text>
          <TouchableOpacity onPress={() => navigation.navigate('InventoryTab')}>
            <Text style={styles.linkText}>Manage</Text>
          </TouchableOpacity>
        </View>

        {lowStockProducts.length === 0 ? (
          <EmptyState
            title="All stock levels healthy"
            description="No products are below the threshold."
            iconName="checkmark-circle-outline"
          />
        ) : (
          lowStockProducts.map((item) => (
            <View key={item.id} style={styles.listRow}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.sku} · {item.categoryName}
                </Text>
              </View>
              <StockBadge quantity={item.quantity} />
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 16,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 18,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  rowMeta: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
});
