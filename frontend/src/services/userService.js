import api from './api';

export const userService = {
  async getUsers() {
    const { data } = await api.get('/users');
    return data;
  },
  async createMember(payload) {
    const { data } = await api.post('/users', payload);
    return data;
  },
  async getUserById(id) {
    const { data } = await api.get(`/users/${id}`);
    return data;
  },
  async updateUser(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data;
  },
  async deleteUser(id) {
    const { data } = await api.delete(`/users/${id}`);
    return data;
  },
};
