'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'react-hot-toast';
import Loading from './loadingcomponents';
import { Announcement } from '@/app/types';
import { Pencil, Trash2 } from 'lucide-react';
import { Select, SelectValue, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';

export default function Communications() {
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    message: '',
    content: '',
    recipients: 'all',
    priority: 'normal',
    time_span: 1
  });
  const [editAnnouncementId, setEditAnnouncementId] = useState<string | null>(null);
  const [deleteAnnouncementId, setDeleteAnnouncementId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

  const traineeTypes = [
    {value: 'all', label: 'All'},
    { value: 'loan_officer', label: 'Loan Officer' },
    { value: 'collection_officer', label: 'Collection Officer'},
    { value: 'team_leader', label: 'Team Leader' },
    { value: 'quality_assurance', label: 'Quality Assurance' },
    { value: 'bdo', label: 'BDO'},
    { value: 'operations', label: 'Operations' },
    { value: 'finance', label: 'Finance'},
    { value: 'call_center', label: 'Call Center'},
    { value: 'regional_manager', label: 'Regional Manager'},
    { value: 'it', label: 'IT'},
  ]

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${api}/announcements/`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) throw new Error('Failed to fetch announcements');
      const data = await res.json();
      setAnnouncements(data);
    } catch (err) {
      toast.error('Could not load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const sendAnnouncement = async () => {
    if (!announcementForm.title || !announcementForm.message || !announcementForm.time_span) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${api}/announcements/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(announcementForm)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to send announcement.");
      }

      toast.success("Announcement sent successfully.");
      resetForm();
      fetchAnnouncements();
    } catch (error: any) {
      toast.error('Something went wrong.');
      console.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateAnnouncement = async () => {
    if (!editAnnouncementId) return;
    if (!announcementForm.title || !announcementForm.message || !announcementForm.time_span) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${api}/announcements/${editAnnouncementId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(announcementForm)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to update announcement.");
      }

      toast.success("Announcement updated successfully.");
      resetForm();
      fetchAnnouncements();
    } catch (error: any) {
      toast.error("Something went wrong.");
      console.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteAnnouncement = async () => {
    if (!deleteAnnouncementId) return;
    try {
      setSubmitting(true);
      const response = await fetch(`${api}/announcements/${deleteAnnouncementId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to delete announcement.");
      }

      toast.success("Announcement deleted successfully.");
      setShowDeleteModal(false);
      setDeleteAnnouncementId(null);
      fetchAnnouncements();
    } catch (error: any) {
      toast.error("Something went wrong.");
      console.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setAnnouncementForm({
      title: '',
      message: '',
      content: '',
      recipients: 'all',
      priority: 'normal',
      time_span: 1
    });
    setEditAnnouncementId(null);
  };

  const handleEdit = (announcement: Announcement) => {
    setAnnouncementForm({
      title: announcement.title,
      message: announcement.message,
      content: announcement.content || '',
      recipients: announcement.recipients || 'all',
      priority: announcement.priority,
      time_span: announcement.time_span || 1
    });
    setEditAnnouncementId(announcement.id);
  };

  const handleDelete = (announcementId: string) => {
    setDeleteAnnouncementId(announcementId);
    setShowDeleteModal(true);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-[#16cc4cd5] text-white';
      case 'normal':
        return 'bg-blue-500 text-white';
      case 'low':
        return 'bg-gray-400 text-white';
      default:
        return 'bg-gray-200 text-black';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editAnnouncementId ? 'Edit Announcement' : 'Send Announcement'}</CardTitle>
          <CardDescription>Communicate with trainees via internal messages.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Title</Label>
            <Input
              value={announcementForm.title}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
            />
          </div>
          <div>
            <Label>Message</Label>
            <Textarea
              value={announcementForm.message}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
            />
          </div>
          <div>
            <Label>Content (Markdown supported)</Label>
            <Textarea
              value={announcementForm.content}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
              placeholder="Optional detailed content..."
            />
          </div>
          <div>
            <Label>Recipients</Label>
            <Select
              value={announcementForm.recipients}
              onValueChange={(value) => setAnnouncementForm({ ...announcementForm, recipients: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select recipient group" />
              </SelectTrigger>
              <SelectContent>
                {traineeTypes.map((r) => (
                  <SelectItem key={r.label} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Priority</Label>
            <select
              className="w-full border border-gray-300 rounded-md p-2"
              value={announcementForm.priority}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value as any })}
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <Label>Time Span (in days)</Label>
            <Input
              type="number"
              min={1}
              value={announcementForm.time_span}
              onChange={(e) =>
                setAnnouncementForm({ ...announcementForm, time_span: parseInt(e.target.value) })
              }
            />
          </div>
          <div className="flex space-x-2">
            <Button
              onClick={editAnnouncementId ? updateAnnouncement : sendAnnouncement}
              disabled={submitting}
            >
              {submitting ? 'Processing...' : editAnnouncementId ? 'Update' : 'Send'}
            </Button>
            {editAnnouncementId && (
              <Button variant="outline" onClick={resetForm} disabled={submitting}>
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Previous Announcements</CardTitle>
          <CardDescription>All announcements you've sent.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <Card className="min-h-screen flex items-center justify-center bg-white">
              <Loading />
            </Card>
          ) : announcements.length === 0 ? (
            <p>No announcements yet.</p>
          ) : (
            announcements.map((announcement) => (
              <div
                key={announcement.id}
                className="p-4 border rounded-lg shadow-sm bg-white space-y-1"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold">{announcement.title}</h4>
                  <div className="flex items-center space-x-2">
                    <Badge className={getPriorityColor(announcement.priority)}>
                      {announcement.priority.charAt(0).toUpperCase() + announcement.priority.slice(1)}
                    </Badge>
                    <div className='flex'>
                    <Button
                      variant="link"
                      size="sm"
                      className="text-blue-600 dark:text-blue-400"
                      onClick={() => handleEdit(announcement)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      className="text-red-600 dark:text-red-400"
                      onClick={() => handleDelete(announcement.id)}
                    >
                      <Trash2 />
                    </Button>
                    </div>
                  </div>
                </div>
                <p className="text-sm">{announcement.message}</p>
                <p className="text-xs text-muted-foreground">
                  Sent to: {announcement.recipients} •{' '}
                  {new Date(announcement.created_at).toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">
                  Expires at: {new Date(announcement.expires_at).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/80 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Confirm Deletion
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this announcement? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={deleteAnnouncement}
                disabled={submitting}
              >
                {submitting ? 'Deleting...' : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}