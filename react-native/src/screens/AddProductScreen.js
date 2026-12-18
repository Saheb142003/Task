import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { categoryService } from '../services/categoryService';
import { productService } from '../services/productService';
import { getApiErrorMessage } from '../services/apiClient';
import { PRODUCT_STATUS } from '../utils/constants';
import LoadingView from '../components/LoadingView';
import ProductForm from '../components/ProductForm';

export default function AddProductScreen({ navigation }) {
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

  async function handleCreate(values) {
    try {
      setIsSubmitting(true);
      await productService.create(values);
      Alert.alert('Success', 'Product created successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <LoadingView message="Preparing form..." />;

  return (
    <ProductForm
      initialValues={{
        name: '',
        sku: '',
        categoryId: categories[0]?.id || '',
        description: '',
        price: '',
        quantity: '0',
        imageUrl: '',
        status: PRODUCT_STATUS.ACTIVE,
      }}
      categories={categories}
      submitLabel="Create Product"
      isSubmitting={isSubmitting}
      onSubmit={handleCreate}
    />
  );
}
