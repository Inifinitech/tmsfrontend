// "use client";

// import { createContext, useContext, useState, useEffect, useRef } from 'react';
// import { useAuth } from './auth';
// import { toast } from 'react-hot-toast';

// interface Lesson {
//   id: string;
//   title: string;
//   slug: string;
//   content: string;
//   module_id: string;
//   order: number;
//   estimated_time: number;
//   required_for: string[];
// }

// interface Module {
//   id: string;
//   title: string;
//   slug: string;
//   description: string | null;
//   type: string;
//   required_for: string[];
//   order: number;
//   lessons: Lesson[];
// }

// interface Exam {
//   id: string;
//   title: string;
//   duration: number;
//   date: string;
//   passing_marks: number;
//   total_questions: number;
//   assign_to: string[];
// }

// interface SubmissionResponse {
//   id: string;
//   exam_id: string;
//   trainee_id: string;
//   submitted_at: string;
//   score: number | null;
//   graded: boolean;
//   trainee_name: string;
//   exam_title: string;
//   answers: {
//     question_id: string;
//     answer_text: string;
//     question: string;
//     type: string;
//     answer_format: string;
//     marks: number;
//     awarded_marks: number | null;
//   }[];
// }

// interface LMSContextType {
//   modules: Module[];
//   setModules: React.Dispatch<React.SetStateAction<Module[]>>;
//   currentLesson: Lesson | null;
//   setCurrentLesson: (lesson: Lesson | null) => void;
//   isLessonCompleted: (lessonId: string) => boolean;
//   markLessonCompleted: (lessonId: string) => void;
//   exams: Exam[];
//   currentExam: Exam | null;
//   setCurrentExam: (exam: Exam | null) => void;
//   submittedExams: string[];
//   markExamSubmitted: (examId: string, submission: SubmissionResponse) => void;
//   submissions: SubmissionResponse[];
//   setSubmissions: React.Dispatch<React.SetStateAction<SubmissionResponse[]>>;
// }

// const LMSContext = createContext<LMSContextType | undefined>(undefined);

// export function LMSProvider({ children }: { children: React.ReactNode }) {
//   const { user } = useAuth();
//   const [modules, setModules] = useState<Module[]>([]);
//   const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
//   const [completedLessons, setCompletedLessons] = useState<string[]>([]);
//   const [exams, setExams] = useState<Exam[]>([]);
//   const [currentExam, setCurrentExam] = useState<Exam | null>(null);
//   const [submittedExams, setSubmittedExams] = useState<string[]>([]);
//   const [submissions, setSubmissions] = useState<SubmissionResponse[]>([]);
//   const baseWsUrl = 'wss://training.newarkfrontierstech.co.ke/tmsapp'

//   const wsRef = useRef<WebSocket | null>(null);
//   const wsRetryCount = useRef(0);
//   const maxRetries = 3;
//   const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

//   useEffect(() => {
//     if (!user) {
//       console.log('No user logged in, clearing state');
//       setModules([]);
//       setCurrentLesson(null);
//       setCompletedLessons([]);
//       setExams([]);
//       setCurrentExam(null);
//       setSubmittedExams([]);
//       setSubmissions([]);
//       localStorage.removeItem('submissions');
//       return;
//     }

//     const fetchData = async () => {
//       try {
//         const token = localStorage.getItem('access_token');
//         if (!token) throw new Error('No token found');

//         let traineeType: string | null = null;
//         if (user.role === 'trainee' || 'new_trainee' || 'existing_trainee') {
//           traineeType = user.traineeType || JSON.parse(localStorage.getItem('cached_user') || '{}').traineeType || null;
//         }

//         if (user.role === 'trainee' || 'new_trainee' || 'existing_trainee') {
//           const storedSubmissions = localStorage.getItem('submissions');
//           if (storedSubmissions) {
//             try {
//               const parsedSubmissions: SubmissionResponse[] = JSON.parse(storedSubmissions);
//               setSubmissions(parsedSubmissions.filter(s => s.trainee_id === user.id));
//             } catch (error) {
//               console.warn('Failed to parse submissions from localStorage:', error);
//               setSubmissions([]);
//             }
//           }
//         }

//         const moduleRes = await fetch(`${api}/modules`, {
//           headers: { Authorization: `Bearer ${token}` },
//           redirect: 'follow'
//         });
//         if (!moduleRes.ok) throw new Error((await moduleRes.json()).detail || 'Failed to fetch modules');
//         const moduleData = await moduleRes.json();

//         const parsedModules = moduleData
//           .map((module: any) => ({
//             ...module,
//             required_for: Array.isArray(module.required_for) ? module.required_for : ['all'],
//             lessons: (Array.isArray(module.lessons) ? module.lessons : []).filter((lesson: any) =>
//               user.role === 'trainee' || 'new_trainee' || 'existing_trainee'
//                 ? lesson.required_for.includes('all') || lesson.required_for.includes(traineeType)
//                 : true
//             ).sort((a: any, b: any) => a.order - b.order),
//           }))
//           .filter((module: any) =>
//             user.role === 'admin' || user.role === 'super_admin' || user.role === 'smt' || user.role === 'ceo'
//               ? true
//               : module.required_for.includes('all') || module.required_for.includes(traineeType)
//           )
//           .sort((a: any, b: any) => {
//             const typeOrder = { introductory: 0, general: 1, specialized: 2 };
//             return (typeOrder[a.type as keyof typeof typeOrder] ?? 3) -
//                   (typeOrder[b.type as keyof typeof typeOrder] ?? 3) ||
//                   a.order - b.order;
//           });

//         setModules(parsedModules);

//         if (user.role === 'trainee' || 'new_trainee' || 'existing_trainee') {
//           try {
//             const submittedRes = await fetch(`${api}/submissions/exams/submitted/`, {
//               headers: { Authorization: `Bearer ${token}` },
//               redirect: 'follow'
//             });
//             if (submittedRes.ok) {
//               const submittedExamIds: string[] = await submittedRes.json();
//               setSubmittedExams(submittedExamIds);
//             } else {
//               const errorData = await submittedRes.json();
//               console.warn(`Failed to fetch submitted exams: ${errorData.detail || submittedRes.statusText} (Status: ${submittedRes.status})`);
//               setSubmittedExams([]);
//             }
//           } catch (error: unknown) {
//             console.warn('Failed to fetch submitted exams:', error instanceof Error ? error.message : error);
//             setSubmittedExams([]);
//           }
//         }

//         const examRes = await fetch(`${api}/exams/`, {
//           headers: { Authorization: `Bearer ${token}` },
//           redirect: 'follow'
//         });
//         if (!examRes.ok) throw new Error((await examRes.json()).detail || 'Failed to fetch exams');
//         const examData = await examRes.json();
//         const filteredExams = examData.filter((exam: Exam) =>
//           ['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)
//             ? user.class_id && exam.assign_to.includes(user.class_id)
//             : true
//         );
//         setExams(filteredExams)
//         if (['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)) {
//           setupWebSocket();
//         }

//       } catch (error: unknown) {
//         console.error('Fetch data error:', error);
//         toast.error(error instanceof Error ? error.message : 'Failed to load modules or exams');
//         setModules([]);
//         setExams([]);
//         setSubmittedExams([]);
//         setSubmissions([]);
//       }
//     };

//     fetchData();

//     return () => {
//       if (wsRef.current) {
//         wsRef.current.close();
//         wsRef.current = null;
//         console.log('WebSocket disconnected');
//       }
//     };
//   }, [user, api]);

//   const setupWebSocket = () => {
//     const token = localStorage.getItem('access_token');
//     if (!token || !user?.class_id) {
//       return;
//     }

//     const wsUrl = `${baseWsUrl}/ws/class/${user.class_id}?token=${token}`;
//     wsRef.current = new WebSocket(wsUrl);
//     let opened = false;

//     wsRef.current.onopen = () => {
//       console.log(`WebSocket connected for class ${user.class_id}`);
//       wsRetryCount.current = 0;
//       opened = true;
//     };

//     wsRef.current.onmessage = (event) => {
//       try {
//         const data = JSON.parse(event.data);
//         console.log("WebSocket message received:", data);

//         if (
//           data?.event === 'exam_created' &&
//           Array.isArray(data?.exam?.assign_to) &&
//           data.exam.assign_to.includes(user.class_id)
//         ) {
//           setExams((prev) => {
//             if (prev.some((exam) => exam.id === data.exam.id)) return prev;

//             toast.success(`New exam: ${data.exam.title}`, { id: data.exam.id });
//             return [...prev, {
//               id: data.exam.id,
//               title: data.exam.title,
//               duration: data.exam.duration,
//               date: data.exam.date,
//               passing_marks: data.exam.passing_marks,
//               total_questions: data.exam.total_questions,
//               assign_to: data.exam.assign_to
//             }];
//           });
//         } else if (
//           data?.event === 'submission_created' &&
//           data?.submission?.trainee_id === user.id
//         ) {
//           setSubmittedExams((prev) => [...new Set([...prev, data.submission.exam_id])]);
//           const newSubmission: SubmissionResponse = {
//             id: data.submission.id,
//             exam_id: data.submission.exam_id,
//             trainee_id: data.submission.trainee_id,
//             submitted_at: data.submission.submitted_at,
//             score: data.submission.score,
//             graded: data.submission.graded,
//             trainee_name: data.submission.trainee_name,
//             exam_title: data.submission.exam_title,
//             answers: data.submission.answers.map((a: any) => ({
//               question_id: a.question_id,
//               answer_text: a.answer_text,
//               question: a.question,
//               type: a.type,
//               answer_format: a.answer_format,
//               marks: a.marks,
//               awarded_marks: a.awarded_marks
//             }))
//           };
//           setSubmissions((prev) => {
//             const updatedSubmissions = [...prev.filter((s) => s.exam_id !== data.submission.exam_id), newSubmission];
//             localStorage.setItem('submissions', JSON.stringify(updatedSubmissions));
//             return updatedSubmissions;
//           });
//         }
//       } catch (error: unknown) {
//         console.error('WebSocket message error:', error);
//       }
//     };

//     wsRef.current.onerror = (error) => {
//       console.error('WebSocket error:', error);
//     };

//     wsRef.current.onclose = (event) => {
//       console.log(`WebSocket disconnected: code=${event.code}, reason=${event.reason}`);
//       if (!opened && (event.code === 4001 || event.code === 4003)) {
//       }
//       if (wsRetryCount.current < maxRetries) {
//         wsRetryCount.current += 1;
//         setTimeout(setupWebSocket, 3000);
//       }
//     };
//   };

//   const isLessonCompleted = (lessonId: string): boolean => {
//     return completedLessons.includes(lessonId);
//   };

//   const markLessonCompleted = (lessonId: string) => {
//     setCompletedLessons((prev) => [...new Set([...prev, lessonId])]);
//   };

//   const markExamSubmitted = (examId: string, submission: SubmissionResponse) => {
//     setSubmittedExams((prev) => [...new Set([...prev, examId])]);
//     setSubmissions((prev) => {
//       const updatedSubmissions = [...prev.filter((s) => s.exam_id !== examId), submission];
//       localStorage.setItem('submissions', JSON.stringify(updatedSubmissions));
//       return updatedSubmissions;
//     });
//   };

//   return (
//     <LMSContext.Provider
//       value={{
//         modules,
//         setModules,
//         currentLesson,
//         setCurrentLesson,
//         isLessonCompleted,
//         markLessonCompleted,
//         exams,
//         currentExam,
//         setCurrentExam,
//         submittedExams,
//         markExamSubmitted,
//         submissions,
//         setSubmissions
//       }}
//     >
//       {children}
//     </LMSContext.Provider>
//   );
// }

// export function useLMS() {
//   const context = useContext(LMSContext);
//   if (!context) {
//     throw new Error('useLMS must be used within an LMSProvider');
//   }
//   return context;
// }

"use client";

import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './auth';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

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

interface Policy {
  id: string;
  title: string;
  department: string; // 'all' for company-wide policies, specific department name otherwise
  content: string;
  created_at: string;
  updated_at: string;
  order: number;
}

interface SubmissionResponse {
  id: string;
  exam_id: string;
  trainee_id: string;
  submitted_at: string;
  score: number | null;
  graded: boolean;
  trainee_name: string;
  exam_title: string;
  answers: {
    question_id: string;
    answer_text: string;
    question: string;
    type: string;
    answer_format: string;
    marks: number;
    awarded_marks: number | null;
  }[];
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
  submittedExams: string[];
  markExamSubmitted: (examId: string, submission: SubmissionResponse) => void;
  submissions: SubmissionResponse[];
  setSubmissions: React.Dispatch<React.SetStateAction<SubmissionResponse[]>>;
  policies: Policy[];
  setPolicies: React.Dispatch<React.SetStateAction<Policy[]>>;
  currentPolicy: Policy | null;
  setCurrentPolicy: (policy: Policy | null) => void;
}

const LMSContext = createContext<LMSContextType | undefined>(undefined);

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [modules, setModules] = useState<Module[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [submittedExams, setSubmittedExams] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionResponse[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [currentPolicy, setCurrentPolicy] = useState<Policy | null>(null);
  const baseWsUrl = 'wss://training.newarkfrontierstech.co.ke/tmsapp';
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const wsRef = useRef<WebSocket | null>(null);
  const wsRetryCount = useRef(0);
  const maxRetries = 3;

  // Function to check if token is expired
  const isTokenExpired = (token: string | null): boolean => {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp * 1000;
      return Date.now() >= expiry;
    } catch (e) {
      console.error('Error decoding token:', e);
      return true;
    }
  };

  useEffect(() => {
    if (!user) {
      console.log('No user logged in, clearing state');
      setModules([]);
      setCurrentLesson(null);
      setCompletedLessons([]);
      setExams([]);
      setCurrentExam(null);
      setSubmittedExams([]);
      setSubmissions([]);
      localStorage.removeItem('submissions');
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token || isTokenExpired(token)) {
      console.log('Token missing or expired, logging out');
      logout();
      toast.error('Session expired. Redirecting to login...');
      setTimeout(() => router.push('/login'), 1000);
      return;
    }

    const fetchData = async () => {
      try {
        let traineeType: string | null = null;
        if (['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)) {
          traineeType = user.traineeType || JSON.parse(localStorage.getItem('cached_user') || '{}').traineeType || null;
        }

        if (['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)) {
          const storedSubmissions = localStorage.getItem('submissions');
          if (storedSubmissions) {
            try {
              const parsedSubmissions: SubmissionResponse[] = JSON.parse(storedSubmissions);
              setSubmissions(parsedSubmissions.filter(s => s.trainee_id === user.id));
            } catch (error) {
              console.warn('Failed to parse submissions from localStorage:', error);
              setSubmissions([]);
            }
          }
        }

        const moduleRes = await fetch(`${api}/modules`, {
          headers: { Authorization: `Bearer ${token}` },
          redirect: 'follow'
        });
        if (moduleRes.status === 401) {
          console.error('Unauthorized: Invalid or expired token');
          logout();
          toast.error('Session expired. Redirecting to login...');
          router.push('/login');
          return;
        }
        if (!moduleRes.ok) throw new Error((await moduleRes.json()).detail || 'Failed to fetch modules');
        const moduleData = await moduleRes.json();

        const parsedModules = moduleData
          .map((module: any) => ({
            ...module,
            required_for: Array.isArray(module.required_for) ? module.required_for : ['all'],
            lessons: (Array.isArray(module.lessons) ? module.lessons : []).filter((lesson: any) =>
              ['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)
                ? lesson.required_for.includes('all') || lesson.required_for.includes(traineeType)
                : true
            ).sort((a: any, b: any) => a.order - b.order),
          }))
          .filter((module: any) =>
            user.role === 'admin' || user.role === 'super_admin' || user.role === 'smt' || user.role === 'ceo'
              ? true
              : module.required_for.includes('all') || module.required_for.includes(traineeType)
          )
          .sort((a: any, b: any) => {
            const typeOrder = { introductory: 0, general: 1, specialized: 2 };
            return (typeOrder[a.type as keyof typeof typeOrder] ?? 3) -
                  (typeOrder[b.type as keyof typeof typeOrder] ?? 3) ||
                  a.order - b.order;
          });

        setModules(parsedModules);

        const policyRes = await fetch(`${api}/policies/`, {
          headers: { Authorization: `Bearer ${token}` },
          redirect: 'follow'
        });
        if (policyRes.status === 401) {
          console.error('Unauthorized: Invalid or expired token');
          logout();
          toast.error('Session expired. Redirecting to login...');
          router.push('/login');
          return;
        }
        if (!policyRes.ok) throw new Error((await policyRes.json()).detail || 'Failed to fetch policies');
        const policyData = await policyRes.json();

        const filteredPolicies = policyData.filter((policy: any) =>
          user.role === 'admin' || user.role === 'super_admin' || user.role === 'smt' || user.role === 'ceo'
            ? true
            : policy.department === 'all' || policy.department === traineeType
        ).sort((a: any, b: any) => a.order - b.order);

        setPolicies(filteredPolicies);

        if (['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)) {
          try {
            const submittedRes = await fetch(`${api}/submissions/exams/submitted/`, {
              headers: { Authorization: `Bearer ${token}` },
              redirect: 'follow'
            });
            if (submittedRes.status === 401) {
              console.error('Unauthorized: Invalid or expired token');
              logout();
              toast.error('Session expired. Redirecting to login...');
              router.push('/login');
              return;
            }
            if (submittedRes.ok) {
              const submittedExamIds: string[] = await submittedRes.json();
              setSubmittedExams(submittedExamIds);
            } else {
              const errorData = await submittedRes.json();
              console.warn(`Failed to fetch submitted exams: ${errorData.detail || submittedRes.statusText} (Status: ${submittedRes.status})`);
              setSubmittedExams([]);
            }
          } catch (error: unknown) {
            console.warn('Failed to fetch submitted exams:', error instanceof Error ? error.message : error);
            setSubmittedExams([]);
          }
        }

        const examRes = await fetch(`${api}/exams/`, {
          headers: { Authorization: `Bearer ${token}` },
          redirect: 'follow'
        });
        if (examRes.status === 401) {
          console.error('Unauthorized: Invalid or expired token');
          logout();
          toast.error('Session expired. Redirecting to login...');
          router.push('/login');
          return;
        }
        if (!examRes.ok) throw new Error((await examRes.json()).detail || 'Failed to fetch exams');
        const examData = await examRes.json();
        const filteredExams = examData.filter((exam: Exam) =>
          ['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)
            ? user.class_id && exam.assign_to.includes(user.class_id)
            : true
        );
        setExams(filteredExams);

        if (['trainee', 'new_trainee', 'existing_trainee'].includes(user.role)) {
          setupWebSocket(token);
        }

      } catch (error: unknown) {
        console.error('Fetch data error:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load modules or exams');
        setModules([]);
        setExams([]);
        setSubmittedExams([]);
        setSubmissions([]);
      }
    };

    fetchData();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        console.log('WebSocket disconnected');
      }
    };
  }, [user, api, logout, router]);

  const setupWebSocket = (token: string) => {
    if (!user?.class_id || isTokenExpired(token)) {
      console.log('Token expired or no class_id, skipping WebSocket setup');
      logout();
      toast.error('Session expired. Redirecting to login...');
      router.push('/login');
      return;
    }

    const wsUrl = `${baseWsUrl}/ws/class/${user.class_id}?token=${token}`;
    wsRef.current = new WebSocket(wsUrl);
    let opened = false;

    wsRef.current.onopen = () => {
      console.log(`WebSocket connected for class ${user.class_id}`);
      wsRetryCount.current = 0;
      opened = true;
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // console.log("WebSocket message received:", data);

        if (
          data?.event === 'exam_created' &&
          Array.isArray(data?.exam?.assign_to) &&
          data.exam.assign_to.includes(user.class_id)
        ) {
          setExams((prev) => {
            if (prev.some((exam) => exam.id === data.exam.id)) return prev;

            toast.success(`New exam: ${data.exam.title}`, { id: data.exam.id });
            return [...prev, {
              id: data.exam.id,
              title: data.exam.title,
              duration: data.exam.duration,
              date: data.exam.date,
              passing_marks: data.exam.passing_marks,
              total_questions: data.exam.total_questions,
              assign_to: data.exam.assign_to
            }];
          });
        } else if (
          data?.event === 'submission_created' &&
          data?.submission?.trainee_id === user.id
        ) {
          setSubmittedExams((prev) => [...new Set([...prev, data.submission.exam_id])]);
          const newSubmission: SubmissionResponse = {
            id: data.submission.id,
            exam_id: data.submission.exam_id,
            trainee_id: data.submission.trainee_id,
            submitted_at: data.submission.submitted_at,
            score: data.submission.score,
            graded: data.submission.graded,
            trainee_name: data.submission.trainee_name,
            exam_title: data.submission.exam_title,
            answers: data.submission.answers.map((a: any) => ({
              question_id: a.question_id,
              answer_text: a.answer_text,
              question: a.question,
              type: a.type,
              answer_format: a.answer_format,
              marks: a.marks,
              awarded_marks: a.awarded_marks
            }))
          };
          setSubmissions((prev) => {
            const updatedSubmissions = [...prev.filter((s) => s.exam_id !== data.submission.exam_id), newSubmission];
            localStorage.setItem('submissions', JSON.stringify(updatedSubmissions));
            return updatedSubmissions;
          });
        }
      } catch (error: unknown) {
        console.error('WebSocket message error:', error);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current.onclose = (event) => {
      console.log(`WebSocket disconnected: code=${event.code}, reason=${event.reason}`);
      if (!opened && (event.code === 4001 || event.code === 4003)) {
        console.error('WebSocket closed due to invalid or expired token');
        logout();
        toast.error('Session expired. Redirecting to login...');
        router.push('/login');
        return;
      }
      if (wsRetryCount.current < maxRetries) {
        wsRetryCount.current += 1;
        setTimeout(() => setupWebSocket(token), 3000);
      }
    };
  };

  const isLessonCompleted = (lessonId: string): boolean => {
    return completedLessons.includes(lessonId);
  };

  const markLessonCompleted = (lessonId: string) => {
    setCompletedLessons((prev) => [...new Set([...prev, lessonId])]);
  };

  const markExamSubmitted = (examId: string, submission: SubmissionResponse) => {
    setSubmittedExams((prev) => [...new Set([...prev, examId])]);
    setSubmissions((prev) => {
      const updatedSubmissions = [...prev.filter((s) => s.exam_id !== examId), submission];
      localStorage.setItem('submissions', JSON.stringify(updatedSubmissions));
      return updatedSubmissions;
    });
  };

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
        submittedExams,
        markExamSubmitted,
        submissions,
        setSubmissions,
        policies,
        setPolicies,
        currentPolicy,
        setCurrentPolicy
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