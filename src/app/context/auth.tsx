"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "react-hot-toast";
import AppLoad from "@/components/pages/apploadpage";

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  phone?: string;
  traineeType?: string;
  branch?: string;
  class_id?: string;
  class_name?: string;
  enrolledAt?: string;
  status: "active" | "disabled";
  is_admin: boolean;
}

interface PaginatedUsers {
  users: User[];
  total_users: number;
  total_pages: number;
  current_page: number;
  page_size: number;
}

interface AuthContextType {
  user: User | null;
  users: User[];
  allUsers: User[];
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    full_name: string,
    email: string,
    password: string,
    phone?: string,
    traineeType?: string,
    branch?: string,
    class_id?: string,
    role?: "new_trainee" | "existing_trainee" | "smt" | "ceo" | "admin" | "super_admin"
  ) => Promise<void>;
  generateSignupToken: (
    traineeType: string,
    role: string,
    class_id?: string
  ) => Promise<string>;
  updateUserStatus: (userId: string, status: "active" | "disabled") => Promise<boolean>;
  verifyPassword: (password: string) => Promise<boolean>;
  deleteUser: (userId: string) => Promise<boolean>;
  refreshUserPage: (page: number, pageSize: number) => Promise<PaginatedUsers>;
  searchUsers: (query: string) => Promise<User[]>;
  logout: () => void;
  fetchAllUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const api = process.env.NEXT_PUBLIC_BACKEND_URL;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cachedUser = localStorage.getItem("cached_user");
      if (cachedUser) {
        setUser(JSON.parse(cachedUser));
      }
      setLoading(false);
    }
  }, []);

  const fetchUserDetails = async (token: string, useCache: boolean = true): Promise<User | null> => {
    if (useCache && user) {
      return user;
    }

    setLoading(true);
    try {
      const response = await fetch(`${api}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch user: ${response.statusText}`);
      }
      const userData = await response.json();
      const mappedUser: User = {
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role || "trainee",
        phone: userData.phone || "",
        traineeType: userData.trainee_type || "",
        branch: userData.branch || "",
        class_id: userData.class_id || "",
        class_name: userData.class_name || "",
        enrolledAt: userData.enrolledAt || "",
        status: userData.status || "active",
        is_admin: userData.is_admin || false,
      };
      setUser(mappedUser);
      localStorage.setItem("cached_user", JSON.stringify(mappedUser));

      if (mappedUser.role === "admin" || mappedUser.role === "super_admin") {
        await fetchUsers(token, 1, 10);
      }
      return mappedUser;
    } catch (error) {
      console.error("Fetch user error:", error);
      localStorage.removeItem("access_token");
      localStorage.removeItem("cached_user");
      setUser(null);
      setUsers([]);
      if (pathname !== "/login" && pathname !== "/signup") {
        toast.error("Session expired or invalid. Please log in.");
        router.push("/login");
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (token: string, page: number, pageSize: number): Promise<PaginatedUsers> => {
    setLoading(true);
    try {
      const response = await fetch(`${api}/auth/users?page=${page}&page_size=${pageSize}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      const data = await response.json();
      if (!data || !Array.isArray(data.users)) {
        throw new Error("Invalid response format: users field is not an array");
      }
      const mappedUsers: User[] = data.users.map((userData: any) => ({
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role || "new_trainee",
        phone: userData.phone || "",
        traineeType: userData.trainee_type || "",
        branch: userData.branch || "",
        class_id: userData.class_id || "",
        class_name: userData.class_name || "",
        enrolledAt: userData.enrolledAt || "",
        status: userData.status || "active",
        is_admin: userData.is_admin || false,
      }));
      setUsers(mappedUsers);
      return {
        users: mappedUsers,
        total_users: data.total_users || 0,
        total_pages: data.total_pages || 1,
        current_page: data.current_page || page,
        page_size: data.page_size || pageSize,
      };
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load user list");
      return {
        users: [],
        total_users: 0,
        total_pages: 1,
        current_page: page,
        page_size: pageSize,
      };
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async (): Promise<void> => {
    const token = localStorage.getItem("access_token");
    setLoading(true);
    try {
      const response = await fetch(`${api}/auth/all-users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      const usersData = await response.json();
      setAllUsers(usersData.map((userData: any) => ({
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role || 'trainee',
        phone: userData.phone || '',
        traineeType: userData.trainee_type || '',
        branch: userData.branch || '',
        class_id: userData.class_id || '',
        class_name: userData.class_name || '',
        enrolledAt: userData.enrolledAt || '',
        status: userData.status || 'active',
        is_admin: userData.is_admin || false,
      })));
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load user list');
    } finally {
      setLoading(false);
    }
  };

  const refreshUserPage = async (page: number = 1, pageSize: number = 10): Promise<PaginatedUsers> => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      toast.error("No token found");
      return {
        users: [],
        total_users: 0,
        total_pages: 1,
        current_page: page,
        page_size: pageSize,
      };
    }
    return await fetchUsers(token, page, pageSize);
  };

  const searchUsers = async (query: string): Promise<User[]> => {
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No token found");
      const response = await fetch(`${api}/auth/users/search?q=${encodeURIComponent(query)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to search users");
      const usersData = await response.json();
      if (!Array.isArray(usersData)) throw new Error("Invalid search response format");
      const mappedUsers: User[] = usersData.map((userData: any) => ({
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role || "new_trainee",
        phone: userData.phone || "",
        traineeType: userData.trainee_type || "",
        branch: userData.branch || "",
        class_id: userData.class_id || "",
        class_name: userData.class_name || "",
        enrolledAt: userData.enrolledAt || "",
        status: userData.status || "active",
        is_admin: userData.is_admin || false,
      }));
      setUsers(mappedUsers);
      return mappedUsers;
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Failed to search users");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await fetch(`${api}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Invalid login credentials");
      }
      const { access_token } = await response.json();
      localStorage.setItem("access_token", access_token);
      const fetchedUser = await fetchUserDetails(access_token, false);
      if (fetchedUser) {
        router.push(fetchedUser.role === "admin" || fetchedUser.role === "super_admin" ? "/admin" : "/");
      } else {
        toast.error("Failed to fetch user details");
      }
    } catch (error: any) {
      console.error("Login error:", error);
      toast.error(error.message || "Login failed");
      throw error;
    }
  };

  const signUp = async (
    full_name: string,
    email: string,
    password: string,
    phone?: string,
    traineeType?: string,
    branch?: string,
    class_id?: string,
    role: "new_trainee" | "existing_trainee" | "smt" | "ceo" | "admin" | "super_admin" = "new_trainee"
  ) => {
    setLoading(true);
    try {
      const payload = { full_name, email, password, phone, class_id, trainee_type: traineeType, branch, role };
      const response = await fetch(`${api}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        let errorMessage = "Sign-up failed";
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === "string" ? errorData.detail : errorData.detail.map((err: any) => err.msg || "Error").join(", ");
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      // toast.success(`User ${email} created!`);
      return data;
    } catch (error: any) {
      console.error("Sign-up error:", error);
      toast.error(error.message || "Sign-up failed");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const generateSignupToken = async (
    traineeType: string,
    role: string,
    class_id?: string
  ): Promise<string> => {
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        throw new Error("No token found. Please log in.");
      }
      const payload = { trainee_type: traineeType, role, class_id };
      const response = await fetch(`${api}/auth/generate-signup-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        let errorMessage = "Failed to generate signup token";
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === "string" ? errorData.detail : errorData.detail.map((err: any) => err.msg || "Error").join(", ");
        }
        throw new Error(errorMessage);
      }

      const { token: signupToken } = await response.json();
      const signupLink = `${window.location.origin}/signup/${signupToken}`;
      toast.success("Signup link generated successfully!");
      return signupLink;
    } catch (error: any) {
      console.error("Generate signup token error:", error);
      toast.error(error.message || "Failed to generate signup token");
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateUserStatus = async (userId: string, status: "active" | "disabled") => {
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No token found");
      const response = await fetch(`${api}/auth/users/${userId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error("Failed to update status");
      }
      const updatedUser = await response.json();
      setUsers(users.map((u) => (u.id === userId ? { ...u, status: updatedUser.status } : u)));
      if (user && user.id === userId) {
        const updatedCurrentUser = { ...user, status: updatedUser.status };
        setUser(updatedCurrentUser);
        localStorage.setItem("cached_user", JSON.stringify(updatedCurrentUser));
      }
      return true;
    } catch (error) {
      console.error("Update status error:", error);
      toast.error("Failed to update user status");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("No token found");
      const response = await fetch(`${api}/auth/users/${userId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error("Failed to delete user");
      }
      setUsers(users.filter((u) => u.id !== userId));
      return true;
    } catch (error) {
      console.error("Delete user error:", error);
      toast.error("Failed to delete user");
      return false;
    }
  };

  const logout = async () => {
    const token = localStorage.getItem("access_token");
    
    // Call backend logout API to track logout time
    if (token) {
      try {
        await fetch(`${api}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } catch (error) {
        console.error('Logout API call failed:', error);
        // Continue with logout even if API call fails
      }
    }
    
    // Clear local storage and state
    localStorage.removeItem("access_token");
    localStorage.removeItem("cached_user");
    setUser(null);
    setUsers([]);
    setAllUsers([]);
    toast.success("Signed out!");
    router.push("/login");
  };

  const verifyPassword = async (password: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const response = await fetch(`${api}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, password }),
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        allUsers,
        loading,
        signIn,
        signUp,
        generateSignupToken,
        updateUserStatus,
        verifyPassword,
        deleteUser,
        refreshUserPage,
        searchUsers,
        logout,
        fetchAllUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};