"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../context/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import { Users, UserPlus, Book, Cog, Banknote, Star, BadgeCheck, School, GraduationCap, BookCheck, MessageSquare, AlignVerticalSpaceBetween, CircuitBoard, ListTodo, School2, Clipboard, Link2, Activity } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import Loading from '@/components/pages/loadingcomponents';
import UserManagement from '@/components/pages/usermanagement';
import ContentManagement from '@/components/pages/contentmanagement';
import ExamManagement from '@/components/pages/exammanagement';
import ClassManagement from '@/components/pages/classmanagement';
import Communications from '@/components/pages/communications';
import { BRANCHES } from '@/constants/branches';

const TRAINEE_TYPES = [
  { value: 'team_leader', label: 'Team Leader' },
  { value: 'quality_assurance', label: 'Quality Assurance' },
  { value: 'bdo', label: 'BDO' },
  { value: 'operations', label: 'Operations' },
  { value: 'finance', label: 'Finance' },
  { value: 'call_center', label: 'Call Center' },
  { value: 'regional_manager', label: 'Regional Manager' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'surge', label: 'Surge' },
  { value: 'hr', label: 'Human Resource' },
  { value: 'it', label: 'IT' },
];

export default function AdminDashboard() {
  const { signUp, generateSignupToken, user, allUsers, fetchAllUsers } = useAuth();
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    traineeType: '',
    branch: '',
    role: '',
    class_id: '',
    password: ''
  });
  const [signupLinkData, setSignupLinkData] = useState({
    traineeType: '',
    role: '',
    class_id: ''
  });
  const [generatedLink, setGeneratedLink] = useState('');
  const [activeTab, setActiveTab] = useState('enrollment');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moduleCounts, setModuleCounts] = useState<{ [key: string]: number }>({});
  const [classes, setClasses] = useState<{ id: number; class_id: string }[]>([]);
  const [newClassData, setNewClassData] = useState({ class_id: '' });
  const [isLoadingModules, setIsLoadingModules] = useState(true);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const router = useRouter();
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const traineeRoles = [
    { value: 'admin', label: 'Admin' },
    { value: 'new_trainee', label: 'New Trainee' },
    { value: 'existing_trainee', label: 'Existing Employee' },
    { value: 'smt', label: 'SMT' },
    { value: 'ceo', label: 'CEO' },
  ];

  const traineeTypes = TRAINEE_TYPES;

  const trainees = allUsers;

  useEffect(() => {
    const fetchModuleCounts = async () => {
      setIsLoadingModules(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      if (!token) {
        console.error('No access token found in localStorage');
        setIsLoadingModules(false);
        return;
      }

      const counts: { [key: string]: number } = {};
      try {
        for (const type of traineeTypes) {
          const response = await fetch(`${api}/modules?trainee_type=${type.value}`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (!response.ok) {
            console.error(`Failed to fetch modules for ${type.value}: ${response.status}`);
            counts[type.value] = 0;
            continue;
          }

          const data = await response.json();
          counts[type.value] = Array.isArray(data) ? data.length : 0;
        }
        setModuleCounts(counts);
      } catch (error) {
        console.error('Error fetching module counts:', error);
        toast.error('Failed to load module counts.');
      } finally {
        setIsLoadingModules(false);
      }
    };

    if (user && (user.role === 'admin' || user.role === 'super_admin')) {
      fetchModuleCounts();
    }
  }, [user, api]);

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'super_admin')) {
      handleFetchClasses();
    }
  }, [user]);

  const handleFetchClasses = async () => {
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${api}/classes/`, {
        headers: {
          "Content-type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await response.json();
      setClasses(data);
    } catch (error) {
      console.error('Error', error);
    }
  };

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
      router.push('/login');
    }
  }, [user, router]);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token && (user?.role === "admin" || user?.role === "super_admin")) {
      fetchAllUsers();
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || !formData.password || !formData.role) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setLoadingCreate(true);
    setIsSubmitting(true);
    try {
      await signUp(
        formData.full_name,
        formData.email,
        formData.password,
        formData.phone,
        formData.traineeType,
        formData.branch,
        formData.class_id,
        formData.role as 'new_trainee' | 'existing_trainee' | 'smt' | 'ceo' | 'admin' | 'super_admin'
      );
      setFormData({ full_name: '', email: '', phone: '', class_id: '', traineeType: '', branch: '', role: '', password: '' });
      toast.success("Trainee account created successfully!");
    } catch (error: any) {
      console.error('HandleSubmit error:', error.message);
      if (error.message.includes('Email already registered')) {
        toast.error("Failed to create account. Email already exists.");
      } else {
        toast.error(error.message || "An unexpected error occurred.");
      }
    } finally {
      setLoadingCreate(false);
      setIsSubmitting(false);
    }
  };

  const handleGenerateSignupLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupLinkData.traineeType || !signupLinkData.role || !signupLinkData.class_id) {
      toast.error("Please fill in all required fields for the signup link.");
      return;
    }

    setIsSubmitting(true);
    try {
      const signupLink = await generateSignupToken(
        signupLinkData.traineeType,
        signupLinkData.role,
        signupLinkData.class_id
      );
      setGeneratedLink(signupLink);
    } catch (error: any) {
      console.error('Error generating signup link:', error);
      // Error toast is handled in generateSignupToken
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
    return null;
  }

  const traineeTypeStyles = {
    loan_officer: { bg: 'bg-indigo-100', text: 'text-indigo-600', Icon: Banknote },
    collection_officer: { bg: 'bg-purple-100', text: 'text-purple-600', Icon: Book },
    team_leader: { bg: 'bg-cyan-100', text: 'text-cyan-600', Icon: Star },
    quality_assurance: { bg: 'bg-teal-100', text: 'text-teal-600', Icon: BadgeCheck },
    bdo: { bg: 'bg-blue-100', text: 'text-blue-600', Icon: Users },
    operations: { bg: 'bg-green-100', text: 'text-green-600', Icon: Cog },
    finance: { bg: 'bg-yellow-100', text: 'text-yellow-600', Icon: Banknote },
    call_center: { bg: 'bg-red-100', text: 'text-red-600', Icon: MessageSquare },
    regional_manager: { bg: 'bg-orange-100', text: 'text-orange-600', Icon: GraduationCap },
    surge: { bg: 'bg-brown-100', text: 'text-brown-600', Icon: AlignVerticalSpaceBetween },
    hr: { bg: 'bg-gray-200', text: 'text-gray-800', Icon: CircuitBoard },
    compliance: { bg: 'bg-black-100', text: 'text-black-800', Icon: ListTodo },
    it: { bg: 'bg-slate-100', text: 'text-slate-600', Icon: CircuitBoard },
  };

  return (
    <div className="w-full bg-gray-200/80 dark:bg-gray-900 p-4 sm:p-6">
      <div className="space-y-6">
        <div className="flex items-center space-x-3 mb-8">
          <Users className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Newark TMS</h1>
            <p className="text-gray-600 dark:text-gray-400">Manage trainee enrollment and learning paths</p>
          </div>
        </div>

        <div>
          <Link href='/'>
            <Button variant="outline" className="justify-start" size="sm">
              <BookCheck />
              Student View
            </Button>
          </Link>
        </div>

        <div className='border-b border-gray-200'>
          <div className="overflow-x-auto">
            <nav className='flex space-x-4 sm:space-x-8 whitespace-nowrap py-2'>
              <button
                onClick={() => setActiveTab('enrollment')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'enrollment'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <UserPlus className="w-4 h-4 inline mr-2"/>
                Enrollment
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Cog className="w-4 h-4 inline mr-2"/>
                User Management
              </button>
              <button
                onClick={() => setActiveTab('content')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'content'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Clipboard className="w-4 h-4 inline mr-2"/>
                Content Management
              </button>
              <button
                onClick={() => setActiveTab('exams')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'exams'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <GraduationCap className="w-4 h-4 inline mr-2"/>
                Exam Management
              </button>
              <button
                onClick={() => setActiveTab('classes')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'classes'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <School2 className="w-4 h-4 inline mr-2"/>
                Class Management
              </button>
              <button
                onClick={() => setActiveTab('communications')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'communications'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <MessageSquare className='w-4 h-4 inline mr-2'/>
                Communications
              </button>
              <button
                onClick={() => setActiveTab('login-activity')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'login-activity'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Activity className='w-4 h-4 inline mr-2'/>
                Login Activity
              </button>
            </nav>
          </div>
        </div>

        {activeTab === 'enrollment' && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 sm:gap-6 mb-8">
              <div>
                <Card className='bg-blue-100 text-blue-600'>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm sm:text-xl md:text-2xl font-medium">Total Trainees</CardTitle>
                    <Users className="lg:block hidden h-6 w-6 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl sm:text-2xl font-bold">{trainees.length}</div>
                  </CardContent>
                </Card>
              </div>
              {traineeTypes.map((type) => {
                const count = allUsers.filter(user => user.traineeType === type.value).length;
                const { bg, text, Icon } = traineeTypeStyles[type.value as keyof typeof traineeTypeStyles];
                return (
                  <div key={type.value}>
                    <Card className={`${bg} ${text}`}>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="text-sm sm:text-xl md:text-2xl font-medium">{type.label}</CardTitle>
                        <Icon className="lg:block hidden h-6 w-6 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">{count}</div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
              {loadingCreate ? (
                <div className="min-h-screen flex items-center justify-center bg-white">
                  <Loading />
                </div>
              ) : (
                <Card className='bg-cyan-50 mb-4 md:mb-6'>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <UserPlus className="w-5 h-5" />
                      <span>Enroll New Trainee</span>
                    </CardTitle>
                    <CardDescription>
                      Create a new trainee account and assign their learning path
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Full Name *</Label>
                          <Input
                            id="name"
                            type="text"
                            placeholder="Enter trainee's full name"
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
                            placeholder="Enter email address"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone *</Label>
                          <Input
                            id="phone"
                            type="tel"
                            placeholder="Enter Phone Number"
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
                            placeholder="Set trainees password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="role">Role *</Label>
                          <Select
                            value={formData.role}
                            onValueChange={(value) => setFormData({ ...formData, role: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                              {traineeRoles.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {r.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="traineeType">Department *</Label>
                          <Select value={formData.traineeType} onValueChange={(value) => setFormData({ ...formData, traineeType: value })}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select trainee department" />
                            </SelectTrigger>
                            <SelectContent>
                              {traineeTypes.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="branch">Branch *</Label>
                          <Select value={formData.branch} onValueChange={(value) => setFormData({ ...formData, branch: value })}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select branch" />
                            </SelectTrigger>
                            <SelectContent>
                              {BRANCHES.map((branch) => (
                                <SelectItem key={branch.value} value={branch.value}>
                                  {branch.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="class_id">Assign Class *</Label>
                          <Select
                            value={formData.class_id}
                            onValueChange={(value) => setFormData({ ...formData, class_id: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select class" />
                            </SelectTrigger>
                            <SelectContent>
                              {classes.map((cls) => (
                                <SelectItem key={cls.id} value={String(cls.id)}>
                                  {cls.class_id}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                        <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Training Path Assignment</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                          All trainees will automatically be enrolled in:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline">On-Boarding Module</Badge>
                          <Badge variant="outline">SOP</Badge>
                          <Badge variant="outline">Department-Specific Training</Badge>
                        </div>
                      </div>
                      <Button type="submit" disabled={isSubmitting} className="w-full">
                        {isSubmitting ? "Creating Account..." : "Create Trainee Account"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}
              <div>
                              <Card className='bg-purple-50 mb-4 md:mb-6'>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <School className="w-5 h-5" />
                    <span>Create New Class</span>
                  </CardTitle>
                  <CardDescription>
                    Define a new training class for organizing enrolled trainees.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newClassData.class_id.trim()) {
                        toast.error("Class ID is required.");
                        return;
                      }
                      const token = localStorage.getItem('access_token');
                      if (!token) {
                        toast.error("You're not authenticated.");
                        return;
                      }
                      try {
                        const response = await fetch(`${api}/classes/`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify({ class_id: newClassData.class_id.trim(), status: 'active' }),
                        });
                        if (!response.ok) {
                          const error = await response.json();
                          throw new Error(error.detail || "Failed to create class.");
                        }
                        toast.success("Class created successfully!");
                        setNewClassData({ class_id: '' });
                        handleFetchClasses();
                      } catch (err: any) {
                        console.error(err);
                        toast.error(err.message || "An error occurred.");
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="class_id">Class Name *</Label>
                      <Input
                        id="class_id"
                        type="text"
                        placeholder="e.g., 2025A, 2025-01"
                        value={newClassData.class_id}
                        onChange={(e) => setNewClassData({ ...newClassData, class_id: e.target.value })}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? "Creating Class..." : "Create Class"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

               <Card className='bg-green-50 mb-4 md:mb-6'>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Link2 className="w-5 h-5" />
                    <span>Generate Signup Link</span>
                  </CardTitle>
                  <CardDescription>
                    Create a time-limited link for users to sign up with pre-filled roles and departments.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleGenerateSignupLink} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="signup_role">Role *</Label>
                        <Select
                          value={signupLinkData.role}
                          onValueChange={(value) => setSignupLinkData({ ...signupLinkData, role: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {traineeRoles.map((r) => (
                              <SelectItem key={r.value} value={r.value}>
                                {r.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup_traineeType">Department *</Label>
                        <Select
                          value={signupLinkData.traineeType}
                          onValueChange={(value) => setSignupLinkData({ ...signupLinkData, traineeType: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {traineeTypes.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup_class_id">Assign Class *</Label>
                        <Select
                          value={signupLinkData.class_id}
                          onValueChange={(value) => setSignupLinkData({ ...signupLinkData, class_id: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select class" />
                          </SelectTrigger>
                          <SelectContent>
                            {classes.map((cls) => (
                              <SelectItem key={cls.id} value={String(cls.id)}>
                                {cls.class_id}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? "Generating Link..." : "Generate Signup Link"}
                    </Button>
                    {generatedLink && (
                      <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                        <p className="text-sm text-gray-700">Generated Signup Link (valid for 24 hours):</p>
                        <div className="flex items-center space-x-2">
                          <Input value={generatedLink} readOnly className="bg-white" />
                          <Button
                            type='button'
                            variant="outline"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              navigator.clipboard.writeText(generatedLink);
                              toast.success("Link copied to clipboard!");
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>
            </div>

              </div>
            <Card className='bg-gray-100'>
              <CardHeader>
                <CardTitle>Learning Paths Overview</CardTitle>
                <CardDescription>
                  Current training modules by department
                </CardDescription>
              </CardHeader>
              <CardContent className='bg-white/20'>
                <div className="space-y-4">
                  {traineeTypes.map((type) => (
                    <div key={type.value} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{type.label}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Fundamentals + Specialized modules
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {isLoadingModules ? <LearningPathSkeleton /> : moduleCounts[type.value] ?? 0} modules
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
        {activeTab === 'users' && <UserManagement />}
        {activeTab === 'content' && <ContentManagement />}
        {activeTab === 'exams' && <ExamManagement />}
        {activeTab === 'classes' && <ClassManagement />}
        {activeTab === 'communications' && <Communications />}
        {activeTab === 'login-activity' && (
          <LoginActivityTab />
        )}
      </div>
    </div>
  );
}

function LearningPathSkeleton() {
  return (
    <Skeleton width={10} height={15} borderRadius={10} />
  );
}

function LoginActivityTab() {
  const [stats, setStats] = useState({
    unique_logins_today: 0,
    current_sessions: 0,
    short_sessions: 0,
    avg_session_duration: 0
  });
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // all, current, unique, short, avg
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 15;

  // Filter states
  const [branchFilter, setBranchFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  // Set today's date filters on component mount
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setStartDate(today);
    setEndDate(today);
    setAppliedStartDate(today);
    setAppliedEndDate(today);
  }, []);

  // Update current time every second for real-time duration calculation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Function to calculate final duration between login and logout
  const calculateFinalDuration = (loginTime: string, logoutTime: string) => {
    try {
      const loginDate = new Date(loginTime);
      const logoutDate = new Date(logoutTime);
      const durationMs = logoutDate.getTime() - loginDate.getTime();
      const durationSeconds = Math.floor(durationMs / 1000);

      if (durationSeconds < 60) {
        return `${durationSeconds}s`;
      } else if (durationSeconds < 3600) {
        const minutes = Math.floor(durationSeconds / 60);
        return `${minutes}m`;
      } else if (durationSeconds < 86400) {
        const hours = Math.floor(durationSeconds / 3600);
        const minutes = Math.floor((durationSeconds % 3600) / 60);
        return `${hours}h ${minutes}m`;
      } else {
        const days = Math.floor(durationSeconds / 86400);
        const hours = Math.floor((durationSeconds % 86400) / 3600);
        return `${days}d ${hours}h`;
      }
    } catch {
      return 'N/A';
    }
  };

  // Function to calculate real-time duration
  const calculateDuration = (loginTime: string, logoutTime: string, isActive: boolean) => {
    if (!isActive && logoutTime !== 'N/A' && logoutTime !== 'Active') {
      // Use backend calculated duration for completed sessions
      return null; // Will use backend duration
    }

    // Calculate real-time duration for active sessions
    const loginDate = new Date(loginTime);
    const durationMs = currentTime.getTime() - loginDate.getTime();
    const durationSeconds = Math.floor(durationMs / 1000);

    if (durationSeconds < 60) {
      return `${durationSeconds}s (active)`;
    } else if (durationSeconds < 3600) {
      const minutes = Math.floor(durationSeconds / 60);
      return `${minutes}m (active)`;
    } else if (durationSeconds < 86400) {
      const hours = Math.floor(durationSeconds / 3600);
      const minutes = Math.floor((durationSeconds % 3600) / 60);
      return `${hours}h ${minutes}m (active)`;
    } else {
      const days = Math.floor(durationSeconds / 86400);
      const hours = Math.floor((durationSeconds % 86400) / 3600);
      return `${days}d ${hours}h (active)`;
    }
  };
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const fetchStats = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    try {
      const response = await fetch(`${api}/dashboard/login-activity-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch login stats:', error);
    } finally {
      setLoading(false);
    }
  };

  // Format branch display like in user management
  const formatBranch = (branch?: string) => {
    if (!branch) return "N/A";
    const branchOption = BRANCHES.find((b) => b.value === branch);
    return branchOption ? branchOption.label : branch.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const fetchFilteredHistory = async (filterType: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    setTableLoading(true);
    setActiveFilter(filterType);
    
    try {
      let endpoint = '';
      
      switch (filterType) {
        case 'current':
          endpoint = `${api}/dashboard/current-sessions-detail`;
          break;
        case 'unique':
          endpoint = `${api}/dashboard/unique-logins-detail`;
          break;
        case 'short':
          endpoint = `${api}/dashboard/short-sessions-detail`;
          break;
        case 'all':
        default:
          endpoint = `${api}/dashboard/login-history?limit=50`;
          break;
      }

      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Ensure data is always an array
        const historyArray = Array.isArray(data) ? data : (data.items || data.data || []);
        setLoginHistory(historyArray);
      }
    } catch (error) {
      console.error('Failed to fetch filtered history:', error);
    } finally {
      setTableLoading(false);
    }
  };

  const fetchLoginHistory = async (page: number = 1) => {
    if (activeFilter !== 'all') return; // Don't override filtered view
    
    const token = localStorage.getItem('access_token');
    if (!token) return;

    setTableLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: itemsPerPage.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(appliedStartDate && { start_date: appliedStartDate }),
        ...(appliedEndDate && { end_date: appliedEndDate }),
        ...(branchFilter && { branch: branchFilter }),
        ...(departmentFilter && { department: departmentFilter })
      });

      const response = await fetch(`${api}/dashboard/login-history?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setLoginHistory(data.items || data);
        
        // Update pagination info if available
        if (data.total !== undefined) {
          setTotalCount(data.total);
          setTotalPages(Math.ceil(data.total / itemsPerPage));
        } else {
          setTotalCount(data.length || 0);
        }
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Failed to fetch login history:', error);
    } finally {
      setTableLoading(false);
    }
  };

  const applyDateFilter = () => {
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setAppliedStartDate("");
    setAppliedEndDate("");
    setActiveFilter("all");
    fetchFilteredHistory("all");
  };

  useEffect(() => {
    fetchStats();
    fetchLoginHistory();
    
    // Auto-refresh stats every 10 seconds
    const interval = setInterval(fetchStats, 10000);
    
    // Setup websocket for real-time updates
    const token = localStorage.getItem('access_token');
    if (token) {
      // Use environment-based WebSocket URL
      const isProduction = process.env.NODE_ENV === 'production';
      const wsProtocol = isProduction ? 'wss' : 'ws';
      const wsHost = isProduction ? 'training.newarkfrontierstech.co.ke' : 'localhost:8000';
      const wsUrl = `${wsProtocol}://${wsHost}/tmsapp/ws/admin?token=${token}`;
      const ws = new WebSocket(wsUrl);
      
      ws.onopen = () => {
        console.log('Connected to admin updates websocket');
      };
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'user_login' || data.type === 'user_logout') {
            // Update current sessions count immediately
            setStats(prevStats => ({
              ...prevStats,
              current_sessions: data.current_sessions
            }));
            
            // Update login history table in real-time
            if (data.type === 'user_login') {
              // Add new login entry to table if showing all records
              if (activeFilter === 'all') {
                const newLoginEntry = {
                  id: `temp_${Date.now()}`,
                  name: data.user_name,
                  email: data.user_email,
                  phone: data.user_phone,
                  department: data.user_department,
                  branch: data.user_branch,
                  login_time: data.timestamp,
                  logout_time: 'Active',
                  duration: '0s (active)',
                  ip_address: data.ip_address,
                  device_type: data.device_type
                };
                
                setLoginHistory(prevHistory => [newLoginEntry, ...prevHistory]);
              }
            } else if (data.type === 'user_logout') {
              // Update logout time for the user's most recent login
              setLoginHistory(prevHistory => 
                prevHistory.map(login => {
                  // Find the most recent login for this user that's still active
                  if (login.email === data.user_email && 
                      (login.logout_time === 'Active' || login.logout_time === 'N/A')) {
                    return {
                      ...login,
                      logout_time: new Date(data.timestamp).toLocaleString(),
                      duration: calculateFinalDuration(login.login_time, data.timestamp)
                    };
                  }
                  return login;
                })
              );
            }
          }
        } catch (error) {
          console.error('Error parsing websocket message:', error);
        }
      };
      
      ws.onerror = () => {
        // Websocket error - connection will retry automatically
      };
      
      ws.onclose = () => {
        console.log('Websocket connection closed');
      };
      
      return () => {
        clearInterval(interval);
        ws.close();
      };
    } else {
      return () => clearInterval(interval);
    }
  }, [api]);

  // Fetch history when filters change
  useEffect(() => {
    fetchLoginHistory(1); // Reset to page 1 when filters change
  }, [searchTerm, appliedStartDate, appliedEndDate, branchFilter, departmentFilter]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[1,2,3,4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card 
          className={`bg-green-50 cursor-pointer transition-all hover:shadow-md ${activeFilter === 'unique' ? 'ring-2 ring-green-500' : ''}`}
          onClick={() => fetchFilteredHistory('unique')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Logins Today</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.unique_logins_today}</div>
            <p className="text-xs text-muted-foreground">Click to view details</p>
          </CardContent>
        </Card>
        
        <Card 
          className={`bg-blue-50 cursor-pointer transition-all hover:shadow-md ${activeFilter === 'current' ? 'ring-2 ring-blue-500' : ''}`}
          onClick={() => fetchFilteredHistory('current')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Sessions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.current_sessions}</div>
            <p className="text-xs text-muted-foreground">
              <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1"></span>
              Click to view active users
            </p>
          </CardContent>
        </Card>
        
        <Card 
          className={`bg-orange-50 cursor-pointer transition-all hover:shadow-md ${activeFilter === 'short' ? 'ring-2 ring-orange-500' : ''}`}
          onClick={() => fetchFilteredHistory('short')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Short Sessions</CardTitle>
            <Clipboard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.short_sessions}</div>
            <p className="text-xs text-muted-foreground">Click to view &lt; 3min sessions</p>
          </CardContent>
        </Card>
        
        <Card className='bg-purple-50'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Session Duration</CardTitle>
            <AlignVerticalSpaceBetween className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avg_session_duration}m</div>
            <p className="text-xs text-muted-foreground">Average duration</p>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>Login History ({totalCount})</span>
              {activeFilter !== 'all' && (
                <Badge variant="secondary">
                  {activeFilter === 'current' ? 'Current Sessions' : 
                   activeFilter === 'unique' ? 'Unique Logins Today' : 
                   activeFilter === 'short' ? 'Short Sessions' :
                   'Filtered View'}
                </Badge>
              )}
            </div>
            {activeFilter !== 'all' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => fetchFilteredHistory('all')}
              >
                Show All
              </Button>
            )}
          </CardTitle>
          
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="flex-1">
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
            </div>
            
            <div className="flex gap-2">
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">All Branches</option>
                {BRANCHES.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </select>
              
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">All Departments</option>
                {TRAINEE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex gap-2">
              <div>
                <Label htmlFor="start-date" className="text-xs">From</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-40"
                />
              </div>
              
              <div>
                <Label htmlFor="end-date" className="text-xs">To</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-40"
                />
              </div>
              
              <Button
                onClick={applyDateFilter}
                className="mt-4"
                disabled={!startDate && !endDate}
              >
                Apply
              </Button>
              
              <Button
                variant="outline"
                onClick={clearFilters}
                className="mt-4"
              >
                Clear
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {tableLoading ? (
            <div className="space-y-2">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Login Time</TableHead>
                  <TableHead>Logout Time</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loginHistory.map((login: any) => {
                  // Extract logout time from device_type if present
                  let logoutTime = login.logout_time;
                  let logoutDisplay = logoutTime;
                  
                  if (login.device_type && login.device_type.includes('Logout:')) {
                    const logoutTimestamp = login.device_type.split('Logout: ')[1];
                    logoutTime = logoutTimestamp;
                    // Format logout timestamp like login time
                    try {
                      // Handle ISO format properly
                      const logoutDate = new Date(logoutTimestamp);
                      if (!isNaN(logoutDate.getTime())) {
                        logoutDisplay = logoutDate.toLocaleString();
                      } else {
                        logoutDisplay = logoutTimestamp; // Fallback to raw timestamp
                      }
                    } catch {
                      logoutDisplay = logoutTimestamp;
                    }
                  }
                  
                  // Check if session is active
                  const isActive = logoutTime === 'N/A' || logoutTime === 'Active' || 
                                 (login.duration && login.duration.includes('(active)'));
                  
                  // Calculate real-time duration or use backend duration
                  const realTimeDuration = calculateDuration(login.login_time, logoutTime, isActive);
                  const displayDuration = realTimeDuration || login.duration;
                  
                  return (
                    <TableRow key={login.id}>
                      <TableCell className="font-medium">{login.name}</TableCell>
                      <TableCell>{login.email}</TableCell>
                      <TableCell>{login.phone}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{login.department.toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>{formatBranch(login.branch)}</TableCell>
                      <TableCell>{new Date(login.login_time).toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={logoutTime === 'N/A' || logoutTime === 'Active' ? 'default' : 'secondary'}>
                          {logoutDisplay}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isActive ? 'default' : 'outline'}>
                          {displayDuration}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{login.ip_address}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-4 border-t">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages} ({loginHistory.length} items)
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchLoginHistory(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchLoginHistory(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      <div className="text-xs text-gray-500 mt-4">
        📊 Stats refresh every 10 seconds • Current Sessions update in real-time
      </div>
    </div>
  );
}