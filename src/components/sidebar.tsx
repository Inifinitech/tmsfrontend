"use client";

import { useState, useEffect } from "react";
import { useLMS } from "@/app/context/lmscontext";
import { useAuth } from "@/app/context/auth";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  X,
  User,
  LogOut,
  Settings,
  GraduationCap,
  NotebookPen,
  FileText,
  BookOpen,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import type { Announcement } from "@/app/types";
import logo from "../../public/newark-svg.png";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
  announcements: Announcement[]; 
  unreadCount: number;
  onNotificationClick: () => void;
  setActiveComponent: React.Dispatch<React.SetStateAction<"lesson" | "exam" | "results" | "policy">>;
}

export default function Sidebar({ isOpen, onToggle, className, setActiveComponent, announcements, unreadCount, onNotificationClick }: SidebarProps) {
  const {
    modules,
    setCurrentLesson,
    isLessonCompleted,
    exams,
    setCurrentExam,
    submittedExams,
    policies,
    setCurrentPolicy
  } = useLMS();
  const { user, logout } = useAuth();
  const router = useRouter();

  const [hasReleasedResults, setHasReleasedResults] = useState(false);
  const [contentView, setContentView] = useState<'lessons' | 'policies'>('lessons'); // Track user preference
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  useEffect(() => {
    if (!user) {
      const timeout = setTimeout(() => {
        router.push("/login");
      }, 1500);
      return () => clearTimeout(timeout);
    }
    fetchReleasedResults();
  }, [user, router]);

  const fetchReleasedResults = async () => {
    if (!user) return;
    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(`${api}/submissions/released-results/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setHasReleasedResults(data.length > 0); // True if array is not empty
      } else {
        console.error("API response not OK:", response.status, await response.text());
      }
    } catch (error) {
      console.error("Error checking released results:", error);
    }
  };

  const capitalize = (str: string) => {
    if (!str) return "Unknown";

    const exceptions = ["bdo", "hr", "it", "smt", "ceo"];

    return str
      .toLowerCase()
      .split(/[\s-_]/)
      .map((word) =>
        exceptions.includes(word)
          ? word.toUpperCase()
          : word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(" ");
  };

  if (!user) {
    return (
      <div className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 p-4">
        <p className="text-red-600">No user logged in. Redirecting to login ...</p>
      </div>
    );
  }

  const userExams = exams.filter(
    (exam) =>
      user.role !== "admin" &&
      user.role !== "super_admin" &&
      user.class_id &&
      exam.assign_to?.includes(user.class_id) &&
      !submittedExams.includes(exam.id)
  );

  const navItems = [
    { label: "Lessons", component: null }, // Placeholder for lessons section
    ...(user.role === "trainee" || user.role === "new_trainee"
      ? [
          { label: "Exams", component: "ExamViewer" },
          ...(hasReleasedResults ? [{ label: "Results", component: "ResultsViewer" }] : []),
        ]
      : []),
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700",
          "transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
          className
        )}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <Image
                src={logo}
                alt="newark-logo"
                priority
                height={32}
                width={25}
              />
              <h1 className="text-xl font-bold text-[#dbbe00] dark:text-white">
                Newark-Instructure
              </h1>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="lg:hidden"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Content Toggle */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Content View
              </h3>
              <div className="flex space-x-1 bg-gray-200 dark:bg-gray-700 p-1 rounded-md">
                <button
                  onClick={() => setContentView('lessons')}
                  className={`px-2 py-1 text-xs rounded-sm transition-colors ${
                    contentView === 'lessons'
                      ? 'bg-white text-gray-900 dark:bg-gray-600 dark:text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  Lessons
                </button>
                <button
                  onClick={() => setContentView('policies')}
                  className={`px-2 py-1 text-xs rounded-sm transition-colors ${
                    contentView === 'policies'
                      ? 'bg-white text-gray-900 dark:bg-gray-600 dark:text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  Policies
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.full_name || "Guest"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user?.email || "No email"}
                </p>
                <Badge
                  variant={
                    user?.role === "admin" || user?.role === "super_admin"
                      ? "default"
                      : "default"
                  }
                  className="text-xs mt-1"
                >
                  {user?.traineeType
                    ? capitalize(user.traineeType.replace("_", " "))
                    : user?.role
                    ? capitalize(user.role.replace("_", " "))
                    : "unknown"}
                </Badge>
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1 px-4 py-4 overflow-y-auto">
            <div className="space-y-6">

              {(userExams.length > 0 || user.role === "new_trainee") && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Current Exams
                  </h3>
                  {userExams.length > 0 ? (
                    userExams.map((exam) => (
                      <Button
                        key={exam.id}
                        onClick={() => {
                          setCurrentExam && setCurrentExam(exam);
                          setActiveComponent("exam");
                          onToggle(); // Close sidebar on mobile
                        }}
                        className="w-full text-left p-3 rounded-lg bg-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                            <GraduationCap className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {exam.title}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {exam.duration} min
                            </p>
                          </div>
                        </div>
                      </Button>
                    ))
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {user.role === "new_trainee"
                        ? "No exams assigned to your class yet."
                        : "No exams available."}
                    </p>
                  )}
                </div>
              )}

              {/* Conditionally render lessons or policies based on user preference */}
              {user.role !== "new_trainee" && contentView === 'lessons' && (
                <div className="space-y-6">
                  {modules.length === 0 ? (
                    <>
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="space-y-3">
                          <Skeleton width={150} height={20} />
                          <div className="space-y-2">
                            {[...Array(3)].map((_, j) => (
                              <div key={j} className="flex items-center space-x-3">
                                <Skeleton width={20} height={20} circle />
                                <Skeleton width={180} height={14} />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    modules.map((module) => (
                      <div key={module.id} className="space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-[#0B0D4B] dark:text-white">
                              {module.title}
                            </h3>
                          </div>
                        </div>
                        <div className="space-y-1">
                          {module.lessons.map((lesson) => {
                            const isCompleted = isLessonCompleted
                              ? isLessonCompleted(lesson.id)
                              : false;
                            return (
                              <button
                                key={lesson.id}
                                onClick={() => {
                                  setCurrentLesson && setCurrentLesson(lesson);
                                  onToggle(); // Close sidebar on mobile
                                }}
                                className="w-full text-left p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                              >
                                <div className="flex items-center space-x-3">
                                  <div
                                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                                      isCompleted
                                        ? "bg-green-100 dark:bg-green-900"
                                        : "bg-gray-100 dark:bg-gray-700"
                                    }`}
                                  >
                                    {isCompleted ? (
                                      <CheckCircle className="w-3 h-3 text-green-600 dark:text-green-400" />
                                    ) : (
                                      <NotebookPen className="w-3 h-3 text-gray-400" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p
                                      className={`text-sm font-medium truncate ${
                                        isCompleted
                                          ? "text-gray-900 dark:text-white"
                                          : "text-gray-600 dark:text-gray-300"
                                      }`}
                                    >
                                      {lesson.title}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                      {lesson.estimated_time} min
                                    </p>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Conditionally render policies based on user preference */}
              {contentView === 'policies' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Department Policies
                  </h3>
                  <div className="space-y-1">
                    {policies && policies.length > 0 ? (
                      policies.map((policy) => (
                        <button
                          key={policy.id}
                          onClick={() => {
                            setCurrentPolicy && setCurrentPolicy(policy);
                            setActiveComponent("policy");
                            onToggle(); // Close sidebar on mobile
                          }}
                          className="w-full text-left p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                              <FileText className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate text-gray-900 dark:text-white">
                                {policy.title}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {policy.department === 'all' ? 'Company Wide' : policy.department}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400 px-3 py-2">
                        No policies assigned to your department.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Results Navigation Item */}
              {(user.role === "trainee" || user.role === "new_trainee") &&
                hasReleasedResults && contentView === 'lessons' && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      Results
                    </h3>
                    <Button
                      onClick={() => {
                        setActiveComponent("results");
                        onToggle(); // Close sidebar on mobile
                      }}
                      className={cn(
                        "w-full text-left p-3 rounded-lg bg-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        // Removed activeComponent check since it's not defined locally
                      )}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                          <CheckCircle className="w-3 h-3 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            View Results
                          </p>
                        </div>
                      </div>
                    </Button>
                  </div>
                )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
            {(user?.role === "admin" || user?.role === "super_admin") && (
              <Link href="/admin">
                <Button variant="outline" className="w-full justify-start" size="sm">
                  <Settings className="w-4 h-4 mr-2" />
                  Admin Panel
                </Button>
              </Link>
            )}
            {user && (
              <Button
                variant="ghost"
                onClick={logout}
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                size="sm"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Log out
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}