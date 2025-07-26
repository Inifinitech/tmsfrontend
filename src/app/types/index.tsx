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
  module: string;
  order: number;
  estimatedTime: number;
  requiredFor?: ('all' | 'loan_officer' | 'team_leader' | 'quality_assurance' | 'other')[];
}

export interface Module {
  id: string;
  title: string;
  slug: string;
  description: string;
  lessons: Lesson[];
  order: number;
  type: 'fundamentals' | 'specialized';
  requiredFor?: ('all' | 'loan_officer' | 'team_leader' | 'quality_assurance' | 'other')[];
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
