"use client"

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { LessonViewer } from './lessonviewer';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { useLMS } from '@/app/context/lmscontext';
import { ExamViewer } from './examviewer';


export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentExam } = useLMS()

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        className="fixed inset-y-0 left-0 w-72 z-50"
      />
      
      <div className={`flex flex-col flex-1 lg:pl-72 transition-opacity duration-300 ${sidebarOpen ? 'lg:opacity-100 opacity-70 lg:transition-none' : 'opacity-100'}`}>
        <div className="lg:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="flex items-center space-x-2"
          >
            <Menu className="w-5 h-5" />
            <span className='text-xl font-bold text-gray-900 dark:text-white'>Newark-TMS Portal</span>
          </Button>
        </div>
        
        {currentExam ? <ExamViewer /> : <LessonViewer />}

      </div>
    </div>
  );
}