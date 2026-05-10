import { authApi, setAuthToken } from "@/integrations/mongodb/client";

// Auth Services using MongoDB API
export const authService = {
  // Register (creates vendor request, not direct login)
  async register(data: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    businessName?: string;
    businessType?: string;
    address?: string;
  }) {
    const result = await authApi.register(data);

    return {
      message:
        "Registration submitted for approval. You will be notified once approved.",
    };
  },

  // Login (only approved users)
  async login(email: string, password: string) {
    const result = await authApi.login(email, password);

    // Store token
    setAuthToken(result.token);

    return {
      user: result.user,
      session: { access_token: result.token },
    };
  },

  async logout() {
    try {
      await authApi.logout();
    } finally {
      setAuthToken(null);
    }
  },

  async getCurrentUser() {
    const result = await authApi.getCurrentUser();
    return result.user;
  },
};
