"use client"

import { useState } from "react";
import { Announcement } from "@/app/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MarkdownRenderer } from "./markdownrenderer";
import { ChevronLeft } from "lucide-react";
import { useAuth } from "@/app/context/auth";

export function NotificationPanel({ announcements }: { announcements: Announcement[] }) {
  const { user } = useAuth();
  const [openContentId, setOpenContentId] = useState<string | null>(null);
  const [currentContent, setCurrentContent] = useState<string>("");

  // Filter announcements based on user traineeType and role
  const filteredAnnouncements = announcements.filter((a) => {
    if (!user) return false; // No user, show nothing
    if (user.role === "admin" || user.role === "super_admin") return true; // Admins see all
    if (a.recipients === "all") return true; // Everyone sees "all" announcements
    return a.recipients === user.traineeType; // Match traineeType
  });

  if (!filteredAnnouncements.length) {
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
    if (!announcement.content?.includes('<')) {
      // Fetch HTML content if raw
      try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(
          `${api}/announcements/${announcement.id}?render=html`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (response.ok) {
          const data = await response.json();
          announcements.find((ann) => ann.id === announcement.id)!.content = data.content;
          setCurrentContent(data.content);
          setOpenContentId(announcement.id);
        }
      } catch (error) {
        console.error('Failed to fetch announcement content:', error);
        setCurrentContent(announcement.content || "");
        setOpenContentId(announcement.id);
      }
    } else {
      setCurrentContent(announcement.content || "");
      setOpenContentId(announcement.id);
    }
  };

  const handleBack = () => {
    setOpenContentId(null);
    setCurrentContent("");
  };

  if (openContentId) {
    const selectedAnnouncement = filteredAnnouncements.find((a) => a.id === openContentId);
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
          <MarkdownRenderer content={currentContent} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 mt-4">
      {filteredAnnouncements.map((a) => {
        const hasContent = !!a.content?.trim();
        return (
          <Card
            key={a.id}
            className="border-l-4"
            style={{
              borderColor:
                a.priority === "urgent"
                  ? "#DC2626"
                  : a.priority === "high"
                  ? "#F59E0B"
                  : a.priority === "normal"
                  ? "#3B82F6"
                  : "#10B981",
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
            <CardContent>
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
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}