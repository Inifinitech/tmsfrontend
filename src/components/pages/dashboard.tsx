"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Sidebar from '@/components/sidebar';
import LessonViewer from './lessonviewer';
import { ExamViewer } from '../examviewer';
import { ResultsViewer } from '../resultsviewer';
import PolicyViewer from './policyviewer';
import NotificationPanel from './notificationpanel';
import { Button } from '@/components/ui/button';
import { Menu, Bell } from 'lucide-react';
import { useLMS } from '@/app/context/lmscontext';
import { useAuth } from '@/app/context/auth';
import { Announcement } from '@/app/types';
import logo from '../../../public/newark-svg.png'
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeComponent, setActiveComponent] = useState<"lesson" | "exam" | "results" | "policy">("lesson");
  const { currentExam } = useLMS();
  const { user } = useAuth();
  const router = useRouter()
  const baseWsUrl = 'wss://training.newarkfrontierstech.co.ke/tmsapp'
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      // console.error('No access token found');
      router.push('/login')
      return;
    }

    const fetchAnnouncements = async () => {
      try {
        const response = await fetch(`${api}/announcements/?render=html`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Failed to fetch announcements: ${response.statusText}`);
        const data = await response.json();
        setAnnouncements(data);

        const filteredAnnouncements = data.filter((a: Announcement) => {
          if (!user) return false;
          if (user.role === "admin" || user.role === "super_admin") return true;
          if (a.recipients === "all") return true;
          return a.recipients === user.traineeType;
        });

        const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
        const unread = filteredAnnouncements.filter((ann: Announcement) => !readAnnouncements.includes(String(ann.id))).length;
        setUnreadCount(unread);
      } catch (err) {
        console.error('Failed to fetch announcements:', err);
      }
    };

    fetchAnnouncements();

    const wsUrl = `${baseWsUrl}/ws/all?token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => console.log('Connected to WebSocket');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.event === 'announcement_created') {
        setAnnouncements((prev) => {
          // Avoid duplicates
          if (!prev.some((ann) => String(ann.id) === String(data.announcement.id))) {
            return [...prev, data.announcement];
          }
          return prev;
        });
        // Only increment unreadCount if announcement is relevant to user
        if (
          user &&
          (user.role === "admin" ||
           user.role === "super_admin" ||
           data.announcement.recipients === "all" ||
           data.announcement.recipients === user.traineeType)
        ) {
          setUnreadCount((prev) => {
            const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
            if (!readAnnouncements.includes(String(data.announcement.id))) {
              return prev + 1;
            }
            return prev;
          });
        }
      } else if (data.event === 'announcement_deleted') {
        setAnnouncements((prev) => prev.filter((ann) => String(ann.id) !== String(data.announcement_id)));
        // Only decrement unreadCount if deleted announcement was relevant and unread
        const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
        if (
          !readAnnouncements.includes(String(data.announcement_id)) &&
          announcements.some(
            (ann) =>
              String(ann.id) === String(data.announcement_id) &&
              (user &&
                (user.role === "admin" ||
                 user.role === "super_admin" ||
                 ann.recipients === "all" ||
                 ann.recipients === user.traineeType))
          )
        ) {
          setUnreadCount((prev) => Math.max(prev - 1, 0));
        }
      }
    };

    ws.onclose = () => console.log('WebSocket disconnected');
    ws.onerror = (error) => console.error('WebSocket error:', error);

    return () => ws.close();
  }, [user]); // Add user to dependencies to re-run if user changes

  const markAsRead = (announcementId: string) => {
    const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
    const id = String(announcementId);
    if (!readAnnouncements.includes(id)) {
      readAnnouncements.push(id);
      localStorage.setItem('readAnnouncements', JSON.stringify(readAnnouncements));
      setUnreadCount((prev) => Math.max(prev - 1, 0));
    }
  };

  const handleNotifClick = () => {
    setNotifOpen(!notifOpen);
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        className="fixed inset-y-0 left-0 w-72 z-50"
        announcements={announcements}
        unreadCount={unreadCount}
        onNotificationClick={handleNotifClick}
        setActiveComponent={setActiveComponent}
        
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
            <div className="flex items-center space-x-2">
              <Image 
                src={logo}
                alt="newark-logo"
                priority
                height={32}
                width={25}
              />
              <h1 className="text-xl font-bold text-[#dbbe00] dark:text-white">Newark-Instructure</h1>
            </div>
          </Button>
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNotifClick}
              className="relative"
              title="View Announcements"
            >
              <Bell className="w-5 h-5 text-gray-800 dark:text-white" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 -mt-1 -mr-1 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {notifOpen && (
          <div className="px-4">
            <NotificationPanel 
              announcements={announcements} 
              markAsRead={markAsRead}
              setAnnouncements={setAnnouncements}
            />
          </div>
        )}

        {!notifOpen && (
          <>
            {activeComponent === "lesson" && <LessonViewer />}
            {activeComponent === "exam" && currentExam && <ExamViewer />}
            {activeComponent === "results" && <ResultsViewer />}
            {activeComponent === "policy" && <PolicyViewer />}
          </>
        )}

      </div>
    </div>
  );
}