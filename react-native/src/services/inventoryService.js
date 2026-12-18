import apiClient from './apiClient';

export const inventoryService = {
  async getInventory() {
    const response = await apiClient.get('/inventory');
    return response.data;
  },

  async adjustStock(payload) {
    const response = await apiClient.post('/inventory/adjust', payload);
    return response.data;
  },
};
