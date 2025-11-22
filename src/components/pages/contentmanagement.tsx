"use client";

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/app/context/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Loading from './loadingcomponents';
import toast from 'react-hot-toast';
import { Upload, Edit, BookOpen, Mic, FileText } from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import EditContentForm from './editcontentform';
import { Lesson, Module, Policy } from '@/app/types';

function ExistingMaterialsTabSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(4)].map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between p-4 border rounded-lg"
        >
          <div className="flex items-center space-x-4">
            <BookOpen className='text-blue-500' width={32} height={32} />
            <div className="space-y-2">
              <Skeleton width={192} height={16} />
              <div className="flex items-center space-x-4">
                <Skeleton width={80} height={12} />
                <Skeleton width={4} height={4} borderRadius={9999} />
                <Skeleton width={128} height={12} />
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Skeleton width={64} height={24} borderRadius={12} />
            <Skeleton width={32} height={32} borderRadius={6} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ExistingLessonsTabSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(4)].map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between p-4 border rounded-lg"
        >
          <div className="flex items-center space-x-4">
            <BookOpen className='text-blue-500' width={32} height={32} />
            <div className="space-y-2">
              <Skeleton width={192} height={16} />
              <div className="flex items-center space-x-4">
                <Skeleton width={80} height={12} />
                <Skeleton width={4} height={4} borderRadius={9999} />
                <Skeleton width={128} height={12} />
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Skeleton width={64} height={24} borderRadius={12} />
            <Skeleton width={32} height={32} borderRadius={6} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ExistingPoliciesTabSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(4)].map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between p-4 border rounded-lg"
        >
          <div className="flex items-center space-x-4">
            <FileText className='text-blue-500' width={32} height={32} />
            <div className="space-y-2">
              <Skeleton width={192} height={16} />
              <div className="flex items-center space-x-4">
                <Skeleton width={80} height={12} />
                <Skeleton width={4} height={4} borderRadius={9999} />
                <Skeleton width={128} height={12} />
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Skeleton width={64} height={24} borderRadius={12} />
            <Skeleton width={32} height={32} borderRadius={6} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ContentManagement() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('materials');
  const [existingMaterials, setExistingMaterials] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false)
  const [loadingLessons, setLoadingLessons] = useState(false)
  const [loadingPolicies, setLoadingPolicies] = useState(false)
  const [loadingCreate, setLoadingCreate] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    requiredFor: [] as string[],
    type: 'specialized',
  });
  const [lessonForm, setLessonForm] = useState({
    title: '',
    content: '',
    module: '',
    estimated_time: '',
    requiredFor: [] as string[],
  });
  const [policyForm, setPolicyForm] = useState({
    title: '',
    content: '',
    department: 'all',
    order: 0,
  });
  const [editingContent, setEditingContent] = useState<{ type: 'module' | 'lesson' | 'policy'; data: Module | Lesson | Policy } | null>(null);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const roles = ['all', 'loan_officer', 'team_leader', 'quality_assurance', 'bdo', 'collection_officer', 'operations', 'finance', 'call_centre', 'regional_manager', 'surge', 'hr', 'other'];

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) return;

    const fetchModules = async () => {

      setLoadingMaterials(true)
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) throw new Error('No token found');
        const response = await fetch(`${api}/modules`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to fetch modules');
        }
        const data = await response.json();
        setExistingMaterials(data.map((module: any) => ({
          ...module,
          requiredFor: Array.isArray(module.requiredFor) ? module.requiredFor : ['all'],
          lessons: Array.isArray(module.lessons) ? module.lessons : [],
        })));
      } catch (error) {
        console.error('Fetch modules error:', error);
        toast.error('Failed to load modules');
      } finally {
        setLoadingMaterials(false)
      }
    };
    
    const fetchPolicies = async () => {
      setLoadingPolicies(true);
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) throw new Error('No token found');
        const response = await fetch(`${api}/policies/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to fetch policies');
        }
        const data = await response.json();
        setPolicies(data);
      } catch (error) {
        console.error('Fetch policies error:', error);
        toast.error('Failed to load policies');
      } finally {
        setLoadingPolicies(false);
      }
    };
    
    fetchModules();
    fetchPolicies();
  }, [user, api]);

  useEffect(() => {
    if (activeSubTab === 'editor' && existingMaterials.length > 0 && !lessonForm.module) {
      setLessonForm((prev) => ({ ...prev, module: existingMaterials[0].id }));
    }
  }, [activeSubTab, existingMaterials]);

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin') || !lessonForm.module) {
      setLessons([]);
      return;
    }

    const fetchLessons = async () => {
      
      setLoadingLessons(true)
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) throw new Error('No token found');
        // console.log(`Fetching lessons for module_id: ${lessonForm.module}`);
        const response = await fetch(`${api}/modules/${lessonForm.module}/lessons`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to fetch lessons');
        }
        const data = await response.json();
        // console.log('Lessons fetched:', data);
        setLessons(data.map((lesson: any) => ({
          ...lesson,
          requiredFor: Array.isArray(lesson.requiredFor) ? lesson.requiredFor : ['all'],
        })));
      } catch (error) {
        console.error('Fetch lessons error:', error);
        toast.error('Failed to load lessons');
      } finally {
        setLoadingLessons(false)
      }
    };
    fetchLessons();
  }, [user, lessonForm.module, api]);

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleUpload = async () => {
    if (!uploadForm.title) {
      toast.error('Please fill in required fields.');
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      toast.error('Authentication required.');
      return;
    }

    const slug = generateSlug(uploadForm.title);
    if (existingMaterials.some((m) => m.slug === slug)) {
      toast.error('Module with this title already exists.');
      return;
    }

    const newModule: Omit<Module, 'id' | 'lessons'> & { lessons: [] } = {
      title: uploadForm.title,
      slug,
      description: uploadForm.description,
      type: uploadForm.type,
      requiredFor: uploadForm.requiredFor.length > 0 ? uploadForm.requiredFor : ['all'],
      order: existingMaterials.length + 1,
      lessons: [],
    };

    setLoadingCreate(true)
    try {
      const response = await fetch(`${api}/modules`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...newModule, required_for: newModule.requiredFor }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create module');
      }

      const createdModule = await response.json();
      setExistingMaterials([...existingMaterials, {
        ...createdModule,
        requiredFor: Array.isArray(createdModule.requiredFor) ? createdModule.requiredFor : ['all'],
        lessons: Array.isArray(createdModule.lessons) ? createdModule.lessons : [],
      }]);
      toast.success('Training material uploaded successfully.');

      setUploadForm({
        title: '',
        description: '',
        requiredFor: [],
        type: 'specialized',
      });
    } catch (error: any) {
      console.error('Create module error:', error);
      toast.error(error.message || 'Failed to create module');
    } finally {
      setLoadingCreate(false)
    }
  };

  const handleAddLesson = async () => {
    if (!lessonForm.title || !lessonForm.module || !lessonForm.content) {
      toast.error('Please fill in required fields (title, module, content).');
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      toast.error('Authentication required.');
      return;
    }

    const newLesson = {
      title: lessonForm.title,
      slug: generateSlug(lessonForm.title),
      content: lessonForm.content,
      module_id: lessonForm.module,
      order: lessons.filter((l) => l.module_id === lessonForm.module).length + 1,
      estimated_time: parseInt(lessonForm.estimated_time) || 0,
      required_for: lessonForm.requiredFor.length > 0 ? lessonForm.requiredFor : ['all'],
    };

    setLoadingCreate(true)
    try {
      const response = await fetch(`${api}/lessons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newLesson),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create lesson');
      }

      const createdLesson = await response.json();
      setLessons([...lessons, {
        ...createdLesson,
        requiredFor: Array.isArray(createdLesson.requiredFor) ? createdLesson.requiredFor : ['all'],
      }]);
      setExistingMaterials(
        existingMaterials.map((m) =>
          m.id === lessonForm.module
            ? { ...m, lessons: [...m.lessons, {
                ...createdLesson,
                requiredFor: Array.isArray(createdLesson.requiredFor) ? createdLesson.requiredFor : ['all'],
              }] }
            : m
        )
      );
      toast.success('Lesson added successfully.');

      setLessonForm({
        title: '',
        content: '',
        module: lessonForm.module,
        estimated_time: '',
        requiredFor: [],
      });
    } catch (error: any) {
      console.error('Create lesson error:', error);
      toast.error(error.message || 'Failed to create lesson');
    } finally {
      setLoadingCreate(false)
    }
  };

  const handleAddPolicy = async () => {
    if (!policyForm.title || !policyForm.content) {
      toast.error('Please fill in required fields (title and content).');
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      toast.error('Authentication required.');
      return;
    }

    const newPolicy = {
      title: policyForm.title,
      content: policyForm.content,
      department: policyForm.department,
      order: policyForm.order,
    };

    setLoadingCreate(true);
    try {
      const response = await fetch(`${api}/policies/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newPolicy),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create policy');
      }

      const createdPolicy = await response.json();
      setPolicies([...policies, createdPolicy]);
      toast.success('Policy added successfully.');

      setPolicyForm({
        title: '',
        content: '',
        department: 'all',
        order: 0,
      });
    } catch (error: any) {
      console.error('Create policy error:', error);
      toast.error(error.message || 'Failed to create policy');
    } finally {
      setLoadingCreate(false);
    }
  };

  const handleUpdateContent = (updatedData: Module | Lesson | Policy) => {
    if ('module_id' in updatedData) {
      const updatedLesson = {
        ...updatedData,
        requiredFor: Array.isArray(updatedData.requiredFor) ? updatedData.requiredFor : ['all'],
      };
      setLessons(lessons.map((l) => (l.id === updatedLesson.id ? updatedLesson : l)));
      setExistingMaterials(
        existingMaterials.map((m) =>
          m.id === updatedLesson.module_id
            ? { ...m, lessons: m.lessons.map((l) => (l.id === updatedLesson.id ? updatedLesson : l)) }
            : m
        )
      );
      toast.success('Lesson updated successfully.');
    } else if ('department' in updatedData) { // This is a Policy
      const updatedPolicy = {
        ...updatedData,
      };
      setPolicies(policies.map((p) => (p.id === updatedPolicy.id ? updatedPolicy : p)));
      toast.success('Policy updated successfully.');
    } else { // This is a Module
      const updatedModule = {
        ...updatedData,
        requiredFor: Array.isArray(updatedData.requiredFor) ? updatedData.requiredFor : ['all'],
        lessons: Array.isArray(updatedData.lessons) ? updatedData.lessons : [],
      };
      setExistingMaterials(existingMaterials.map((m) => (m.id === updatedModule.id ? updatedModule : m)));
      toast.success('Module updated successfully.');
    }
    setEditingContent(null);
  };

  // const learningPaths = [
  //   { id: 1, name: 'Loan Officer Path', modules: 6, trainees: 12, completion: '78%' },
  //   { id: 2, name: 'Team Leader Path', modules: 5, trainees: 5, completion: '85%' },
  //   { id: 3, name: 'QA Specialist Path', modules: 4, trainees: 3, completion: '92%' },
  // ];

  return (
    <div className="space-y-6">
      {editingContent ? (
        <EditContentForm
          type={editingContent.type}
          data={editingContent.data}
          onUpdate={handleUpdateContent}
          onCancel={() => setEditingContent(null)}
          modules={existingMaterials}
        />
      ) : (
        <>
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'materials', label: 'Training Materials', icon: Upload },
                { id: 'editor', label: 'Content Editor', icon: Edit },
                { id: 'policies', label: 'Department Policies', icon: FileText },
                // { id: 'paths', label: 'Learning Paths', icon: Target },
                // { id: 'schedule', label: 'Assignments', icon: Calendar },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeSubTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {activeSubTab === 'materials' && (
            <div className="space-y-6">
              <Card className='bg-cyan-50'>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Upload className="w-5 h-5" />
                    <span>Upload New Training Material</span>
                  </CardTitle>
                  <CardDescription>Add new courses, documents, videos, or interactive content</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Content Title *</Label>
                      <Input
                        id="title"
                        value={uploadForm.title}
                        onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                        placeholder="Enter content title"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={uploadForm.description}
                      onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                      placeholder="Describe the training content..."
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Module Type</Label>
                      <Select
                        value={uploadForm.type}
                        onValueChange={(value) => setUploadForm({ ...uploadForm, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {['specialized', 'general', 'compliance', 'introductory'].map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Required For</Label>
                    <div className="flex flex-wrap gap-2">
                      {roles.map((role) => (
                        <Badge
                          key={role}
                          variant={uploadForm.requiredFor.includes(role) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => {
                            const updated = uploadForm.requiredFor.includes(role)
                              ? uploadForm.requiredFor.filter((r) => r !== role)
                              : [...uploadForm.requiredFor, role];
                            setUploadForm({ ...uploadForm, requiredFor: updated });
                          }}
                        >
                          {role.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Button onClick={handleUpload} className="w-full" disabled={loadingCreate}>
                    {loadingCreate ? 'Uploading...' : 'Upload Training Material'}
                  </Button>
                </CardContent>
              </Card>
              

              <Card className='bg-purple-50'>
                <CardHeader>
                  <CardTitle>Existing Training Materials</CardTitle>
                  <CardDescription>Manage your uploaded content</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingMaterials ? (
                    <ExistingMaterialsTabSkeleton />
                  ) : existingMaterials.length === 0 ? (
                    <p className="text-gray-500">No modules available.</p>
                  ) : (
                    <div className="space-y-4">
                      {existingMaterials.map((material) => (
                        <div key={material.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <BookOpen className="w-8 h-8 text-blue-500" />
                            <div>
                              <h4 className="font-medium">{material.title}</h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-500">
                                <span>{material.type ? material.type.charAt(0).toUpperCase() + material.type.slice(1) : 'N/A'}</span>
                                <span>•</span>
                                <span>{material.requiredFor.join(', ')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={material.lessons.length > 0 ? 'default' : 'secondary'}>
                              {material.lessons.length > 0 ? 'Active' : 'Draft'}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingContent({ type: 'module', data: material })}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Content Editor Tab */}
          {activeSubTab === 'editor' && (
            <div className="space-y-6">
              <Card className='bg-cyan-100'>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Edit className="w-5 h-5" />
                    <span>Create New Lesson</span>
                  </CardTitle>
                  <CardDescription>Add lessons to existing training modules</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lesson-title">Lesson Title *</Label>
                      <Input
                        id="lesson-title"
                        value={lessonForm.title}
                        onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                        placeholder="Enter lesson title"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lesson-module">Module *</Label>
                      <Select
                        value={lessonForm.module}
                        onValueChange={(value) => setLessonForm({ ...lessonForm, module: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select module" />
                        </SelectTrigger>
                        <SelectContent>
                          {existingMaterials.map((module) => (
                            <SelectItem key={module.id} value={module.id}>
                              {module.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lesson-content">Content*</Label>
                    <Textarea
                      id="lesson-content"
                      value={lessonForm.content}
                      onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                      placeholder="Enter lesson content in Markdown..."
                      rows={6}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lesson-time">Estimated Time (minutes)</Label>
                      <Input
                        id="lesson-time"
                        type="number"
                        value={lessonForm.estimated_time}
                        onChange={(e) => setLessonForm({ ...lessonForm, estimated_time: e.target.value })}
                        placeholder="30"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Required For</Label>
                      <div className="flex flex-wrap gap-2">
                        {roles.map((role) => (
                          <Badge
                            key={role}
                            variant={lessonForm.requiredFor.includes(role) ? 'default' : 'outline'}
                            className="cursor-pointer"
                            onClick={() => {
                              const updated = lessonForm.requiredFor.includes(role)
                                ? lessonForm.requiredFor.filter((r) => r !== role)
                                : [...lessonForm.requiredFor, role];
                              setLessonForm({ ...lessonForm, requiredFor: updated });
                            }}
                          >
                            {role.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Button onClick={handleAddLesson} className="w-full" disabled={loadingCreate}>
                    {loadingCreate ? 'Adding...' : 'Add Lesson'}
                  </Button>
                </CardContent>
              </Card>

              <Card className='bg-emerald-50'>
                <CardHeader>
                  <CardTitle>Existing Lessons</CardTitle>
                  <CardDescription>Manage lessons for selected module</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingLessons ? (
                    <ExistingLessonsTabSkeleton />
                  ) : existingMaterials.length === 0 ? (
                    <p className="text-gray-500">No modules available. Create a module first.</p>
                  ) : lessonForm.module ? (
                    <div className="space-y-4">
                      {lessons.filter((l) => l.module_id === lessonForm.module).map((lesson) => (
                        <div key={lesson.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <BookOpen className="w-8 h-8 text-blue-500" />
                            <div>
                              <h4 className="font-medium">{lesson.title}</h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-500">
                                <span>{lesson.estimated_time} min</span>
                                <span>•</span>
                                <span>{lesson.requiredFor.join(', ')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="default">Active</Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingContent({ type: 'lesson', data: lesson })}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {lessons.filter((l) => l.module_id === lessonForm.module).length === 0 && (
                        <p className="text-gray-500">No lessons for this module.</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500">Select a module to view lessons.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeSubTab === 'policies' && (
            <div className="space-y-6">
              <Card className='bg-cyan-100'>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="w-5 h-5" />
                    <span>Create New Policy</span>
                  </CardTitle>
                  <CardDescription>Define a new department policy</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="policy-title">Policy Title *</Label>
                    <Input
                      id="policy-title"
                      value={policyForm.title}
                      onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })}
                      placeholder="Enter policy title"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="policy-content">Content*</Label>
                    <Textarea
                      id="policy-content"
                      value={policyForm.content}
                      onChange={(e) => setPolicyForm({ ...policyForm, content: e.target.value })}
                      placeholder="Enter policy content in Markdown..."
                      rows={6}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="policy-department">Department *</Label>
                      <Select
                        value={policyForm.department}
                        onValueChange={(value) => setPolicyForm({ ...policyForm, department: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Departments</SelectItem>
                          {roles.filter(role => role !== 'all').map((role) => (
                            <SelectItem key={role} value={role}>
                              {role.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="policy-order">Order</Label>
                      <Input
                        id="policy-order"
                        type="number"
                        value={policyForm.order}
                        onChange={(e) => setPolicyForm({ ...policyForm, order: parseInt(e.target.value) || 0 })}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <Button onClick={handleAddPolicy} className="w-full" disabled={loadingCreate}>
                    {loadingCreate ? 'Adding...' : 'Add Policy'}
                  </Button>
                </CardContent>
              </Card>

              <Card className='bg-purple-50'>
                <CardHeader>
                  <CardTitle>Existing Policies</CardTitle>
                  <CardDescription>Manage department policies</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingPolicies ? (
                    <ExistingPoliciesTabSkeleton />
                  ) : policies.length === 0 ? (
                    <p className="text-gray-500">No policies available.</p>
                  ) : (
                    <div className="space-y-4">
                      {policies.map((policy) => (
                        <div key={policy.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <FileText className="w-8 h-8 text-blue-500" />
                            <div>
                              <h4 className="font-medium">{policy.title}</h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-500">
                                <span>{policy.department === 'all' ? 'All Departments' : policy.department.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}</span>
                                <span>•</span>
                                <span>Order: {policy.order}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="default">Active</Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingContent({ type: 'policy', data: policy })}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
