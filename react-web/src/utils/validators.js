export function validateProductForm(values) {
  const errors = {};

  if (!values.name || !values.name.trim()) {
    errors.name = 'Product name is required.';
  }

  if (!values.sku || !values.sku.trim()) {
    errors.sku = 'SKU code is required.';
  }

  const parsedPrice = Number(values.price);
  if (values.price === '' || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
    errors.price = 'Price must be greater than zero.';
  }

  const parsedQuantity = Number(values.quantity);
  if (values.quantity === '' || Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
    errors.quantity = 'Quantity cannot be negative.';
  }

  return errors;
}

export function validateCategoryForm(values) {
  const errors = {};

  if (!values.name || !values.name.trim()) {
    errors.name = 'Category name is required.';
  }

  return errors;
}
