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
