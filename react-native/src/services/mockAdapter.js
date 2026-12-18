import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_STOCK_MOVEMENTS,
} from './mockData';

const STORAGE_KEY = 'inventory_pro_rn_mock_db_v1';
const LOW_STOCK_THRESHOLD = 5;

// Small delay so loading indicators and async flows behave like a real API
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadDatabase() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Fall back to default seed data if AsyncStorage read fails
  }

  const initialData = {
    categories: [...INITIAL_CATEGORIES],
    products: [...INITIAL_PRODUCTS],
    movements: [...INITIAL_STOCK_MOVEMENTS],
  };

  await saveDatabase(initialData);
  return initialData;
}

async function saveDatabase(database) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(database));
  } catch {
    // Ignore storage write errors
  }
}

function buildApiError(status, message, config) {
  const error = new Error(message);
  error.response = {
    status,
    data: { message },
    config,
  };
  error.isAxiosError = true;
  return error;
}

function buildResponse(data, status = 200, config = {}) {
  return {
    data,
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: {},
    config,
  };
}

function parseRequestBody(rawData) {
  if (!rawData) return {};

  if (typeof rawData === 'string') {
    try {
      return JSON.parse(rawData);
    } catch {
      return {};
    }
  }

  return rawData;
}

function parseQueryParams(queryString, configParams) {
  const result = {};

  if (queryString) {
    queryString.split('&').forEach((pair) => {
      if (!pair) return;
      const [rawKey, rawValue = ''] = pair.split('=');
      const key = decodeURIComponent(rawKey);
      result[key] = decodeURIComponent(rawValue.replace(/\+/g, ' '));
    });
  }

  if (configParams) {
    Object.entries(configParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        result[key] = String(value);
      }
    });
  }

  return result;
}

export async function mockAxiosAdapter(config) {
  await wait();

  const method = (config.method || 'get').toUpperCase();
  const fullUrl = config.url || '';
  const [rawPath, queryString] = fullUrl.split('?');
  const endpointPath = rawPath.replace(/^\/api/, '');

  const queryParams = parseQueryParams(queryString, config.params);

  const payload = parseRequestBody(config.data);
  const database = await loadDatabase();

  // --- Authentication ---
  if (method === 'POST' && endpointPath === '/auth/login') {
    const { email, password } = payload;

    if (!email || !password) {
      throw buildApiError(400, 'Please enter both email and password.', config);
    }

    return buildResponse(
      {
        token: 'mock-jwt-token-' + Date.now(),
        user: {
          id: 'USR-001',
          name: 'Alex Morgan',
          email,
          role: 'Inventory Manager',
        },
      },
      200,
      config
    );
  }

  // --- Products: List with optional search, category, and status filters ---
  if (method === 'GET' && endpointPath === '/products') {
    const searchTerm = (queryParams.search || '').trim().toLowerCase();
    const categoryFilter = (queryParams.category || '').trim();
    const statusFilter = (queryParams.status || '').trim();

    let filteredProducts = [...database.products];

    if (searchTerm) {
      filteredProducts = filteredProducts.filter(
        (product) =>
          product.name.toLowerCase().includes(searchTerm) ||
          product.sku.toLowerCase().includes(searchTerm)
      );
    }

    if (categoryFilter && categoryFilter !== 'ALL') {
      filteredProducts = filteredProducts.filter(
        (product) =>
          product.categoryId === categoryFilter ||
          product.categoryName === categoryFilter
      );
    }

    if (statusFilter && statusFilter !== 'ALL') {
      filteredProducts = filteredProducts.filter(
        (product) => product.status === statusFilter
      );
    }

    return buildResponse(filteredProducts, 200, config);
  }

  // --- Products: Single item lookup ---
  const productIdMatch = endpointPath.match(/^\/products\/([^/]+)$/);

  if (method === 'GET' && productIdMatch) {
    const productId = productIdMatch[1];
    const foundProduct = database.products.find((item) => item.id === productId);

    if (!foundProduct) {
      throw buildApiError(404, 'Product not found.', config);
    }

    return buildResponse(foundProduct, 200, config);
  }

  // --- Products: Create ---
  if (method === 'POST' && endpointPath === '/products') {
    const productName = (payload.name || '').trim();
    const skuCode = (payload.sku || '').trim().toUpperCase();
    const unitPrice = Number(payload.price);
    const stockQuantity = Number(payload.quantity ?? 0);

    if (!productName || !skuCode) {
      throw buildApiError(400, 'Product name and SKU are mandatory.', config);
    }

    const isDuplicateSku = database.products.some(
      (item) => item.sku.toUpperCase() === skuCode
    );
    if (isDuplicateSku) {
      throw buildApiError(409, `SKU "${skuCode}" already exists.`, config);
    }

    if (Number.isNaN(unitPrice) || unitPrice <= 0) {
      throw buildApiError(400, 'Price must be greater than zero.', config);
    }

    if (Number.isNaN(stockQuantity) || stockQuantity < 0) {
      throw buildApiError(400, 'Quantity cannot be negative.', config);
    }

    const matchedCategory = database.categories.find(
      (cat) => cat.id === payload.categoryId || cat.name === payload.categoryName
    );
    const timestamp = new Date().toISOString();

    const createdProduct = {
      id: `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
      name: productName,
      sku: skuCode,
      categoryId: matchedCategory ? matchedCategory.id : payload.categoryId || '',
      categoryName: matchedCategory
        ? matchedCategory.name
        : payload.categoryName || 'Uncategorized',
      description: (payload.description || '').trim(),
      price: unitPrice,
      quantity: stockQuantity,
      imageUrl:
        (payload.imageUrl || '').trim() ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80',
      status: payload.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    database.products.unshift(createdProduct);
    await saveDatabase(database);

    return buildResponse(createdProduct, 201, config);
  }

  // --- Products: Update ---
  if (method === 'PUT' && productIdMatch) {
    const productId = productIdMatch[1];
    const productIndex = database.products.findIndex((item) => item.id === productId);

    if (productIndex === -1) {
      throw buildApiError(404, 'Product not found.', config);
    }

    const existingProduct = database.products[productIndex];
    const productName = (payload.name ?? existingProduct.name).trim();
    const skuCode = (payload.sku ?? existingProduct.sku).trim().toUpperCase();
    const unitPrice = Number(payload.price ?? existingProduct.price);
    const stockQuantity = Number(payload.quantity ?? existingProduct.quantity);

    if (!productName || !skuCode) {
      throw buildApiError(400, 'Product name and SKU are mandatory.', config);
    }

    const isDuplicateSku = database.products.some(
      (item) => item.id !== productId && item.sku.toUpperCase() === skuCode
    );
    if (isDuplicateSku) {
      throw buildApiError(409, `SKU "${skuCode}" already exists.`, config);
    }

    if (Number.isNaN(unitPrice) || unitPrice <= 0) {
      throw buildApiError(400, 'Price must be greater than zero.', config);
    }

    if (Number.isNaN(stockQuantity) || stockQuantity < 0) {
      throw buildApiError(400, 'Quantity cannot be negative.', config);
    }

    const matchedCategory = database.categories.find(
      (cat) => cat.id === payload.categoryId || cat.name === payload.categoryName
    );

    const updatedProduct = {
      ...existingProduct,
      ...payload,
      id: productId,
      name: productName,
      sku: skuCode,
      price: unitPrice,
      quantity: stockQuantity,
      categoryId: matchedCategory
        ? matchedCategory.id
        : payload.categoryId ?? existingProduct.categoryId,
      categoryName: matchedCategory
        ? matchedCategory.name
        : payload.categoryName ?? existingProduct.categoryName,
      updatedAt: new Date().toISOString(),
    };

    database.products[productIndex] = updatedProduct;
    await saveDatabase(database);

    return buildResponse(updatedProduct, 200, config);
  }

  // --- Products: Delete ---
  if (method === 'DELETE' && productIdMatch) {
    const productId = productIdMatch[1];
    const productExists = database.products.some((item) => item.id === productId);

    if (!productExists) {
      throw buildApiError(404, 'Product not found.', config);
    }

    database.products = database.products.filter((item) => item.id !== productId);
    await saveDatabase(database);

    return buildResponse({ deleted: true, id: productId }, 200, config);
  }

  // --- Categories: List ---
  if (method === 'GET' && endpointPath === '/categories') {
    const searchTerm = (queryParams.search || '').trim().toLowerCase();
    let filteredCategories = [...database.categories];

    if (searchTerm) {
      filteredCategories = filteredCategories.filter(
        (category) =>
          category.name.toLowerCase().includes(searchTerm) ||
          (category.description || '').toLowerCase().includes(searchTerm)
      );
    }

    return buildResponse(filteredCategories, 200, config);
  }

  // --- Categories: Create ---
  if (method === 'POST' && endpointPath === '/categories') {
    const categoryName = (payload.name || '').trim();

    if (!categoryName) {
      throw buildApiError(400, 'Category name is required.', config);
    }

    const alreadyExists = database.categories.some(
      (cat) => cat.name.toLowerCase() === categoryName.toLowerCase()
    );
    if (alreadyExists) {
      throw buildApiError(409, `Category "${categoryName}" already exists.`, config);
    }

    const createdCategory = {
      id: `CAT-${Math.floor(100 + Math.random() * 900)}`,
      name: categoryName,
      description: (payload.description || '').trim(),
      status: payload.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    database.categories.unshift(createdCategory);
    await saveDatabase(database);

    return buildResponse(createdCategory, 201, config);
  }

  // --- Categories: Update & Delete ---
  const categoryIdMatch = endpointPath.match(/^\/categories\/([^/]+)$/);

  if (method === 'PUT' && categoryIdMatch) {
    const categoryId = categoryIdMatch[1];
    const categoryIndex = database.categories.findIndex(
      (cat) => cat.id === categoryId
    );

    if (categoryIndex === -1) {
      throw buildApiError(404, 'Category not found.', config);
    }

    const categoryName = (
      payload.name ?? database.categories[categoryIndex].name
    ).trim();

    if (!categoryName) {
      throw buildApiError(400, 'Category name is required.', config);
    }

    const updatedCategory = {
      ...database.categories[categoryIndex],
      ...payload,
      id: categoryId,
      name: categoryName,
    };

    database.categories[categoryIndex] = updatedCategory;
    await saveDatabase(database);

    return buildResponse(updatedCategory, 200, config);
  }

  if (method === 'DELETE' && categoryIdMatch) {
    const categoryId = categoryIdMatch[1];
    const categoryExists = database.categories.some(
      (cat) => cat.id === categoryId
    );

    if (!categoryExists) {
      throw buildApiError(404, 'Category not found.', config);
    }

    database.categories = database.categories.filter(
      (cat) => cat.id !== categoryId
    );
    await saveDatabase(database);

    return buildResponse({ deleted: true, id: categoryId }, 200, config);
  }

  // --- Inventory: Summary, low-stock items, and movement log ---
  if (method === 'GET' && endpointPath === '/inventory') {
    const totalProducts = database.products.length;
    const totalCategories = database.categories.length;
    const totalInventoryItems = database.products.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );
    const lowStockProducts = database.products.filter(
      (item) => Number(item.quantity) <= LOW_STOCK_THRESHOLD
    );
    const totalInventoryValue = database.products.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );

    return buildResponse(
      {
        summary: {
          totalProducts,
          totalCategories,
          totalInventoryItems,
          lowStockCount: lowStockProducts.length,
          totalInventoryValue,
        },
        lowStockProducts,
        products: database.products,
        movements: database.movements,
      },
      200,
      config
    );
  }

  // --- Inventory: Adjust stock (ADD / REDUCE) ---
  if (method === 'POST' && endpointPath === '/inventory/adjust') {
    const { productId, type, quantity, reason } = payload;
    const adjustmentAmount = Number(quantity);

    if (!productId) {
      throw buildApiError(400, 'Please select a product first.', config);
    }

    if (!['ADD', 'REDUCE'].includes(type)) {
      throw buildApiError(400, 'Adjustment type must be ADD or REDUCE.', config);
    }

    if (Number.isNaN(adjustmentAmount) || adjustmentAmount <= 0) {
      throw buildApiError(
        400,
        'Adjustment quantity must be greater than zero.',
        config
      );
    }

    const productIndex = database.products.findIndex((item) => item.id === productId);
    if (productIndex === -1) {
      throw buildApiError(404, 'Selected product not found.', config);
    }

    const targetProduct = database.products[productIndex];
    const previousStock = Number(targetProduct.quantity);
    const updatedStock =
      type === 'ADD'
        ? previousStock + adjustmentAmount
        : previousStock - adjustmentAmount;

    // Never allow stock to drop below zero
    if (updatedStock < 0) {
      throw buildApiError(
        400,
        `Insufficient stock. Available: ${previousStock}, requested reduction: ${adjustmentAmount}.`,
        config
      );
    }

    database.products[productIndex] = {
      ...targetProduct,
      quantity: updatedStock,
      updatedAt: new Date().toISOString(),
    };

    const movementRecord = {
      id: `MOV-${Math.floor(1000 + Math.random() * 9000)}`,
      productId: targetProduct.id,
      productName: targetProduct.name,
      sku: targetProduct.sku,
      type,
      quantity: adjustmentAmount,
      previousStock,
      newStock: updatedStock,
      reason:
        (reason || '').trim() ||
        (type === 'ADD' ? 'Manual stock addition' : 'Manual stock reduction'),
      timestamp: new Date().toISOString(),
    };

    database.movements.unshift(movementRecord);
    await saveDatabase(database);

    return buildResponse(
      {
        product: database.products[productIndex],
        movement: movementRecord,
      },
      200,
      config
    );
  }

  throw buildApiError(
    404,
    `Mock endpoint not found: ${method} ${fullUrl}`,
    config
  );
}
