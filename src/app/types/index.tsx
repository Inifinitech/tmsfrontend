export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'trainee';
  traineeType?: 'loan_officer' | 'team_leader' | 'quality_assurance' | 'other';
  assignedModules?: string[];
  enrolledAt?: Date;
}

export interface Lesson {
  id: string;
  title: string;
  slug: string;
  content: string;
  module_id: string;
  order: number;
  estimated_time: number;
  requiredFor: string[];
}

export interface Module {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: string;
  requiredFor: string[];
  order: number;
  lessons: Lesson[];
}

export interface Progress {
  userId: string;
  lessonId: string;
  completed: boolean;
  completedAt?: Date;
  timeSpent: number;
}

export interface LMSState {
  user: User | null;
  modules: Module[];
  progress: Progress[];
  currentLesson: Lesson | null;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  content: string;
  recipients: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
  time_span: number;
  expires_at: string;
  created_by: string;
}

export interface Policy {
  id: string;
  title: string;
  department: string; // 'all' for company-wide policies, specific department name otherwise
  content: string;
  created_at: string;
  updated_at: string;
  order: number;
}

interface Question {
  id: string;
  question: string;
  type: string;
  marks: string;
  answerFormat: 'sentence' | 'point';
}

interface ExamForm {
  title: string;
  duration: string;
  date: string;
  passingMarks: string;
  assignTo: string[];
  questions: Question[];
}

interface Class {
  id: string;
  name: string;
  status: string;
}

interface Exam {
  id: string;
  title: string;
  duration: number;
  date: string;
  passing_marks: number;
  assign_to: string[];
  total_questions: number;
}
