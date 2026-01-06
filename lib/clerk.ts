const tokenStore = new Map<string, string>();

export const inMemoryTokenCache = {
  async getToken(key: string) {
    return tokenStore.get(key) ?? null;
  },
  async saveToken(key: string, value: string | null) {
    if (value) {
      tokenStore.set(key, value);
      return;
    }

    tokenStore.delete(key);
  },
};
