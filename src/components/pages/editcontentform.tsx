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
import { Lesson, Module } from '@/app/types';

// Define possible module types
type ModuleType = 'specialized' | 'general' | 'compliance' | 'introductory';

// Define form data types for module and lesson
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

interface EditContentFormProps {
  type: 'module' | 'lesson';
  data: Module | Lesson;
  onUpdate: (updatedData: Module | Lesson) => void;
  onCancel: () => void;
  modules?: Module[];
}

export default function EditContentForm({ type, data, onUpdate, onCancel, modules = [] }: EditContentFormProps) {
  // Initialize formData based on type
const [formData, setFormData] = useState<ModuleFormData | LessonFormData>(() => {
  if (type === 'module') {
    const module = data as Module;
    const form: ModuleFormData = {
      title: module.title || '',
      description: module.description || '',
      type: module.type as ModuleType || 'specialized',
      requiredFor: Array.isArray(module.requiredFor) ? module.requiredFor : ['all'],
    };
    return form;
  } else {
    const lesson = data as Lesson;
    const form: LessonFormData = {
      title: lesson.title || '',
      content: lesson.content || '',
      module_id: lesson.module_id || '',
      estimatedTime: lesson.estimated_time?.toString() || '',
      requiredFor: Array.isArray(lesson.requiredFor) ? lesson.requiredFor : ['all'],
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

    if (!formData.title || (type === 'lesson' && (!('content' in formData) || !formData.content || !formData.module_id))) {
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
          required_for: formData.requiredFor.length > 0 ? formData.requiredFor : ['all'],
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
      } else {
        const lessonData = {
          title: formData.title,
          slug: generateSlug(formData.title),
          content: (formData as LessonFormData).content,
          module_id: (formData as LessonFormData).module_id,
          order: (data as Lesson).order,
          estimated_time: parseInt((formData as LessonFormData).estimatedTime ?? '') || 0,
          required_for: formData.requiredFor.length > 0 ? formData.requiredFor : ['all'],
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
          <span>Edit {type === 'module' ? 'Module' : 'Lesson'}</span>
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
            ) : (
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
            )}
          </div>

          {type === 'module' ? (
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={(formData as ModuleFormData).description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value } as ModuleFormData)
                }
                placeholder="Describe the module..."
                rows={3}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="content">Content (Markdown) *</Label>
              <Textarea
                id="content"
                value={(formData as LessonFormData).content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value } as LessonFormData)
                }
                placeholder="Enter lesson content in Markdown..."
                rows={6}
              />
            </div>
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

          <div className="space-y-2">
            <Label>Required For</Label>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <Badge
                  key={role}
                  variant={formData.requiredFor.includes(role) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => {
                    const updated = formData.requiredFor.includes(role)
                      ? formData.requiredFor.filter((r) => r !== role)
                      : [...formData.requiredFor, role];
                    setFormData({ ...formData, requiredFor: updated });
                  }}
                >
                  {role.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </Badge>
              ))}
            </div>
          </div>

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