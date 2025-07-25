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

interface Lesson {
  id: string;
  title: string;
  slug: string;
  content: string;
  module_id: string;
  order: number;
  estimated_time: number;
  requiredFor: string[];
}

interface Module {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: string;
  requiredFor: string[];
  order: number;
  lessons: Lesson[];
}

interface EditContentFormProps {
  type: 'module' | 'lesson';
  data: Module | Lesson;
  onUpdate: (updatedData: Module | Lesson) => void;
  onCancel: () => void;
  modules?: Module[];
}

export function EditContentForm({ type, data, onUpdate, onCancel, modules = [] }: EditContentFormProps) {
  const [formData, setFormData] = useState(type === 'module' ? {
    title: (data as Module).title || '',
    description: (data as Module).description || '',
    type: (data as Module).type || 'specialized',
    requiredFor: Array.isArray((data as Module).requiredFor) ? (data as Module).requiredFor : ['all'],
  } : {
    title: (data as Lesson).title || '',
    content: (data as Lesson).content || '',
    module_id: (data as Lesson).module_id || '',
    estimated_time: (data as Lesson).estimated_time?.toString() || '',
    requiredFor: Array.isArray((data as Lesson).requiredFor) ? (data as Lesson).requiredFor : ['all'],
  });
  const [loadingUpdate, setLoadingUpdate] = useState(false)

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const roles = ['all', 'loan_officer', 'team_leader', 'quality_assurance', 'other'];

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

    if (!formData.title || (type === 'lesson' && (!formData.content || !formData.module_id))) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setLoadingUpdate(true)
    try {
      if (type === 'module') {
        const moduleData = {
          title: formData.title,
          slug: generateSlug(formData.title),
          description: formData.description,
          type: formData.type,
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
          content: formData.content,
          module_id: formData.module_id,
          order: (data as Lesson).order,
          estimated_time: parseInt(formData.estimated_time) || 0,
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
      setLoadingUpdate(false)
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
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value })}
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
          ) : (
            <div className="space-y-2">
              <Label htmlFor="module">Module *</Label>
              <Select
                value={formData.module_id}
                onValueChange={(value) => setFormData({ ...formData, module_id: value })}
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
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the module..."
              rows={3}
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="content">Content (Markdown) *</Label>
            <Textarea
              id="content"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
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
              value={formData.estimatedTime}
              onChange={(e) => setFormData({ ...formData, estimatedTime: e.target.value })}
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

        <div className="flex space-x-2">
          <Button onClick={handleSubmit} className="w-full">Save Changes</Button>
          <Button onClick={onCancel} variant="outline" className="w-full">Cancel</Button>
        </div>
      </CardContent>
      )}
    </Card>
  );
}