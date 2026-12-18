import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { PRODUCT_STATUS } from '../utils/constants';
import { validateProductForm } from '../utils/validators';
import { COLORS } from '../utils/theme';
import CustomInput from './CustomInput';
import PrimaryButton from './PrimaryButton';

export default function ProductForm({
  initialValues,
  categories,
  submitLabel,
  isSubmitting,
  onSubmit,
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  function updateField(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function handleSave() {
    const validationErrors = validateProductForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSubmit(values);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <CustomInput
          label="Product Name *"
          value={values.name}
          onChangeText={(text) => updateField('name', text)}
          placeholder="e.g. UltraSharp 27 Monitor"
          error={errors.name}
        />

        <CustomInput
          label="SKU Code *"
          value={values.sku}
          onChangeText={(text) => updateField('sku', text)}
          autoCapitalize="characters"
          placeholder="e.g. ELEC-1005"
          error={errors.sku}
        />

        <Text style={styles.sectionLabel}>Category</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {categories.map((cat) => {
            const isSelected = values.categoryId === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => updateField('categoryId', cat.id)}
              >
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.chipTextSelected,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.row}>
          <View style={styles.half}>
            <CustomInput
              label="Price (USD) *"
              value={values.price}
              onChangeText={(text) => updateField('price', text)}
              keyboardType="decimal-pad"
              placeholder="0.00"
              error={errors.price}
            />
          </View>
          <View style={styles.half}>
            <CustomInput
              label="Quantity *"
              value={values.quantity}
              onChangeText={(text) => updateField('quantity', text)}
              keyboardType="number-pad"
              placeholder="0"
              error={errors.quantity}
            />
          </View>
        </View>

        <CustomInput
          label="Product Image URL"
          value={values.imageUrl}
          onChangeText={(text) => updateField('imageUrl', text)}
          autoCapitalize="none"
          placeholder="https://images.unsplash.com/..."
        />

        <CustomInput
          label="Description"
          value={values.description}
          onChangeText={(text) => updateField('description', text)}
          multiline
          placeholder="Brief product details..."
        />

        <Text style={styles.sectionLabel}>Product Status</Text>
        <View style={styles.statusRow}>
          {[PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.INACTIVE].map((status) => {
            const isSelected = values.status === status;
            return (
              <TouchableOpacity
                key={status}
                style={[styles.statusBtn, isSelected && styles.chipSelected]}
                onPress={() => updateField('status', status)}
              >
                <Text
                  style={[
                    styles.chipText,
                    isSelected && styles.chipTextSelected,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <PrimaryButton
          title={submitLabel}
          isLoading={isSubmitting}
          onPress={handleSave}
          style={styles.submitBtn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  chipRow: {
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  submitBtn: {
    marginTop: 6,
  },
});
