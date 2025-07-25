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

export function Communications() {
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    message: '',
    content: '',
    recipients: 'all',
    priority: 'normal',
    time_span: 1
  });

  const [loading, setLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${api}/announcements`, {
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
      const response = await fetch(`${api}/announcements`, {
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
      setAnnouncementForm({
        title: '',
        message: '',
        content: '',
        recipients: 'all',
        priority: 'normal',
        time_span: 1
      });
      fetchAnnouncements();
    } catch (error: any) {
      toast.error(error.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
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
          <CardTitle>Send Announcement</CardTitle>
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
            <select
              className="w-full border border-gray-300 rounded-md p-2"
              value={announcementForm.recipients}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, recipients: e.target.value })}
            >
              <option value="all">All</option>
              <option value="loan_officer">Loan Officers</option>
              <option value="field_officer">Field Officers</option>
              <option value="teller">Tellers</option>
            </select>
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
          <Button onClick={sendAnnouncement} disabled={submitting}>
            {submitting ? 'Sending...' : 'Send'}
          </Button>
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
                  <Badge className={getPriorityColor(announcement.priority)}>
                    {announcement.priority.charAt(0).toUpperCase() + announcement.priority.slice(1)}
                  </Badge>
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
    </div>
  );
}
