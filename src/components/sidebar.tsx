// "use client"

//    import { useState, useEffect } from 'react';
//    import { useLMS } from '@/app/context/lmscontext';
//    import { useAuth } from '@/app/context/auth';
//    import { Button } from '@/components/ui/button';
//    import { ScrollArea } from '@/components/ui/scroll-area';
//    import { Badge } from '@/components/ui/badge';
//    import { Book, CheckCircle, Clock, X, User, LogOut, Settings } from 'lucide-react';
//    import { cn } from '@/lib/utils';
//    import Link from 'next/link';

//    interface SidebarProps {
//      isOpen: boolean;
//      onToggle: () => void;
//      className?: string;
//    }

//    export function Sidebar({ isOpen, onToggle, className }: SidebarProps) {
//      const { modules, setCurrentLesson, isLessonCompleted } = useLMS();
//      const { user, logout } = useAuth();

//      // Debug user and modules
//      useEffect(() => {
//        console.log('Sidebar User:', user);
//        console.log('Sidebar Modules:', modules);
//      }, [user, modules]);

//      // Debug rendering
//      console.log('Rendering Sidebar with modules:', modules);

//      // Fallback for no user
//      if (!user) {
//        return (
//          <div className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 p-4">
//            <p className="text-red-600">No user logged in. Please log in.</p>
//          </div>
//        );
//      }

//      return (
//        <>
//          {isOpen && (
//            <div 
//              className="fixed inset-0 bg-black/20 z-40 lg:hidden"
//              onClick={onToggle}
//            />
//          )}
         
//          {/* Sidebar */}
//          <div
//            className={cn(
//              'fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700',
//              'transition-transform duration-300 ease-in-out',
//              isOpen ? 'translate-x-0' : '-translate-x-full',
//              'lg:translate-x-0',
//              className
//            )}
//          >
//            <div className="flex flex-col h-full">
//              {/* Header */}
//              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
//                <div className="flex items-center space-x-2">
//                  <Book className="w-6 h-6 text-blue-600" />
//                  <h1 className="text-xl font-bold text-gray-900 dark:text-white">Newark-TMS Portal</h1>
//                </div>
//                <Button
//                  variant="ghost"
//                  size="sm"
//                  onClick={onToggle}
//                  className="lg:hidden"
//                >
//                  <X className="w-4 h-4" />
//                </Button>
//              </div>

//              {/* User info */}
//              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
//                <div className="flex items-center space-x-3">
//                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
//                    <User className="w-5 h-5 text-white" />
//                  </div>
//                  <div className="flex-1 min-w-0">
//                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
//                      {user?.full_name || 'Guest'}
//                    </p>
//                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
//                      {user?.email || 'No email'}
//                    </p>
//                    <Badge variant={user?.role === 'admin' || user?.role === 'super_admin' ? 'default' : 'secondary'} className="text-xs mt-1">
//                      {user?.traineeType || user?.role || 'unknown'}
//                    </Badge>
//                  </div>
//                </div>
//              </div>

//              {/* Navigation */}
//              <ScrollArea className="flex-1 px-4 py-4 overflow-y-auto">
//                <div className="space-y-6">
//                  {modules.length === 0 ? (
//                    <p className="text-gray-500 dark:text-gray-400">No modules available</p>
//                  ) : (
//                    modules.map((module) => {
//                      return (
//                        <div key={module.id} className="space-y-3">
//                          <div className="space-y-2">
//                            <div className="flex items-center justify-between">
//                              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
//                                {module.title}
//                              </h3>
//                            </div>
//                          </div>
                         
//                          <div className="space-y-1">
//                            {module.lessons.map((lesson) => {
//                              const isCompleted = isLessonCompleted ? isLessonCompleted(lesson.id) : false;
//                              return (
//                                <button
//                                  key={lesson.id}
//                                  onClick={() => setCurrentLesson ? setCurrentLesson(lesson) : null}
//                                  className="w-full text-left p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
//                                >
//                                  <div className="flex items-center space-x-3">
//                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
//                                      isCompleted 
//                                        ? 'bg-green-100 dark:bg-green-900' 
//                                        : 'bg-gray-100 dark:bg-gray-700'
//                                    }`}>
//                                      {isCompleted ? (
//                                        <CheckCircle className="w-3 h-3 text-green-600 dark:text-green-400" />
//                                      ) : (
//                                        <Clock className="w-3 h-3 text-gray-400" />
//                                      )}
//                                    </div>
//                                    <div className="flex-1 min-w-0">
//                                      <p className={`text-sm font-medium truncate ${
//                                        isCompleted 
//                                          ? 'text-gray-900 dark:text-white' 
//                                          : 'text-gray-600 dark:text-gray-300'
//                                      }`}>
//                                        {lesson.title}
//                                      </p>
//                                      <p className="text-xs text-gray-500 dark:text-gray-400">
//                                        {lesson.estimated_time} min
//                                      </p>
//                                    </div>
//                                  </div>
//                                </button>
//                              );
//                            })}
//                          </div>
//                        </div>
//                      );
//                    })
//                  )}
//                </div>
//              </ScrollArea>

//              {/* Buttons */}
//              <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
//                {(user?.role === 'admin' || user?.role === 'super_admin') && (
//                  <Link href="/admin">
//                    <Button variant="outline" className="w-full justify-start" size="sm">
//                      <Settings className="w-4 h-4 mr-2" />
//                      Admin Panel
//                    </Button>
//                  </Link>
//                )}
//                {user && (
//                  <Button 
//                    variant="ghost" 
//                    onClick={logout} 
//                    className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
//                    size="sm"
//                  >
//                    <LogOut className="w-4 h-4 mr-2" />
//                    Log out
//                  </Button>
//                )}
//              </div>
//            </div>
//          </div>
//        </>
//      );
//    }


"use client"

import { useState, useEffect } from 'react';
import { useLMS } from '@/app/context/lmscontext';
import { useAuth } from '@/app/context/auth';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Book, CheckCircle, Clock, X, User, LogOut, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

export function Sidebar({ isOpen, onToggle, className }: SidebarProps) {
  const { modules, setCurrentLesson, isLessonCompleted, exams, setCurrentExam } = useLMS();
  const { user, logout } = useAuth();

  // Debug user, modules, and exams
  useEffect(() => {
    console.log('Sidebar User:', user);
    console.log('Sidebar Modules:', modules);
    console.log('Sidebar Exams:', exams);
  }, [user, modules, exams]);

  // Debug rendering
  console.log('Rendering Sidebar with modules:', modules, 'exams:', exams);

  // Fallback for no user
  if (!user) {
    return (
      <div className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 p-4">
        <p className="text-red-600">No user logged in. Please log in.</p>
      </div>
    );
  }

  // Filter exams assigned to user's classes
  const userExams = exams.filter(exam => 
    user.role !== 'admin' && user.role !== 'super_admin' && 
    exam.assign_to?.includes(user.class_id)
  );

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}
      
      {/* Sidebar */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700',
          'transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0',
          className
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <Book className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Newark-TMS Portal</h1>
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

          {/* User info */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.full_name || 'Guest'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {user?.email || 'No email'}
                </p>
                <Badge variant={user?.role === 'admin' || user?.role === 'super_admin' ? 'default' : 'secondary'} className="text-xs mt-1">
                  {user?.traineeType || user?.role || 'unknown'}
                </Badge>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 px-4 py-4 overflow-y-auto">
            <div className="space-y-6">
              {/* Take Exam Button for Trainees */}
              {userExams.length > 0 && user.role !== 'admin' && user.role !== 'super_admin' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Available Exams</h3>
                  {userExams.map((exam) => (
                    <Button
                      key={exam.id}
                      onClick={() => setCurrentExam ? setCurrentExam(exam) : null}
                      className="w-full text-left p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                          <Book className="w-3 h-3 text-blue-600 dark:text-blue-400" />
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
                  ))}
                </div>
              )}

              {/* Modules */}
              {modules.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400">No modules available</p>
              ) : (
                modules.map((module) => (
                  <div key={module.id} className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                          {module.title}
                        </h3>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      {module.lessons.map((lesson) => {
                        const isCompleted = isLessonCompleted ? isLessonCompleted(lesson.id) : false;
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => setCurrentLesson ? setCurrentLesson(lesson) : null}
                            className="w-full text-left p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
                          >
                            <div className="flex items-center space-x-3">
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                                isCompleted 
                                  ? 'bg-green-100 dark:bg-green-900' 
                                  : 'bg-gray-100 dark:bg-gray-700'
                              }`}>
                                {isCompleted ? (
                                  <CheckCircle className="w-3 h-3 text-green-600 dark:text-green-400" />
                                ) : (
                                  <Clock className="w-3 h-3 text-gray-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-medium truncate ${
                                  isCompleted 
                                    ? 'text-gray-900 dark:text-white' 
                                    : 'text-gray-600 dark:text-gray-300'
                                }`}>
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
          </ScrollArea>

          {/* Buttons */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
            {(user?.role === 'admin' || user?.role === 'super_admin') && (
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