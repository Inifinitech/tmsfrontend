"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Loading from './loadingcomponents';
import toast from 'react-hot-toast';
import { Edit } from 'lucide-react';
import { Lesson, Module, Policy } from '@/app/types';

type ModuleType = 'specialized' | 'general' | 'compliance' | 'introductory';

interface ModuleFormData {
  title: string;
  description: string;
  type: ModuleType;
  requiredFor: string[];
}

interface LessonFormData {
  title: string;
  content: string;
  module_id: string;
  estimatedTime: string;
  requiredFor: string[];
}

interface PolicyFormData {
  title: string;
  content: string;
  department: string;
  order: number;
}

interface EditContentFormProps {
  type: 'module' | 'lesson' | 'policy';
  data: Module | Lesson | Policy;
  onUpdate: (updatedData: Module | Lesson | Policy) => void;
  onCancel: () => void;
  modules?: Module[];
}

export default function EditContentForm({ type, data, onUpdate, onCancel, modules = [] }: EditContentFormProps) {

  const [formData, setFormData] = useState<ModuleFormData | LessonFormData | PolicyFormData>(() => {
    if (type === 'module') {
      const module = data as Module;
      const form: ModuleFormData = {
        title: module.title || '',
        description: module.description || '',
        type: module.type as ModuleType || 'specialized',
        requiredFor: Array.isArray(module.requiredFor) ? module.requiredFor : ['all'],
      };
      return form;
    } else if (type === 'lesson') {
      const lesson = data as Lesson;
      const form: LessonFormData = {
        title: lesson.title || '',
        content: lesson.content || '',
        module_id: lesson.module_id || '',
        estimatedTime: lesson.estimated_time?.toString() || '',
        requiredFor: Array.isArray(lesson.requiredFor) ? lesson.requiredFor : ['all'],
      };
      return form;
    } else {
      // type === 'policy'
      const policy = data as Policy;
      const form: PolicyFormData = {
        title: policy.title || '',
        content: policy.content || '',
        department: policy.department || 'all',
        order: policy.order || 0,
      };
      return form;
    }
  });

  const [loadingUpdate, setLoadingUpdate] = useState(false);

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const roles = ['all', 'loan_officer', 'team_leader', 'quality_assurance', 'bdo', 'collection_officer', 'operations', 'finance', 'call_centre', 'regional_manager', 'compliance', 'training_officer', 'surge', 'hr', 'other'];

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleSubmit = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      toast.error('Authentication required.');
      return;
    }

    if (!formData.title || 
        (type === 'lesson' && (!('content' in formData) || !formData.content || !((formData as LessonFormData).module_id))) ||
        (type === 'policy' && (!('content' in formData) || !(formData as PolicyFormData).content))) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setLoadingUpdate(true);
    try {
      if (type === 'module') {
        const moduleData = {
          title: formData.title,
          slug: generateSlug(formData.title),
          description: (formData as ModuleFormData).description,
          type: (formData as ModuleFormData).type,
          required_for: (formData as ModuleFormData).requiredFor.length > 0 ? (formData as ModuleFormData).requiredFor : ['all'],
          order: (data as Module).order,
        };

        const response = await fetch(`${api}/modules/${(data as Module).id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(moduleData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to update module');
        }

        const updatedModule = await response.json();
        onUpdate(updatedModule);
      } else if (type === 'lesson') {
        const lessonData = {
          title: formData.title,
          slug: generateSlug(formData.title),
          content: (formData as LessonFormData).content,
          module_id: (formData as LessonFormData).module_id,
          order: (data as Lesson).order,
          estimated_time: parseInt((formData as LessonFormData).estimatedTime ?? '') || 0,
          required_for: (formData as LessonFormData).requiredFor.length > 0 ? (formData as LessonFormData).requiredFor : ['all'],
        };

        const response = await fetch(`${api}/lessons/${(data as Lesson).id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(lessonData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to update lesson');
        }

        const updatedLesson = await response.json();
        onUpdate(updatedLesson);
      } else { // type === 'policy'
        const policyData = {
          title: (formData as PolicyFormData).title,
          content: (formData as PolicyFormData).content,
          department: (formData as PolicyFormData).department,
          order: (formData as PolicyFormData).order,
        };

        const response = await fetch(`${api}/policies/${(data as Policy).id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(policyData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Failed to update policy');
        }

        const updatedPolicy = await response.json();
        onUpdate(updatedPolicy);
      }
    } catch (error: any) {
      console.error(`Update ${type} error:`, error);
      toast.error(error.message || `Failed to update ${type}`);
    } finally {
      setLoadingUpdate(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Edit className="w-5 h-5" />
          <span>Edit {type === 'module' ? 'Module' : type === 'lesson' ? 'Lesson' : 'Policy'}</span>
        </CardTitle>
        <CardDescription>Update the details for the selected {type}</CardDescription>
      </CardHeader>
      {loadingUpdate ? (
        <div className="min-h-screen flex items-center justify-center bg-white">
          <Loading />
        </div>
      ) : (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder={`Enter ${type} title`}
              />
            </div>
            {type === 'module' ? (
              <div className="space-y-2">
                <Label htmlFor="type">Module Type</Label>
                <Select
                  value={(formData as ModuleFormData).type}
                  onValueChange={(value: ModuleType) =>
                    setFormData({ ...formData, type: value } as ModuleFormData)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {['specialized', 'general', 'compliance', 'introductory'].map((moduleType) => (
                      <SelectItem key={moduleType} value={moduleType}>
                        {moduleType.charAt(0).toUpperCase() + moduleType.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : type === 'lesson' ? (
              <div className="space-y-2">
                <Label htmlFor="module">Module *</Label>
                <Select
                  value={(formData as LessonFormData).module_id}
                  onValueChange={(value) => setFormData({ ...formData, module_id: value } as LessonFormData)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select module" />
                  </SelectTrigger>
                  <SelectContent>
                    {modules.map((module) => (
                      <SelectItem key={module.id} value={module.id}>
                        {module.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              // Policy specific field
              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <Select
                  value={(formData as PolicyFormData).department}
                  onValueChange={(value) => setFormData({ ...formData, department: value } as PolicyFormData)}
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
            )}
          </div>

          {(type === 'module' || type === 'lesson') && (
            <div className="space-y-2">
              <Label htmlFor={type === 'module' ? 'description' : 'content'}>
                {type === 'module' ? 'Description' : 'Content (Markdown) *'}
              </Label>
              <Textarea
                id={type === 'module' ? 'description' : 'content'}
                value={type === 'module' 
                  ? (formData as ModuleFormData).description
                  : (formData as LessonFormData).content
                }
                onChange={(e) => {
                  if (type === 'module') {
                    setFormData({ ...formData, description: e.target.value } as ModuleFormData);
                  } else {
                    setFormData({ ...formData, content: e.target.value } as LessonFormData);
                  }
                }}
                placeholder={type === 'module' 
                  ? 'Describe the module...' 
                  : 'Enter lesson content in Markdown...'
                }
                rows={type === 'module' ? 3 : 6}
              />
            </div>
          )}

          {type === 'policy' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  value={(formData as PolicyFormData).content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value } as PolicyFormData)
                  }
                  placeholder="Enter policy content in Markdown..."
                  rows={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order">Order</Label>
                <Input
                  id="order"
                  type="number"
                  value={(formData as PolicyFormData).order}
                  onChange={(e) =>
                    setFormData({ ...formData, order: parseInt(e.target.value) || 0 } as PolicyFormData)
                  }
                  placeholder="0"
                />
              </div>
            </>
          )}

          {type === 'lesson' && (
            <div className="space-y-2">
              <Label htmlFor="estimatedTime">Estimated Time (minutes)</Label>
              <Input
                id="estimatedTime"
                type="number"
                value={(formData as LessonFormData).estimatedTime}
                onChange={(e) =>
                  setFormData({ ...formData, estimatedTime: e.target.value } as LessonFormData)
                }
                placeholder="30"
              />
            </div>
          )}

          {(type === 'module' || type === 'lesson') && (
            <div className="space-y-2">
              <Label>Required For</Label>
              <div className="flex flex-wrap gap-2">
                {roles.map((role) => (
                  <Badge
                    key={role}
                    variant={(formData as ModuleFormData | LessonFormData).requiredFor.includes(role) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => {
                      const updated = (formData as ModuleFormData | LessonFormData).requiredFor.includes(role)
                        ? (formData as ModuleFormData | LessonFormData).requiredFor.filter((r) => r !== role)
                        : [...(formData as ModuleFormData | LessonFormData).requiredFor, role];
                      setFormData({ ...formData, requiredFor: updated } as ModuleFormData | LessonFormData);
                    }}
                  >
                    {role.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex space-x-2 overflow-x-auto">
            <Button onClick={handleSubmit} className="flex-1">
              Save Changes
            </Button>
            <Button onClick={onCancel} variant="outline">
              Cancel
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}