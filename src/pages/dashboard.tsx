"use client";

import { useState, useEffect } from 'react';
import { Sidebar } from '@/components/sidebar';
import { LessonViewer } from './lessonviewer';
import { Button } from '@/components/ui/button';
import { Menu, Bell } from 'lucide-react';
import { useLMS } from '@/app/context/lmscontext';
import { ExamViewer } from './examviewer';
import { NotificationPanel } from './notificationpanel';
import { Announcement } from '@/app/types';

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const { currentExam } = useLMS();
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    fetch(`${api}/announcements`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch announcements");
        return res.json();
      })
      .then((data) => setAnnouncements(data))
      .catch((err) => console.error(err));
  }, []);

  const handleNotifClick = () => {
    setNotifOpen(!notifOpen);
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        className="fixed inset-y-0 left-0 w-72 z-50"
      />
      
      <div className={`flex flex-col flex-1 lg:pl-72 transition-opacity duration-300 ${sidebarOpen ? 'lg:opacity-100 opacity-70 lg:transition-none' : 'opacity-100'}`}>
        <div className="lg:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="flex items-center space-x-2"
          >
            <Menu className="w-5 h-5" />
            <span className='text-xl font-bold text-gray-900 dark:text-white'>Newark-TMS Portal</span>
          </Button>

          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNotifClick}
              className="relative"
            >
              <Bell className="w-5 h-5 text-gray-800 dark:text-white" />
              {announcements.length > 0 && (
                <span className="absolute top-0 right-0 -mt-1 -mr-1 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {announcements.length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {notifOpen && <div className="px-4"><NotificationPanel announcements={announcements} /></div>}

        {!notifOpen && (
          currentExam ? <ExamViewer /> : <LessonViewer />
        )}
      </div>
    </div>
  );
}
