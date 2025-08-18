"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/auth';
import AppLoad from '@/components/pages/apploadpage';
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { signIn, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [openFGPage, setOpenFGPage] = useState(false);
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

  useEffect(() => {
    if (user) {
      if (user.role === 'admin' || user.role === 'super_admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
    }
  }, [user, router]);

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      await signIn(email, password);
      toast.success('Welcome back!');
    } catch (error) {
      console.error('Invalid email or password.');
      toast.error('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;

    try {
      const res = await fetch(`${api}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json()

      if (!res.ok) throw new Error("Request failed");

      toast.success(data.message);
    } catch (err) {
      toast.error("Error sending reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {loading ? (
        <AppLoad />
      ) : (
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl text-center">
              {openFGPage ? 'Reset Password' : 'Newark Frontiers Training'}
            </CardTitle>
            <CardDescription className="text-center">
              {openFGPage ? 'Enter your email to receive a reset link.' : 'Access your training materials'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!openFGPage ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2 mb-6">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <div className="space-y-2 mb-6 relative">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className='absolute right-3 top-[32px] text-gray-500 hover:text-gray-800'
                  >
                    {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                  </button>
                </div>
                <Button type="submit" className="w-full mb-4" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
                <button
                  type="button"
                  className="flex text-sm items-center justify-end w-full cursor-pointer"
                  onClick={() => setOpenFGPage(true)}
                >
                  Forgot Password?
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordRequest} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </Button>
                <button
                  type="button"
                  className="flex text-sm items-center justify-end w-full cursor-pointer"
                  onClick={() => setOpenFGPage(false)}
                >
                  Back to Sign In
                </button>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}