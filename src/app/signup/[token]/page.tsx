"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/auth'
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import Loading from '@/components/pages/loadingcomponents';

export default function SelfSignup() {
  const { signUp } = useAuth();
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    traineeType: '',
    role: '',
    class_id: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();
  const params = useParams();
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const token = params.token as string;

  useEffect(() => {
    const validateToken = async () => {
      try {
        const response = await fetch(`${api}/auth/validate-signup-token/${token}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.detail || 'Invalid or expired signup link.');
        }

        const { trainee_type, role, class_id } = await response.json();
        setFormData((prev) => ({
          ...prev,
          traineeType: trainee_type,
          role,
          class_id
        }));
      } catch (err: any) {
        console.error('Token validation error:', err);
        setError(err.message || 'Invalid or expired signup link.');
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      validateToken();
    } else {
      setError('No signup token provided.');
      setIsLoading(false);
    }
  }, [token, api]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || !formData.phone || !formData.password) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signUp(
        formData.full_name,
        formData.email,
        formData.password,
        formData.phone,
        formData.traineeType,
        undefined, // branch - set to undefined for signup
        formData.class_id,
        formData.role as 'new_trainee' | 'existing_trainee' | 'smt' | 'ceo' | 'admin' | 'super_admin'
      );
      toast.success('Account created successfully! Please log in.');
      router.push('/login');
    } catch (error: any) {
      console.error('Signup error:', error.message);
      if (error.message.includes('Email already registered')) {
        toast.error('Failed to create account. Email already exists.');
      } else {
        toast.error(error.message || 'An unexpected error occurred.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <Loading />
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push('/')} className="w-full">
              Return to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <UserPlus className="w-5 h-5" />
            <span>Sign Up</span>
          </CardTitle>
          <CardDescription>
            Create your account for Newark TMS. This link is valid for 24 hours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Assigned Training Path</h4>
              <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                You will be enrolled in:
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">On-Boarding Module</Badge>
                <Badge variant="outline">SOP</Badge>
                <Badge variant="outline">Department-Specific Training</Badge>
              </div>
            </div>
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}