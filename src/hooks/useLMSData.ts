import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/app/context/auth';

type Course = Tables<'courses'>;
type Lesson = Tables<'lessons'>;
type UserProgress = Tables<'user_progress'>;

export const useLMSData = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<{ [courseId: string]: Lesson[] }>({});
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCourses = async () => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('is_published', true)
        .order('order_index');

      if (error) throw error;
      setCourses(data || []);
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };

  const fetchLessons = async () => {
    try {
      const { data, error } = await supabase
        .from('lessons')
        .select('*')
        .eq('is_published', true)
        .order('order_index');

      if (error) throw error;

      // Group lessons by course_id
      const groupedLessons: { [courseId: string]: Lesson[] } = {};
      data?.forEach((lesson) => {
        if (!groupedLessons[lesson.course_id]) {
          groupedLessons[lesson.course_id] = [];
        }
        groupedLessons[lesson.course_id].push(lesson);
      });

      setLessons(groupedLessons);
    } catch (error) {
      console.error('Error fetching lessons:', error);
    }
  };

  const fetchUserProgress = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', user.id)
        .eq('completed', true);

      if (error) throw error;
      setUserProgress(data || []);
    } catch (error) {
      console.error('Error fetching user progress:', error);
    }
  };

  const refreshData = async () => {
    setLoading(true);
    await Promise.all([
      fetchCourses(),
      fetchLessons(),
      fetchUserProgress(),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, [user]);

  const completedLessons = new Set(userProgress.map(progress => progress.lesson_id));

  return {
    courses,
    lessons,
    completedLessons,
    loading,
    refreshProgress: fetchUserProgress,
  };
};
