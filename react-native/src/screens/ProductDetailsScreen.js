import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { productService } from '../services/productService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { COLORS } from '../utils/theme';
import { StatusBadge, StockBadge } from '../components/StockBadge';
import LoadingView from '../components/LoadingView';
import PrimaryButton from '../components/PrimaryButton';

export default function ProductDetailsScreen({ route, navigation }) {
  const { productId } = route.params;
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadDetails = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      const data = await productService.getById(productId);
      setProduct(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      loadDetails();
    }, [loadDetails])
  );

  function confirmDelete() {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product?.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);
              await productService.remove(productId);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', getApiErrorMessage(error));
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  if (isLoading) return <LoadingView message="Loading product details..." />;

  if (errorMessage || !product) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{errorMessage || 'Product not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Image source={{ uri: product.imageUrl }} style={styles.heroImage} />

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <StatusBadge status={product.status} />
          <StockBadge quantity={product.quantity} />
        </View>

        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.price}>{formatCurrency(product.price)}</Text>
        <Text style={styles.description}>
          {product.description || 'No description provided.'}
        </Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Product ID</Text>
            <Text style={styles.metaValue}>{product.id}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>SKU Code</Text>
            <Text style={styles.metaValue}>{product.sku}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Category</Text>
            <Text style={styles.metaValue}>{product.categoryName}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Available Stock</Text>
            <Text style={styles.metaValue}>{product.quantity} units</Text>
          </View>
          <View style={styles.metaItemFull}>
            <Text style={styles.metaLabel}>Last Updated</Text>
            <Text style={styles.metaValue}>
              {formatDateTime(product.updatedAt)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <PrimaryButton
          title="Edit Product"
          style={styles.actionBtn}
          onPress={() => navigation.navigate('EditProduct', { product })}
        />
        <PrimaryButton
          title="Delete"
          variant="danger"
          isLoading={isDeleting}
          style={styles.actionBtn}
          onPress={confirmDelete}
        />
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
    paddingBottom: 32,
  },
  errorContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 15,
  },
  heroImage: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
    marginBottom: 16,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
    gap: 12,
  },
  metaItem: {
    width: '47%',
  },
  metaItemFull: {
    width: '100%',
  },
  metaLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
