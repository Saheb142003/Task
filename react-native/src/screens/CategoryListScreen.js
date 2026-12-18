import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { categoryService } from '../services/categoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useDebounce } from '../hooks/useDebounce';
import { validateCategoryForm } from '../utils/validators';
import { PRODUCT_STATUS } from '../utils/constants';
import { COLORS } from '../utils/theme';
import CategoryCard from '../components/CategoryCard';
import CustomInput from '../components/CustomInput';
import PrimaryButton from '../components/PrimaryButton';
import LoadingView from '../components/LoadingView';
import EmptyState from '../components/EmptyState';

const EMPTY_CATEGORY = {
  name: '',
  description: '',
  status: PRODUCT_STATUS.ACTIVE,
};

export default function CategoryListScreen() {
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_CATEGORY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 800);

  const loadCategories = useCallback(
    async (showSpinner = true) => {
      try {
        if (showSpinner) setIsLoading(true);
        const data = await categoryService.getAll({ search: debouncedSearch });
        setCategories(data);
      } catch (error) {
        Alert.alert('Error', getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [debouncedSearch]
  );

  useFocusEffect(
    useCallback(() => {
      loadCategories(true);
    }, [loadCategories])
  );

  function openAddModal() {
    setEditingCategory(null);
    setFormValues(EMPTY_CATEGORY);
    setFieldErrors({});
    setModalVisible(true);
  }

  function openEditModal(category) {
    setEditingCategory(category);
    setFormValues({
      name: category.name || '',
      description: category.description || '',
      status: category.status || PRODUCT_STATUS.ACTIVE,
    });
    setFieldErrors({});
    setModalVisible(true);
  }

  async function handleSave() {
    const errors = validateCategoryForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setIsSaving(true);
      if (editingCategory) {
        await categoryService.update(editingCategory.id, formValues);
      } else {
        await categoryService.create(formValues);
      }
      setModalVisible(false);
      loadCategories(false);
    } catch (error) {
      Alert.alert('Error', getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDelete(category) {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${category.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await categoryService.remove(category.id);
              loadCategories(false);
            } catch (error) {
              Alert.alert('Error', getApiErrorMessage(error));
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search categories..."
          placeholderTextColor={COLORS.muted}
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {isLoading && categories.length === 0 ? (
        <LoadingView message="Loading categories..." />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshing={isRefreshing}
          onRefresh={() => {
            setIsRefreshing(true);
            loadCategories(false);
          }}
          ListEmptyComponent={
            <EmptyState
              title="No categories found"
              description="Tap + to create a new product category."
              iconName="folder-open-outline"
            />
          }
          renderItem={({ item }) => (
            <CategoryCard
              category={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => confirmDelete(item)}
            />
          )}
        />
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.fab}
        onPress={openAddModal}
        accessibilityLabel="Add new category"
      >
        <Ionicons name="add" size={26} color="#ffffff" />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </Text>

            <CustomInput
              label="Category Name *"
              value={formValues.name}
              onChangeText={(text) => {
                setFormValues((prev) => ({ ...prev, name: text }));
                setFieldErrors({});
              }}
              error={fieldErrors.name}
              placeholder="e.g. Electronics"
            />

            <CustomInput
              label="Description"
              value={formValues.description}
              onChangeText={(text) =>
                setFormValues((prev) => ({ ...prev, description: text }))
              }
              multiline
              placeholder="Optional description..."
            />

            <View style={styles.statusRow}>
              {[PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.INACTIVE].map((status) => {
                const isSelected = formValues.status === status;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusChip,
                      isSelected && styles.statusChipSelected,
                    ]}
                    onPress={() =>
                      setFormValues((prev) => ({ ...prev, status }))
                    }
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isSelected && styles.statusTextSelected,
                      ]}
                    >
                      {status}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <PrimaryButton
                title="Cancel"
                variant="secondary"
                style={styles.flexBtn}
                onPress={() => setModalVisible(false)}
              />
              <PrimaryButton
                title="Save"
                isLoading={isSaving}
                style={styles.flexBtn}
                onPress={handleSave}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 14,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  statusTextSelected: {
    color: '#ffffff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
});
