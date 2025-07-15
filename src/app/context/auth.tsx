"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "react-hot-toast";

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  phone?: string;
  traineeType?: string;
  class_id?: string;
  class_name: string;
  enrolledAt?: string;
  status: 'active' | 'disabled';
  is_admin: boolean;
}

interface AuthContextType {
  user: User | null;
  users: User[];
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (full_name: string, email: string, password: string, phone?: string, traineeType?: string, class_id?: string, role?: 'trainee' | 'admin' | 'super_admin') => Promise<void>;
  updateUserStatus: (userId: string, status: 'active' | 'disabled') => Promise<boolean>;
  deleteUser: (userId: string) => Promise<boolean>;
  refreshUserPage: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    
    const cachedUser = localStorage.getItem('cached_user');
    return cachedUser ? JSON.parse(cachedUser) : null;
  });
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const api = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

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
        role: userData.role || 'trainee',
        phone: userData.phone || '',
        traineeType: userData.trainee_type || '',
        class_name: userData.class_name || '',
        class_id: userData.class_id || '',
        enrolledAt: userData.enrolledAt || '',
        status: userData.status || 'active',
        is_admin: userData.is_admin || false,
      };
      setUser(mappedUser);
      localStorage.setItem('cached_user', JSON.stringify(mappedUser));

      if (mappedUser.role === 'admin' || mappedUser.role === 'super_admin') {
        await fetchUsers(token);
      }
      return mappedUser;
    } catch (error) {
      console.error('Fetch user error:', error);
      localStorage.removeItem('access_token');
      localStorage.removeItem('cached_user');
      setUser(null);
      setUsers([]);
      if (pathname !== '/login' && pathname !== '/signup') {
        toast.error('Session expired or invalid. Please log in.');
        router.push('/login');
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (token: string): Promise<void> => {
    setLoading(true)
    try {
      const response = await fetch(`${api}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      const usersData = await response.json();
      setUsers(usersData.map((userData: any) => ({
        id: userData.id,
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role || 'trainee',
        phone: userData.phone || '',
        traineeType: userData.trainee_type || '',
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
      setLoading(false)
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token && pathname !== '/login' && pathname !== '/signup') {
      const cachedUser = localStorage.getItem('cached_user');
      if (cachedUser) {
        setUser(JSON.parse(cachedUser));
        setLoading(true);
       
        fetchUserDetails(token, false).catch(() => {
          
        });
      } else {
        fetchUserDetails(token, false);
      }
    } else {
      setLoading(false);
      localStorage.removeItem('cached_user');
      if (pathname !== '/login' && pathname !== '/signup') {
        router.push('/login');
      }
    }
  }, [pathname]);

  const signIn = async (email: string, password: string) => {
    try {
      const response = await fetch(`${api}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Invalid login credentials');
      }
      const { access_token } = await response.json();
      localStorage.setItem('access_token', access_token);
      const fetchedUser = await fetchUserDetails(access_token, false);
      if (fetchedUser) {
        router.push(fetchedUser.role === 'admin' || fetchedUser.role === 'super_admin' ? '/admin' : '/');
      } else {
        toast.error('Failed to fetch user details');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error.message || 'Login failed');
      throw error;
    }
  };

  const signUp = async (full_name: string, email: string, password: string, phone?: string, traineeType?: string, class_id?: string, role: 'trainee' | 'admin' | 'super_admin' = 'trainee') => {
    setLoading(true)
    try {
      const payload = { full_name, email, password, phone, class_id, trainee_type: traineeType, role };
      const response = await fetch(`${api}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        let errorMessage = 'Sign-up failed';
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === 'string' ? errorData.detail : errorData.detail.map((err: any) => err.msg || 'Error').join(', ');
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      toast.success(`User ${email} created!`);
      return data;
    } catch (error: any) {
      console.error('Sign-up error:', error);
      toast.error(error.message || 'Sign-up failed');
      throw error;
    } finally {
      setLoading(false)
    }
  };

  const updateUserStatus = async (userId: string, status: 'active' | 'disabled') => {
    setLoading(true)
    try {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No token found');
      const response = await fetch(`${api}/auth/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error('Failed to update status');
      }
      const updatedUser = await response.json();
      setUsers(users.map(u => u.id === userId ? { ...u, status: updatedUser.status } : u));
      if (user && user.id === userId) {
        const updatedCurrentUser = { ...user, status: updatedUser.status };
        setUser(updatedCurrentUser);
        localStorage.setItem('cached_user', JSON.stringify(updatedCurrentUser));
      }
      return true;
    } catch (error) {
      console.error('Update status error:', error);
      toast.error('Failed to update user status');
      return false;
    } finally {
      setLoading(false)
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No token found');
      const response = await fetch(`${api}/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error('Failed to delete user');
      }
      setUsers(users.filter(u => u.id !== userId));
      return true;
    } catch (error) {
      console.error('Delete user error:', error);
      toast.error('Failed to delete user');
      return false;
    }
  };

  const refreshUserPage = async () => {
    const token = localStorage.getItem('access_token')
    if (!token) return;
    await fetchUsers(token)
    toast.success('List refreshed successfully!')
  }

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('cached_user');
    setUser(null);
    setUsers([]);
    toast.success('Signed out!');
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, users, loading, signIn, signUp, updateUserStatus, deleteUser, refreshUserPage, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};