"use client";

import { useState } from "react";
import { Announcement } from "@/app/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import MarkdownRenderer from "./markdownrenderer";
import { ChevronLeft } from "lucide-react";
import { useAuth } from "@/app/context/auth";

export default function NotificationPanel({ 
  announcements, 
  markAsRead, 
  setAnnouncements 
}: { 
  announcements: Announcement[]; 
  markAsRead: (id: string) => void;
  setAnnouncements: React.Dispatch<React.SetStateAction<Announcement[]>>;
}) {
  const { user } = useAuth();
  const [openContentId, setOpenContentId] = useState<string | null>(null);
  const [currentContent, setCurrentContent] = useState<string>("");

  // Filter announcements based on user traineeType and role
  const filteredAnnouncements = announcements.filter((a) => {
    if (!user) return false;
    if (user.role === "admin" || user.role === "super_admin") return true;
    if (a.recipients === "all") return true;
    return a.recipients === user.traineeType;
  });

  // Sort announcements: unread first by priority (urgent > high > normal), then read by priority
  const sortedAnnouncements = filteredAnnouncements.sort((a, b) => {
    const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
    const isARead = readAnnouncements.includes(String(a.id));
    const isBRead = readAnnouncements.includes(String(b.id));

    // Unread announcements come first
    if (!isARead && isBRead) return -1;
    if (isARead && !isBRead) return 1;

    // Within read/unread, sort by priority
    const priorityOrder = { urgent: 3, high: 2, normal: 1, low: 0 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });

  if (!sortedAnnouncements.length) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>No announcements</CardTitle>
        </CardHeader>
      </Card>
    );
  }

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const handleViewMore = async (announcement: Announcement) => {
    markAsRead(String(announcement.id));
    if (!announcement.content || !announcement.content.includes('<')) {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) throw new Error('No access token found');
        const response = await fetch(
          `${api}/announcements/${announcement.id}?render=html`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!response.ok) throw new Error(`Failed to fetch content: ${response.statusText}`);
        const data = await response.json();
        setAnnouncements((prev) =>
          prev.map((ann) =>
            String(ann.id) === String(announcement.id) ? { ...ann, content: data.content } : ann
          )
        );
        setCurrentContent(data.content || "");
        setOpenContentId(String(announcement.id));
      } catch (error) {
        console.error('Failed to fetch announcement content:', error);
        setCurrentContent(announcement.content || "");
        setOpenContentId(String(announcement.id));
      }
    } else {
      setCurrentContent(announcement.content || "");
      setOpenContentId(String(announcement.id));
    }
  };

  const handleMarkAsRead = (announcementId: string) => {
    markAsRead(String(announcementId));
  };

  const handleBack = () => {
    setOpenContentId(null);
    setCurrentContent("");
  };

  if (openContentId) {
    const selectedAnnouncement = sortedAnnouncements.find((a) => String(a.id) === openContentId);
    return (
      <div>
        <div className="mb-4">
          <Button
            variant="link"
            size="sm"
            className="text-blue-600 dark:text-blue-400 px-0"
            onClick={handleBack}
          >
            <ChevronLeft />
            Back to Announcements
          </Button>
        </div>
        <div className="min-h-[80vh]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {selectedAnnouncement?.title}
                <Badge variant="outline" className="capitalize">
                  {selectedAnnouncement?.priority}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                {selectedAnnouncement?.message}
              </p>
              <MarkdownRenderer content={currentContent} />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-4">
      {sortedAnnouncements.map((a) => {
        const hasContent = !!a.content?.trim();
        const readAnnouncements = JSON.parse(localStorage.getItem('readAnnouncements') || '[]') as string[];
        const isRead = readAnnouncements.includes(String(a.id));

        // Styling for unread announcements
        const unreadBackgroundColor =
          !isRead
            ? a.priority === "urgent"
              ? "bg-red-100 dark:bg-red-900"
              : a.priority === "high"
              ? "bg-green-100 dark:bg-green-900"
              : a.priority === "normal"
              ? "bg-blue-100 dark:bg-blue-900"
              : "bg-gray-100 dark:bg-gray-900"
            : "";

        return (
          <Card
            key={a.id}
            className={`border-l-4 ${isRead ? 'opacity-75' : ''} ${unreadBackgroundColor}`}
            style={{
              borderColor: isRead
                ? a.priority === "urgent"
                  ? "#DC2626"
                  : a.priority === "high"
                  ? "#16cc4cd5"
                  : a.priority === "normal"
                  ? "#3B82F6"
                  : "#10B981"
                : undefined,
            }}
          >
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {a.title}
                <Badge variant="outline" className="capitalize">
                  {a.priority}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{a.message}</p>
                {hasContent && (
                  <div className="mt-2">
                    <Button
                      variant="link"
                      size="sm"
                      className="text-blue-600 dark:text-blue-400 px-0"
                      onClick={() => handleViewMore(a)}
                    >
                      View More
                    </Button>
                  </div>
                )}
              </div>
              {!hasContent && !isRead && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600"
                  onClick={() => handleMarkAsRead(a.id)}
                >
                  Mark as Read
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}