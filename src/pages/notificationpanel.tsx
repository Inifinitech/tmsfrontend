"use client"

import { useState } from "react";
import { Announcement } from "@/app/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function NotificationPanel({ announcements }: { announcements: Announcement[] }) {
  const [openContentId, setOpenContentId] = useState<string | null>(null);

  if (!announcements.length) {
    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>No announcements</CardTitle>
        </CardHeader>
      </Card>
    );
  }
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http:localhost:8000'

  return (
    <div className="space-y-4 mt-4">
      {announcements.map((a) => {
        const hasContent = !!a.content?.trim();
        const isOpen = openContentId === a.id;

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
                  {!isOpen ? (
                    <Button
                      variant="link"
                      size="sm"
                      className="text-blue-600 dark:text-blue-400 px-0"
                      onClick={async () => {
                        if (!a.content.includes('<')) {
                          // Fetch HTML content if raw
                          try {
                            const token = localStorage.getItem('access_token')
                            const response = await fetch(
                              `${api}/announcements/${a.id}?render=html`,
                              {
                                headers: { Authorization: `Bearer ${token}` },
                              }
                            );
                            if (response.ok) {
                              const data = await response.json();
                              announcements.find((ann) => ann.id === a.id)!.content = data.content;
                              setOpenContentId(a.id);
                            }
                          } catch (error) {
                            console.error('Failed to fetch announcement content:', error);
                          }
                        } else {
                          setOpenContentId(a.id);
                        }
                      }}
                    >
                      View More
                    </Button>
                  ) : (
                    <>
                      <div
                        className="prose prose-sm max-w-none mt-2"
                        dangerouslySetInnerHTML={{ __html: a.content || "" }}
                      />
                      <Button
                        variant="link"
                        size="sm"
                        className="text-red-600 dark:text-red-400 px-0 mt-2"
                        onClick={() => setOpenContentId(null)}
                      >
                        Hide
                      </Button>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}