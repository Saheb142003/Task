import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { inventoryService } from '../services/inventoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatDateTime } from '../utils/formatters';
import { COLORS } from '../utils/theme';
import { StockBadge } from '../components/StockBadge';
import CustomInput from '../components/CustomInput';
import PrimaryButton from '../components/PrimaryButton';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';

export default function InventoryScreen() {
  const [inventoryData, setInventoryData] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantityInput, setQuantityInput] = useState('1');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);

  const loadInventory = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setIsLoading(true);
      const data = await inventoryService.getInventory();
      setInventoryData(data);
      if (data.products?.length > 0) {
        setSelectedProductId((prev) => prev || data.products[0].id);
      }
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadInventory(true);
    }, [loadInventory])
  );

  const selectedProduct = useMemo(() => {
    return (inventoryData?.products || []).find(
      (item) => item.id === selectedProductId
    );
  }, [inventoryData, selectedProductId]);

  async function handleAdjustStock(type) {
    const qty = Number(quantityInput);
    if (!selectedProductId) {
      Alert.alert('Validation', 'Please select a product first.');
      return;
    }
    if (Number.isNaN(qty) || qty <= 0) {
      Alert.alert('Validation', 'Adjustment quantity must be greater than zero.');
      return;
    }

    try {
      setIsAdjusting(true);
      await inventoryService.adjustStock({
        productId: selectedProductId,
        type,
        quantity: qty,
        reason,
      });

      Alert.alert(
        'Stock Updated',
        type === 'ADD'
          ? `Added ${qty} units to ${selectedProduct?.name}.`
          : `Reduced ${qty} units from ${selectedProduct?.name}.`
      );
      setQuantityInput('1');
      setReason('');
      await loadInventory(false);
    } catch (error) {
      Alert.alert('Adjustment Failed', getApiErrorMessage(error));
    } finally {
      setIsAdjusting(false);
    }
  }

  if (isLoading && !inventoryData) {
    return <LoadingView message="Loading inventory..." />;
  }

  const products = inventoryData?.products || [];
  const lowStockProducts = inventoryData?.lowStockProducts || [];
  const movements = inventoryData?.movements || [];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.container}
      data={movements}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshing={isRefreshing}
      onRefresh={() => {
        setIsRefreshing(true);
        loadInventory(false);
      }}
      ListHeaderComponent={
        <View>
          {/* Low Stock Strip */}
          <Text style={styles.sectionHeading}>
            Low Stock Alerts ({lowStockProducts.length})
          </Text>
          {lowStockProducts.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.mutedText}>All products have healthy stock.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.lowStockRow}
            >
              {lowStockProducts.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.lowStockCard}
                  onPress={() => setSelectedProductId(item.id)}
                >
                  <Text style={styles.lowStockName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.lowStockSku}>{item.sku}</Text>
                  <StockBadge quantity={item.quantity} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Stock Adjustment Form */}
          <View style={[styles.card, { marginTop: 16 }]}>
            <Text style={styles.cardTitle}>Adjust Stock</Text>

            <Text style={styles.label}>Select Product</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.productChips}
            >
              {products.map((item) => {
                const isSelected = item.id === selectedProductId;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setSelectedProductId(item.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {selectedProduct && (
              <View style={styles.selectedInfo}>
                <View>
                  <Text style={styles.metaLabel}>SKU Code</Text>
                  <Text style={styles.metaValue}>{selectedProduct.sku}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.metaLabel}>Available Stock</Text>
                  <StockBadge quantity={selectedProduct.quantity} />
                </View>
              </View>
            )}

            <CustomInput
              label="Quantity"
              value={quantityInput}
              onChangeText={setQuantityInput}
              keyboardType="number-pad"
              placeholder="1"
            />

            <CustomInput
              label="Reason (optional)"
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Restock or damaged item"
            />

            <View style={styles.btnRow}>
              <PrimaryButton
                title="+ Add Stock"
                isLoading={isAdjusting}
                style={styles.flexBtn}
                onPress={() => handleAdjustStock('ADD')}
              />
              <PrimaryButton
                title="- Reduce Stock"
                variant="danger"
                isLoading={isAdjusting}
                style={styles.flexBtn}
                onPress={() => handleAdjustStock('REDUCE')}
              />
            </View>
          </View>

          <Text style={[styles.sectionHeading, { marginTop: 18 }]}>
            Stock Movement History
          </Text>
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          title="No movements recorded"
          description="Stock additions and reductions will appear here."
        />
      }
      renderItem={({ item }) => (
        <View style={styles.movementCard}>
          <View style={styles.movementTop}>
            <Text style={styles.movementTitle} numberOfLines={1}>
              {item.productName}
            </Text>
            <Text
              style={[
                styles.movementDelta,
                {
                  color: item.type === 'ADD' ? COLORS.success : COLORS.warning,
                },
              ]}
            >
              {item.type === 'ADD' ? `+${item.quantity}` : `-${item.quantity}`}
            </Text>
          </View>
          <Text style={styles.movementMeta}>
            {item.sku} · {item.previousStock} → {item.newStock} units
          </Text>
          <Text style={styles.movementReason}>{item.reason}</Text>
          <Text style={styles.movementTime}>{formatDateTime(item.timestamp)}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  lowStockRow: {
    gap: 10,
  },
  lowStockCard: {
    width: 175,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  lowStockName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  lowStockSku: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  productChips: {
    gap: 8,
    paddingBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  chipTextSelected: {
    color: '#ffffff',
  },
  selectedInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  metaLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  mutedText: {
    color: COLORS.muted,
    fontSize: 13,
  },
  movementCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  movementTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  movementTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  movementDelta: {
    fontSize: 15,
    fontWeight: '700',
  },
  movementMeta: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 3,
  },
  movementReason: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 4,
  },
  movementTime: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
});
