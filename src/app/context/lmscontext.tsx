"use client"

import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './auth';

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

interface LMSContextType {
  modules: Module[];
  setModules: React.Dispatch<React.SetStateAction<Module[]>>;
  currentLesson: Lesson | null;
  setCurrentLesson: (lesson: Lesson | null) => void;
  isLessonCompleted: (lessonId: string) => boolean;
}

const LMSContext = createContext<LMSContextType | undefined>(undefined);

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [modules, setModules] = useState<Module[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const api = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

  // Fetch modules
  useEffect(() => {
  if (!user) {
    console.log('No user logged in, clearing modules');
    setModules([]);
    setCurrentLesson(null);
    setCompletedLessons([]);
    return;
  }

  const fetchModules = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      if (!token) {
        console.error('No access token found in localStorage');
        setModules([]);
        return;
      }

      let traineeType: string | null = null;

      if (user.role === 'trainee') {
        traineeType = user.traineeType || JSON.parse(localStorage.getItem('user') || '{}').trainee_type || null;
      }

      console.log(`Fetching modules for ${user.role} (traineeType: ${traineeType})`);
      const response = await fetch(`${api}/modules`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Fetch modules error:', errorData);
        throw new Error(errorData.detail || 'Failed to fetch modules');
      }

      const data = await response.json();
      console.log('Fetched modules:', data);

      const parsedModules = data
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
    } catch (error) {
      console.error('Fetch modules error:', error);
      setModules([]);
    }
  };

  fetchModules();
}, [user, api]);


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
  }, [modules, currentLesson, completedLessons]);

  return (
    <LMSContext.Provider value={{ modules, setModules, currentLesson, setCurrentLesson, isLessonCompleted }}>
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

// "use client"

// import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
// import { Module, Lesson, Progress, LMSState } from '@/app/types';
// import { useAuth } from './auth';

// interface LMSContextType extends LMSState {
//   setCurrentLesson: (lesson: Lesson) => void;
//   markLessonComplete: (lessonId: string) => void;
//   isLessonCompleted: (lessonId: string) => boolean;
//   getModuleProgress: (moduleId: string) => number;
//   getFilteredModules: () => Module[];
// }

// const LMSContext = createContext<LMSContextType | undefined>(undefined);

// const MOCK_MODULES: Module[] = [
//   {
//     id: '1',
//     title: 'Company Fundamentals',
//     slug: 'company-fundamentals',
//     description: 'Essential knowledge about our company culture, values, and basic processes',
//     type: 'fundamentals',
//     requiredFor: ['all'],
//     order: 1,
//     lessons: [
//       {
//         id: '1',
//         title: 'Welcome to Our Company',
//         slug: 'welcome',
//         content: `
// Welcome to our organization! This lesson will introduce you to our company culture, mission, and values.

// ## Our Mission
// We are committed to providing exceptional financial services while maintaining the highest standards of integrity and customer service.

// ## Core Values
// - **Integrity**: We conduct business with honesty and transparency
// - **Excellence**: We strive for the highest quality in everything we do
// - **Innovation**: We embrace new ideas and technologies
// - **Teamwork**: We work together to achieve common goals

// ## What to Expect
// During your onboarding journey, you'll learn about:
// - Company policies and procedures
// - Your specific role and responsibilities
// - Tools and systems you'll be using
// - Our commitment to professional development

// Let's begin this exciting journey together!`,
//         module: 'company-fundamentals',
//         order: 1,
//         estimatedTime: 15,
//         requiredFor: ['all']
//       },
//       {
//         id: '2',
//         title: 'Company History & Culture',
//         slug: 'history-culture',
//         content: `
// ## Our Story
// Founded in 2017, our company has grown from a small local business to a leading financial services provider.

// ## Key Milestones
// - **2017**: Company founded

// ## Our Culture
// We foster an environment of:
// - Continuous learning
// - Open communication
// - Mutual respect
// - Professional growth

// > "Culture is not just one aspect of the game, it is the game." - Lou Gerstner`,
//         module: 'company-fundamentals',
//         order: 2,
//         estimatedTime: 20,
//         requiredFor: ['all']
//       }
//     ]
//   },
//   {
//     id: '2',
//     title: 'Loan Officer Training',
//     slug: 'loan-officer-training',
//     description: 'Specialized training for loan officers including regulations, processes, and customer service',
//     type: 'specialized',
//     requiredFor: ['loan_officer'],
//     order: 2,
//     lessons: [
//       {
//         id: '3',
//         title: 'Loan Processing Fundamentals',
//         slug: 'loan-processing',
//         content: `
// ## Overview
// As a loan officer, you'll be responsible for evaluating loan applications and guiding customers through the lending process.

// ## Key Responsibilities
// 1. **Application Review**: Thoroughly examine loan applications
// 2. **Credit Analysis**: Assess borrower creditworthiness
// 3. **Documentation**: Ensure all required documents are collected
// 4. **Customer Service**: Provide excellent support throughout the process

// ## Loan Types
// - Personal loans
// - Auto loans
// - Home mortgages
// - Business loans

// ## Important Regulations
// - Truth in Lending Act (TILA)
// - Fair Credit Reporting Act (FCRA)
// - Equal Credit Opportunity Act (ECOA)

// Remember: Always prioritize compliance and customer satisfaction!`,
//         module: 'loan-officer-training',
//         order: 1,
//         estimatedTime: 30,
//         requiredFor: ['loan_officer']
//       },
//       {
//         id: '7',
//         title: 'Customer Service Excellence',
//         slug: 'customer-service',
//         content: `
// ## Building Customer Relationships
// Exceptional customer service is the foundation of successful loan processing.

// ## Key Principles
// 1. **Active Listening**: Understand customer needs completely
// 2. **Clear Communication**: Explain processes in simple terms
// 3. **Timely Updates**: Keep customers informed throughout the process
// 4. **Problem Resolution**: Address concerns promptly and effectively

// ## Best Practices
// - Return calls within 24 hours
// - Provide realistic timelines
// - Be transparent about requirements
// - Follow up after loan closing

// > "A satisfied customer is the best business strategy of all." - Michael LeBoeuf`,
//         module: 'loan-officer-training',
//         order: 2,
//         estimatedTime: 25,
//         requiredFor: ['loan_officer']
//       }
//     ]
//   },
//   {
//     id: '3',
//     title: 'Team Leadership Training',
//     slug: 'team-leadership',
//     description: 'Leadership skills and team management for team leaders',
//     type: 'specialized',
//     requiredFor: ['team_leader'],
//     order: 3,
//     lessons: [
//       {
//         id: '4',
//         title: 'Effective Team Management',
//         slug: 'team-management',
//         content: `
// ## Leadership Principles
// Successful team leadership requires a combination of skills, emotional intelligence, and strategic thinking.

// ## Key Areas of Focus

// ### 1. Communication
// - Clear and frequent communication
// - Active listening
// - Feedback delivery
// - Conflict resolution

// ### 2. Goal Setting
// - SMART objectives
// - Team alignment
// - Progress tracking
// - Performance metrics

// ### 3. Team Development
// - Individual strengths assessment
// - Skill development planning
// - Mentoring and coaching
// - Career path guidance

// ## Management Tools
// \`\`\`markdown
// - Weekly one-on-ones
// - Team meetings
// - Performance reviews
// - Goal tracking systems
// \`\`\`

// > "The art of leadership is saying no, not saying yes. It is very easy to say yes." - Tony Blair`,
//         module: 'team-leadership',
//         order: 1,
//         estimatedTime: 25,
//         requiredFor: ['team_leader']
//       },
//       {
//         id: '8',
//         title: 'Performance Management',
//         slug: 'performance-management',
//         content: `
// ## Setting Performance Standards
// Establish clear expectations and measurable goals for your team members.

// ## Performance Review Process
// 1. **Preparation**: Gather performance data and feedback
// 2. **Discussion**: Conduct honest, constructive conversations
// 3. **Goal Setting**: Establish future objectives together
// 4. **Follow-up**: Regular check-ins and support

// ## Coaching Techniques
// - Ask open-ended questions
// - Provide specific feedback
// - Focus on behaviors, not personality
// - Celebrate achievements
// - Address issues promptly

// ## Creating Development Plans
// - Assess current skills
// - Identify growth opportunities
// - Set learning objectives
// - Provide resources and support
// - Track progress regularly`,
//         module: 'team-leadership',
//         order: 2,
//         estimatedTime: 30,
//         requiredFor: ['team_leader']
//       }
//     ]
//   },
//   {
//     id: '4',
//     title: 'Quality Assurance Training',
//     slug: 'quality-assurance',
//     description: 'Quality control processes and standards for QA specialists',
//     type: 'specialized',
//     requiredFor: ['quality_assurance'],
//     order: 4,
//     lessons: [
//       {
//         id: '5',
//         title: 'Quality Control Standards',
//         slug: 'quality-standards',
//         content: `
// ## Our Quality Framework
// Quality assurance is critical to maintaining our reputation and ensuring customer satisfaction.

// ## Key Quality Metrics
// 1. **Accuracy**: Error-free processing
// 2. **Timeliness**: Meeting service deadlines
// 3. **Compliance**: Adherence to regulations
// 4. **Customer Satisfaction**: Positive feedback scores

// ## Quality Control Process
// 1. Initial review
// 2. Documentation check
// 3. Compliance verification
// 4. Final approval
// 5. Quality scoring

// ## Tools and Systems
// - Quality tracking dashboard
// - Audit trail systems
// - Customer feedback tools
// - Compliance checklists

// ## Continuous Improvement
// We believe in constantly improving our processes through:
// - Regular training updates
// - Feedback incorporation
// - Best practice sharing
// - Technology upgrades`,
//         module: 'quality-assurance',
//         order: 1,
//         estimatedTime: 20,
//         requiredFor: ['quality_assurance']
//       },
//       {
//         id: '9',
//         title: 'Audit Procedures',
//         slug: 'audit-procedures',
//         content: `
// ## Audit Methodology
// Systematic approach to reviewing processes and ensuring compliance.

// ## Types of Audits
// 1. **Process Audits**: Review procedures and workflows
// 2. **Compliance Audits**: Ensure regulatory adherence
// 3. **Documentation Audits**: Verify record keeping
// 4. **Customer Service Audits**: Assess service quality

// ## Audit Checklist
// - Verify documentation completeness
// - Check process adherence
// - Review approval chains
// - Assess timeline compliance
// - Evaluate customer communications

// ## Reporting Findings
// - Document all observations
// - Categorize by severity
// - Provide improvement recommendations
// - Set follow-up timelines
// - Track corrective actions`,
//         module: 'quality-assurance',
//         order: 2,
//         estimatedTime: 35,
//         requiredFor: ['quality_assurance']
//       }
//     ]
//   },
//   {
//     id: '5',
//     title: 'General Operations',
//     slug: 'general-operations',
//     description: 'Basic operational knowledge for all other roles',
//     type: 'specialized',
//     requiredFor: ['other'],
//     order: 5,
//     lessons: [
//       {
//         id: '6',
//         title: 'Company Operations Overview',
//         slug: 'operations-overview',
//         content: `
// ## Understanding Our Business
// Get familiar with the day-to-day operations that keep our company running smoothly.

// ## Key Departments
// - **Customer Service**: First point of contact for clients
// - **Processing**: Handle applications and documentation
// - **Compliance**: Ensure regulatory adherence
// - **Technology**: Maintain systems and security
// - **Human Resources**: Support employee needs

// ## Daily Operations
// - Morning briefings and updates
// - Processing workflows
// - Customer interactions
// - Quality checks
// - End-of-day reporting

// ## Your Role
// As a team member, you contribute to our success by:
// - Following established procedures
// - Communicating effectively
// - Maintaining quality standards
// - Supporting colleagues
// - Continuously learning and improving

// ## Tools and Resources
// - Company intranet
// - Process documentation
// - Training materials
// - Support channels
// - Feedback systems`,
//         module: 'general-operations',
//         order: 1,
//         estimatedTime: 20,
//         requiredFor: ['other']
//       }
//     ]
//   }
// ];

// export function LMSProvider({ children }: { children: ReactNode }) {
//   const { user } = useAuth();
//   const [modules, setModules] = useState<Module[]>(MOCK_MODULES); // Stateful for backend
//   const [progress, setProgress] = useState<Progress[]>([]);
//   const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
//   const api = process.env.NEXT_PUBLIC_BACKEND_URL;

//   useEffect(() => {
//     // Load progress from localStorage
//     const savedProgress = localStorage.getItem('lms_progress');
//     if (savedProgress) {
//       setProgress(JSON.parse(savedProgress));
//     }
//   }, []);

//   useEffect(() => {
//     // Reset current lesson when user changes
//     if (!user) {
//       setCurrentLesson(null);
//     }
//   }, [user]);

//   // Backend fetch placeholder
//   useEffect(() => {
//     if (user?.traineeType && api) {
//       const fetchModules = async () => {
//         try {
//           const token = localStorage.getItem('access_token');
//           if (!token) return;
//           const response = await fetch(`${api}/content/${user.traineeType}`, {
//             headers: { Authorization: `Bearer ${token}` },
//           });
//           if (response.ok) {
//             const backendModules = await response.json();
//             setModules(backendModules);
//           }
//         } catch (error) {
//           console.error('Fetch modules error:', error);
//         }
//       };
//       // fetchModules(); // Uncomment when backend is ready
//     }
//   }, [user, api]);

//   const getFilteredModules = (): Module[] => {
//     if (!user) {
//       return []; // Prevent unauthorized access
//     }

//     if (user.role === 'admin' || user.role === 'super_admin') {
//       // Admins see all modules with specific ordering
//       return [...modules].sort((a, b) => {
//         // Prioritize Company Fundamentals (slug: company-fundamentals)
//         if (a.slug === 'company-fundamentals') return -2;
//         if (b.slug === 'company-fundamentals') return 2;
//         // Then General Operations (slug: general-operations)
//         if (a.slug === 'general-operations') return -1;
//         if (b.slug === 'general-operations') return 1;
//         // Sort remaining modules by order field
//         return a.order - b.order;
//       });
//     }

//     // Non-admin users see modules based on their traineeType
//     return modules.filter(module => {
//       if (module.type === 'fundamentals' || module.requiredFor?.includes('all')) {
//         return true;
//       }
//       return module.requiredFor?.includes(user.traineeType || 'other');
//     });
//   };

//   const markLessonComplete = (lessonId: string) => {
//     if (!user) return;

//     const existingProgress = progress.find(p => p.userId === user.id && p.lessonId === lessonId);
//     if (existingProgress && existingProgress.completed) return;

//     const newProgress: Progress = {
//       userId: user.id,
//       lessonId,
//       completed: true,
//       completedAt: new Date(),
//       timeSpent: 0
//     };

//     const updatedProgress = existingProgress 
//       ? progress.map(p => p.userId === user.id && p.lessonId === lessonId ? newProgress : p)
//       : [...progress, newProgress];

//     setProgress(updatedProgress);
//     localStorage.setItem('lms_progress', JSON.stringify(updatedProgress));
//   };

//   const isLessonCompleted = (lessonId: string): boolean => {
//     if (!user) return false;
//     return progress.some(p => p.userId === user.id && p.lessonId === lessonId && p.completed);
//   };

//   const getModuleProgress = (moduleId: string): number => {
//     if (!user) return 0;
    
//     const module = modules.find(m => m.id === moduleId);
//     if (!module) return 0;

//     const totalLessons = module.lessons.length;
//     const completedLessons = module.lessons.filter(lesson => 
//       isLessonCompleted(lesson.id)
//     ).length;

//     return totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
//   };

//   const value: LMSContextType = {
//     user,
//     modules: getFilteredModules(),
//     progress,
//     currentLesson,
//     setCurrentLesson,
//     markLessonComplete,
//     isLessonCompleted,
//     getModuleProgress,
//     getFilteredModules
//   };

//   return (
//     <LMSContext.Provider value={value}>
//       {children}
//     </LMSContext.Provider>
//   );
// }

// export function useLMS() {
//   const context = useContext(LMSContext);
//   if (context === undefined) {
//     throw new Error('useLMS must be used within an LMSProvider');
//   }
//   return context;
// }