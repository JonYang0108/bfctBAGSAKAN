// File Service using MongoDB API (replacing Supabase)

import { getAuthToken } from "@/integrations/mongodb/client";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api";

// File Upload Services
export const fileService = {
  // Upload valid ID
  async uploadValidId(file: File) {
    const token = getAuthToken();
    if (!token) throw new Error("Not authenticated");

    // Check file type
    if (!file.type.startsWith("image/")) {
      throw new Error("Only image files are allowed");
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("File size must be less than 5MB");
    }

    const fileData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });

    const response = await fetch(`${API_BASE_URL}/users/valid-id`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fileName: file.name,
        fileType: file.type,
        fileData,
      }),
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ error: "Upload failed" }));
      throw new Error(error.error || "Upload failed");
    }

    const data = await response.json();
    return data.data || data;
  },

  // Get user's valid IDs
  async getValidIds() {
    const token = getAuthToken();
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_BASE_URL}/users/valid-ids`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch valid IDs");
    }

    const data = await response.json();
    return data.data || [];
  },

  // Delete valid ID
  async deleteValidId(id: string) {
    const token = getAuthToken();
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_BASE_URL}/users/valid-id/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to delete valid ID");
    }
  },

  // Preview image - returns URL
  async getImageUrl(storagePath: string) {
    // For MongoDB/API setup, return the storage path or construct URL
    // The actual URL would be served by the backend or a cloud storage service
    return storagePath;
  },
};

export default fileService;
