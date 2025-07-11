"use client"

import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './auth';
import { toast } from 'react-hot-toast';

interface Lesson {
  id: string;
  title: string;
  slug: string;
  content: string;
  module_id: string;
  order: number;
  estimated_time: number;
  required_for: string[];
}

interface Module {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  type: string;
  required_for: string[];
  order: number;
  lessons: Lesson[];
}

interface Exam {
  id: string;
  title: string;
  duration: number;
  date: string;
  passing_marks: number;
  total_questions: number;
  assign_to: string[];
}

interface LMSContextType {
  modules: Module[];
  setModules: React.Dispatch<React.SetStateAction<Module[]>>;
  currentLesson: Lesson | null;
  setCurrentLesson: (lesson: Lesson | null) => void;
  isLessonCompleted: (lessonId: string) => boolean;
  markLessonCompleted: (lessonId: string) => void;
  exams: Exam[];
  currentExam: Exam | null;
  setCurrentExam: (exam: Exam | null) => void;
}

const LMSContext = createContext<LMSContextType | undefined>(undefined);

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [modules, setModules] = useState<Module[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsRetryCount = useRef(0);
  const maxRetries = 3;
  const api = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

  // Fetch modules and exams
  useEffect(() => {
    if (!user) {
      console.log('No user logged in, clearing state');
      setModules([]);
      setCurrentLesson(null);
      setCompletedLessons([]);
      setExams([]);
      setCurrentExam(null);
      return;
    }

    const fetchData = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        if (!token) {
          console.error('No access token found in localStorage');
          setModules([]);
          setExams([]);
          return;
        }

        let traineeType: string | null = null;
        if (user.role === 'trainee') {
          traineeType = user.traineeType || JSON.parse(localStorage.getItem('user') || '{}').trainee_type || null;
        }

        // Fetch modules
        console.log(`Fetching modules for ${user.role} (traineeType: ${traineeType})`);
        const moduleRes = await fetch(`${api}/modules`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!moduleRes.ok) {
          const errorData = await moduleRes.json();
          console.error('Fetch modules error:', errorData);
          throw new Error(errorData.detail || 'Failed to fetch modules');
        }
        const moduleData = await moduleRes.json();
        const parsedModules = moduleData
          .map((module: any) => ({
            ...module,
            required_for: Array.isArray(module.required_for) ? module.required_for : ['all'],
            lessons: Array.isArray(module.lessons)
              ? module.lessons
                  .map((lesson: any) => ({
                    ...lesson,
                    required_for: Array.isArray(lesson.required_for) ? lesson.required_for : ['all'],
                  }))
                  .filter((lesson: any) =>
                    user.role === 'trainee'
                      ? lesson.required_for.includes('all') || lesson.required_for.includes(traineeType)
                      : true
                  )
                  .sort((a: any, b: any) => a.order - b.order)
              : [],
          }))
          .filter((module: any) => {
            if (user.role === 'admin' || user.role === 'super_admin') return true;
            return module.required_for.includes('all') || module.required_for.includes(traineeType);
          })
          .sort((a: any, b: any) => {
            const typeOrder = { introductory: 0, general: 1, specialized: 2 };
            const aTypeRank = typeOrder[a.type] ?? 3;
            const bTypeRank = typeOrder[b.type] ?? 3;
            if (aTypeRank !== bTypeRank) return aTypeRank - bTypeRank;
            return a.order - b.order;
          });
        setModules(parsedModules);

        // Fetch exams
        console.log(`Fetching exams for ${user.role} (class_id: ${user.class_id})`);
        const examRes = await fetch(`${api}/exams/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!examRes.ok) {
          const errorData = await examRes.json();
          console.error('Fetch exams error:', errorData);
          throw new Error(errorData.detail || 'Failed to fetch exams');
        }
        const examData = await examRes.json();
        setExams(examData.filter((exam: Exam) => 
          user.role === 'trainee' ? exam.assign_to.includes(user.class_id) : true
        ));
      } catch (error) {
        console.error('Fetch data error:', error);
        toast.error('Failed to load modules or exams');
        setModules([]);
        setExams([]);
      }
    };

    fetchData();
    if (user?.role === 'trainee') {
      setupWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        console.log('WebSocket disconnected');
      }
    };
  }, [user, api]);

  // WebSocket setup for trainees
  const setupWebSocket = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token || !user?.class_id) {
      console.error('No token or class_id for WebSocket');
      toast.error('Cannot connect to notifications');
      return;
    }

    const wsUrl = `${api.replace('http', 'ws')}/ws/class/${user.class_id}?token=${token}`;
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log(`WebSocket connected for class ${user.class_id}`);
      wsRetryCount.current = 0;
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'exam_created' && data.exam.class_id === user.class_id) {
          toast.success(`New exam assigned: ${data.exam.title}. Open the sidebar to take the exam!`);
          setExams((prev) => {
            if (prev.some((exam) => exam.id === data.exam.id)) return prev;
            return [...prev, {
              id: data.exam.id,
              title: data.exam.title,
              duration: data.exam.duration,
              date: data.exam.date,
              passing_marks: data.exam.passing_marks,
              total_questions: data.exam.total_questions,
              assign_to: [data.exam.class_id]
            }];
          });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
      toast.error('WebSocket connection failed');
    };

    wsRef.current.onclose = (event) => {
      console.log(`WebSocket disconnected: code=${event.code}, reason=${event.reason}`);
      if (event.code === 4001 || event.code === 4003) {
        toast.error(`Connection failed: ${event.reason}`);
      }
      if (wsRetryCount.current < maxRetries) {
        wsRetryCount.current += 1;
        setTimeout(setupWebSocket, 3000);
      } else {
        toast.error('Max WebSocket retries reached');
      }
    };
  };

  const isLessonCompleted = (lessonId: string): boolean => {
    return completedLessons.includes(lessonId);
  };

  const markLessonCompleted = (lessonId: string) => {
    setCompletedLessons((prev) => [...new Set([...prev, lessonId])]);
  };

  // Log state updates
  useEffect(() => {
    console.log('Updated modules state:', modules);
    console.log('Current lesson:', currentLesson);
    console.log('Completed lessons:', completedLessons);
    console.log('Exams:', exams);
    console.log('Current exam:', currentExam);
  }, [modules, currentLesson, completedLessons, exams, currentExam]);

  return (
    <LMSContext.Provider
      value={{
        modules,
        setModules,
        currentLesson,
        setCurrentLesson,
        isLessonCompleted,
        markLessonCompleted,
        exams,
        currentExam,
        setCurrentExam,
      }}
    >
      {children}
    </LMSContext.Provider>
  );
}

export function useLMS() {
  const context = useContext(LMSContext);
  if (!context) {
    throw new Error('useLMS must be used within an LMSProvider');
  }
  return context;
}