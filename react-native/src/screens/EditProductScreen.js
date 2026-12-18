import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { categoryService } from '../services/categoryService';
import { productService } from '../services/productService';
import { getApiErrorMessage } from '../services/apiClient';
import { PRODUCT_STATUS } from '../utils/constants';
import LoadingView from '../components/LoadingView';
import ProductForm from '../components/ProductForm';

export default function EditProductScreen({ route, navigation }) {
  const { product } = route.params;
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    categoryService
      .getAll()
      .then(setCategories)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  async function handleUpdate(values) {
    try {
      setIsSubmitting(true);
      await productService.update(product.id, values);
      Alert.alert('Success', 'Product updated successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <LoadingView message="Loading product..." />;

  return (
    <ProductForm
      initialValues={{
        name: product.name || '',
        sku: product.sku || '',
        categoryId: product.categoryId || categories[0]?.id || '',
        description: product.description || '',
        price: String(product.price ?? ''),
        quantity: String(product.quantity ?? '0'),
        imageUrl: product.imageUrl || '',
        status: product.status || PRODUCT_STATUS.ACTIVE,
      }}
      categories={categories}
      submitLabel="Save Changes"
      isSubmitting={isSubmitting}
      onSubmit={handleUpdate}
    />
  );
}
