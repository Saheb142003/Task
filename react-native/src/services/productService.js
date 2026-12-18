import apiClient from './apiClient';

export const productService = {
  async getAll(params = {}) {
    const response = await apiClient.get('/products', { params });
    return response.data;
  },

  async getById(id) {
    const response = await apiClient.get(`/products/${id}`);
    return response.data;
  },

  async create(payload) {
    const response = await apiClient.post('/products', payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await apiClient.put(`/products/${id}`, payload);
    return response.data;
  },

  async remove(id) {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
  },
};
