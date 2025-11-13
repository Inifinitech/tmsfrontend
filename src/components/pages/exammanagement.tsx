"use client";

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/app/context/auth';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import Loading from './loadingcomponents';
import { Plus, FileText, Users, CheckCircle, GraduationCap, Copy, Edit, Download, Trash2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import * as XLSX from 'xlsx'

interface Question {
  id: string;
  question: string;
  type: string;
  marks: string;
  expected_answer?: string;
  answerFormat: 'sentence' | 'point';
}

interface ExamForm {
  id?: string;
  title: string;
  duration: string;
  date: string;
  passingMarks: string;
  assignTo: string[];
  questions: Question[];
  status: 'active' | 'draft' | 'archived';
}

interface Class {
  id: string;
  class_id: string;
  status: string;
  created_at: string;
}

interface Exam {
  id: string;
  title: string;
  duration: number;
  date: string;
  passing_marks: number;
  assign_to: string[];
  total_questions: number;
  status: 'active' | 'draft' | 'archived';
}

interface SubmissionAnswer {
  question_id: string;
  answer_text: string;
  question: string;
  type: string;
  answer_format: string;
  marks: number;
  awarded_marks: number | null;
}

interface Submission {
  id: string;
  exam_id: string;
  trainee_id: string;
  submitted_at: string;
  percentage: number;
  score: number | null;
  passed: boolean | null;
  graded: boolean;
  answers: SubmissionAnswer[];
  trainee_name: string;
  exam_title: string;
}

interface GradingStats {
  totalSubmissions: number;
  passedTrainees: number;
  failedTrainees: number;
  needsMarking: number;
  averageScore: number;
  totalExamMarks: number;
  gradeDistribution: { grade: string; count: number; percentage: number }[];
  traineeResults: TraineeResult[];
}

interface TraineeResult {
  trainee_name: string;
  score: number | null;
  percentage: number | null;
  passed: boolean;
}

interface TraineeAverage {
  name: string;
  email: string;
  phone: string;
  graded_exams_count: number;
  average_score: number;
}

interface Tab {
  id: 'create' | 'manage' | 'submissions' | 'grading';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function ExamManagement() {
  const { user, verifyPassword } = useAuth();
  const [examForm, setExamForm] = useState<ExamForm>({
    title: '',
    duration: '',
    date: '',
    passingMarks: '',
    assignTo: [],
    questions: [],
    status: 'active',
  });
  const [currentQuestion, setCurrentQuestion] = useState<Question>({
    id: '',
    question: '',
    type: 'essay',
    marks: '',
    expected_answer: '',
    answerFormat: 'sentence',
  });
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionForm, setSubmissionForm] = useState<{ exam_id: string; answers: SubmissionAnswer[] }>({
    exam_id: '',
    answers: [],
  });
  const [activeExamSubTab, setActiveExamSubTab] = useState<'create' | 'manage' | 'submissions' | 'grading'>('create');
  const [loading, setLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedGradeClass, setSelectedGradeClass] = useState<string | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const [gradingStats, setGradingStats] = useState<GradingStats | null>(null);
  const [loadingManageTab, setLoadingManageTab] = useState(false);
  const [loadingSubmissionTab, setLoadingSubmissionTab] = useState(false);
  const [loadingGradeTab, setLoadingGradeTab] = useState(false);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "draft" | "archived">("active");
  const [traineeAverages, setTraineeAverages] = useState<TraineeAverage[]>([]);
  const [showTraineeAverages, setShowTraineeAverages] = useState(false);
  const [canReleaseResults, setCanReleaseResults] = useState(false)
  const [deleteSubmissionId, setDeleteSubmissionId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const isClassesFetched = useRef(false);
  const wsRetryCount = useRef(0);
  const maxRetries = 3;

  const baseWsUrl = 'wss://training.newarkfrontierstech.co.ke/tmsapp';

  const tabs: Tab[] = [
    { id: 'create', label: 'Create Exam', icon: Plus },
    { id: 'manage', label: 'Manage Exams', icon: FileText },
    { id: 'submissions', label: 'Submissions', icon: Users },
    { id: 'grading', label: 'Grading', icon: CheckCircle },
  ];

  useEffect(() => {
    if (user && !isClassesFetched.current) {
      isClassesFetched.current = true;
      handleFetchClasses();
    }
  }, [user]);

  useEffect(() => {
    if (activeExamSubTab === 'manage') {
      handleFetchExams();
    }
  }, [activeExamSubTab]);

  useEffect(() => {
    if (activeExamSubTab === 'grading' && selectedGradeClass && selectedExamId) {
      handleFetchGradeStats(selectedExamId);
    }
  }, [activeExamSubTab, selectedGradeClass, selectedExamId]);

  useEffect(() => {
    if (activeExamSubTab === 'submissions' && selectedClass) {
      fetchExamsForClass();
    } else if (activeExamSubTab === 'submissions' && !selectedClass) {
      setExams([]);
      setSubmissions([]);
      setSelectedExamId(null);
    }
  }, [activeExamSubTab, selectedClass]);

  useEffect(() => {
    if (activeExamSubTab === 'grading' && selectedGradeClass) {
      fetchExamsForClass();
    }
  }, [activeExamSubTab, selectedGradeClass]);

   useEffect(() => {
    if (selectedGradeClass) {
      setTraineeAverages([]);
      setShowTraineeAverages(false);
    }
  }, [selectedGradeClass]);

  useEffect(() => {
    if (user && classes.length > 0) {
      setupWebSocket();
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        console.log('WebSocket disconnected');
      }
    };
  }, [user, classes, selectedClass]);

  useEffect(() => {
    if (selectedExamId && submissions.length > 0) {
      const allGraded = submissions.every((submission) => submission.graded);
      setCanReleaseResults(allGraded);
    } else {
      setCanReleaseResults(false);
    }
  }, [submissions, selectedExamId])

  const filteredExams = exams.filter((exam) => 
    statusFilter === "all" ? true : exam.status === statusFilter
  );

  const setupWebSocket = async () => {
    if (!user || !classes.length) return;

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    const wsUrl = user.is_admin
      ? `${baseWsUrl}/ws/admin?token=${token}`
      : `${baseWsUrl}/ws/class/${selectedClass || classes[0].id}?token=${token}`;

    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log('WebSocket connected');
      wsRetryCount.current = 0;
    };

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.event === 'exam_created') {
        toast.success(`New exam assigned: ${data.exam.title}`);
        setExams((prev) => {
          if (prev.some((exam) => exam.id === data.exam.id)) return prev;
          return [...prev, { ...data.exam, status: data.exam.status || 'released' }];
        });
      } else if (data.event === 'submission_created' && data.submission.exam_id === selectedExamId) {
        toast.success(`New submission for exam: ${data.submission.exam_title}`);
        setSubmissions((prev) => {
          if (prev.some((s) => s.id === data.submission.id)) return prev;
          return [...prev, data.submission];
        });
      } else if (data.event === "results_released" && data.exam_id === selectedExamId) {
        toast.success("Results have been released to trainees");
        setCanReleaseResults(false)
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current.onclose = (event) => {
      console.log(`WebSocket disconnected: code=${event.code}, reason=${event.reason}`);
      if (event.code === 4001 || event.code === 4003) {
        toast.error(`Connection failed: ${event.reason}`);
      }
    };
  };

  const handleFetchClasses = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoadingSubmissionTab(true);
    setLoadingGradeTab(true);
    try {
      const response = await fetch(`${api}/classes/`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch classes');
      }

      const data = await response.json();
      const validClasses = data
        .map((cls: Class) => ({
          ...cls,
          class_id: cls.class_id && typeof cls.class_id === 'string' ? cls.class_id : `Unnamed_${cls.id || 'unknown'}`,
          status: cls.status || 'unknown',
          created_at: cls.created_at || '',
        }))
        .filter((cls: Class) => cls.id && cls.status === 'active');
      setClasses(validClasses);
      if (validClasses.length === 0) {
        toast.success('No valid classes found after filtering');
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to fetch classes');
    } finally {
      setLoading(false);
      setLoadingSubmissionTab(false);
      setLoadingGradeTab(false);
    }
  };

  const handleFetchExams = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoadingManageTab(true);
    try {
      setLoading(true);
      const response = await fetch(`${api}/exams/all`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch exams');
      }

      const data = await response.json();
      setExams(data);
    } catch (error) {
      console.error('Error fetching exams:', error);
      toast.error('Failed to fetch exams');
    } finally {
      setLoading(false);
      setLoadingManageTab(false);
    }
  };

  const handleFetchSubmissions = async (examId: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoadingSubmissionTab(true);
    try {
      setLoading(true);
      const response = await fetch(`${api}/submissions/?exam_id=${examId}`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch submissions');
      }

      const data = await response.json();
      console.log("Fetched submission data for exam_id", examId, ":", data);
      setSubmissions(data.filter((submission: Submission) => submission.exam_id === examId));
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast.error('Failed to fetch submissions');
    } finally {
      setLoading(false);
      setLoadingSubmissionTab(false);
    }
  };

  const handleFetchTraineeAverages = async (classId: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    try {
      setLoadingGradeTab(true);
      const response = await fetch(`${api}/submissions/${classId}/trainee_averages`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch trainee averages');
      }

      const data = await response.json();
      setTraineeAverages(data);
      setShowTraineeAverages(true);
    } catch (error) {
      console.error('Error fetching trainee averages:', error);
      toast.error('Failed to fetch trainee averages');
    } finally {
      setLoadingGradeTab(false);
    }
  };

  const handleRecreateExam = async (exam: Exam) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${api}/exams/${exam.id}/recreate`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to recreate exam');
      }

      const newExamData = await response.json();
      setExamForm({
        id: newExamData.id,
        title: newExamData.title,
        duration: newExamData.duration.toString(),
        date: newExamData.date,
        passingMarks: newExamData.passing_marks.toString(),
        assignTo: newExamData.assign_to || [],
        questions: newExamData.questions.map((q: any) => ({
          id: q.id,
          question: q.question,
          type: q.type,
          marks: q.marks.toString(),
          expected_answer: q.expected_answer || "",
          answerFormat: q.answer_format,
        })),
        status: newExamData.status || 'draft',
      });
      setActiveExamSubTab('create');
      toast.success('Exam recreated successfully, ready for editing');
    } catch (error) {
      console.error('Error recreating exam:', error);
      toast.error('Failed to recreate exam');
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    if (!currentQuestion.question || !currentQuestion.marks || !currentQuestion.answerFormat) {
      toast.error('Please fill in all question fields');
      return;
    }
    setExamForm({
      ...examForm,
      questions: [...examForm.questions, { ...currentQuestion, id: uuidv4() }],
    });
    setCurrentQuestion({
      id: '',
      question: '',
      type: 'essay',
      marks: '',
      expected_answer: '',
      answerFormat: 'sentence',
    });
    toast.success('Question added to exam');
  };

  const handleEditQuestion = (question: Question) => {
    setEditingQuestion({ ...question });
  };

  const handleSaveQuestion = () => {
    if (!editingQuestion || !editingQuestion.question || !editingQuestion.marks || !editingQuestion.answerFormat) {
      toast.error('Please fill in all question fields');
      return;
    }
    setExamForm({
      ...examForm,
      questions: examForm.questions.map((q) =>
        q.id === editingQuestion.id ? { ...editingQuestion } : q
      ),
    });
    setEditingQuestion(null);
    toast.success('Question updated successfully');
  };

  const handleCreateExam = async () => {
    if (!examForm.title || !examForm.duration || !examForm.date || !examForm.passingMarks || !examForm.assignTo.length || !examForm.questions.length) {
      toast.error('Please fill in all required fields and add at least one question');
      return;
    }

    setLoading(true);
    setLoadingCreate(true);
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      setLoading(false);
      setLoadingCreate(false);
      return;
    }

    try {
      const method = examForm.id ? 'PUT' : 'POST';
      const url = examForm.id ? `${api}/exams/${examForm.id}` : `${api}/exams/`;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: examForm.id,
          title: examForm.title,
          duration: parseInt(examForm.duration),
          date: examForm.date,
          passing_marks: parseInt(examForm.passingMarks),
          assign_to: examForm.assignTo,
          questions: examForm.questions.map((q) => ({
            id: q.id,
            question: q.question,
            type: q.type,
            marks: parseInt(q.marks),
            expected_answer: q.expected_answer,
            answer_format: q.answerFormat,
          })),
          status: 'active',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create or update exam');
      }

      toast.success(examForm.id ? 'Exam updated and assigned to selected classes' : 'Exam created and assigned to selected classes');
      resetForm();
      if (activeExamSubTab !== 'manage') {
        setActiveExamSubTab('manage');
      }
      handleFetchExams();
    } catch (error) {
      console.error('Error creating/updating exam:', error);
      toast.error('Failed to create or update exam');
    } finally {
      setLoading(false);
      setLoadingCreate(false);
    }
  };

  const handleSaveAsDraft = async () => {
    if (!examForm.title || !examForm.duration || !examForm.date || !examForm.passingMarks || !examForm.questions.length) {
      toast.error('Please fill in all required fields and add at least one question');
      return;
    }

    setLoading(true);
    setLoadingCreate(true);
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      setLoading(false);
      setLoadingCreate(false);
      return;
    }

    try {
      const method = examForm.id ? 'PUT' : 'POST';
      const url = examForm.id ? `${api}/exams/${examForm.id}` : `${api}/exams/`;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: examForm.id,
          title: examForm.title,
          duration: parseInt(examForm.duration),
          date: examForm.date,
          passing_marks: parseInt(examForm.passingMarks),
          assign_to: examForm.assignTo,
          questions: examForm.questions.map((q) => ({
            id: q.id,
            question: q.question,
            type: q.type,
            marks: parseInt(q.marks),
            expected_answer: q.expected_answer,
            answer_format: q.answerFormat,
          })),
          status: 'draft',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to save exam as draft');
      }

      toast.success(examForm.id ? 'Exam draft updated successfully' : 'Exam saved as draft');
      resetForm();
      if (activeExamSubTab !== 'manage') {
        setActiveExamSubTab('manage');
      }
      handleFetchExams();
    } catch (error) {
      console.error('Error saving exam as draft:', error);
      toast.error('Failed to save exam as draft');
    } finally {
      setLoading(false);
      setLoadingCreate(false);
    }
  };

  const handleEditExam = async (exam: Exam) => {
    try {
      const response = await fetch(`${api}/exams/${exam.id}`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('access_token')}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch exam details');
      }

      const examData = await response.json();
      setExamForm({
        id: examData.id,
        title: examData.title,
        duration: examData.duration.toString(),
        date: examData.date,
        passingMarks: examData.passing_marks.toString(),
        assignTo: examData.assign_to || [],
        questions: examData.questions.map((q: any) => ({
          id: q.id,
          question: q.question,
          type: q.type,
          marks: q.marks.toString(),
          expected_answer: q.expected_answer || "",
          answerFormat: q.answer_format,
        })),
        status: examData.status || 'draft',
      });
      setActiveExamSubTab('create');
    } catch (error) {
      console.error('Error fetching exam details:', error);
      toast.error('Failed to load exam for editing');
    }
  };

  const resetForm = () => {
    setExamForm({
      title: '',
      duration: '',
      date: '',
      passingMarks: '',
      assignTo: [],
      questions: [],
      status: 'draft',
    });
    setCurrentQuestion({
      id: '',
      question: '',
      type: 'essay',
      marks: '',
      expected_answer: '',
      answerFormat: 'sentence',
    });
  };

  const handleChangeStatus = async (examId: string, newStatus: "draft" | "active" | "archived") => {
    setLoading(true);
    try {
      const response = await fetch(`${api}/exams/${examId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('access_token')}`,
          "Cache-Control": "no-cache",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to update exam status");
      }

      const updatedExam = await response.json();
      setExams((prevExams) =>
        prevExams.map((exam) =>
          exam.id === examId ? { ...exam, status: updatedExam.status } : exam
        )
      );
      toast.success(`Exam status updated to ${newStatus}`);
    } catch (error: any) {
      console.error("Error updating exam status:", error);
      toast.error(error.message.includes("Cannot update question")
        ? "Cannot modify questions with submissions for an active exam"
        : error.message.includes("Invalid UUID")
        ? `Invalid UUID in request: ${error.message}`
        : error.message || "Failed to update exam status");
    } finally {
      setLoading(false);
    }
  };

  const handleGradeSubmission = async (submission: Submission) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    const updatedAnswers = submission.answers.map((answer) => ({
      question_id: answer.question_id,
      answer_text: answer.answer_text,
      awarded_marks: answer.awarded_marks || 0,
    }));

    try {
      setLoadingSubmissionTab(true);
      const response = await fetch(`${api}/submissions/${submission.id}/grade`, {
        method: 'PUT',
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
        body: JSON.stringify({
          score: updatedAnswers.reduce((sum, a) => sum + (a.awarded_marks || 0), 0),
          graded: true,
          answers: updatedAnswers,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to grade submission');
      }

      toast.success('Submission graded successfully');
      setGradingSubmission(null);
      if (activeExamSubTab === 'submissions' && selectedExamId) {
        handleFetchSubmissions(selectedExamId);
      }
    } catch (error) {
      console.error('Error grading submission:', error);
      toast.error('Failed to grade submission');
    } finally {
      setLoadingSubmissionTab(false);
    }
  };

  const handleFetchGradeStats = async (examId: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoadingGradeTab(true);
    try {
      const response = await fetch(`${api}/exams/${examId}/results-grouped?class_id=${selectedGradeClass}`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to fetch grading stats");
      }
      const data = await response.json();

      const totalSubmissions = data.passed.length + data.failed.length + data.ungraded.length;
      const allPercentages = [...data.passed, ...data.failed]
        .filter((s: Submission) => s.percentage !== null)
        .map((s: Submission) => s.percentage);
      const totalExamMarks = data.totalExamMarks || 100;
      const averageScore = allPercentages.length
        ? Number((allPercentages.reduce((a: number, b: number) => a + b, 0) / allPercentages.length).toFixed(2))
        : 0;

      const selectedExam = exams.find((exam) => exam.id === examId);
      const passingMarks = selectedExam ? selectedExam.passing_marks : 70;

      const traineeResults: TraineeResult[] = [...data.passed, ...data.failed, ...data.ungraded].map((submission: Submission) => ({
        trainee_name: submission.trainee_name,
        score: submission.score,
        percentage: submission.percentage,
        passed: submission.passed !== null ? submission.passed : false,
      }));

      const gradeDist = calculateGradeDistribution(allPercentages);

      setGradingStats({
        totalSubmissions,
        passedTrainees: data.passed.length,
        failedTrainees: data.failed.length,
        needsMarking: data.ungraded.length,
        averageScore,
        totalExamMarks,
        gradeDistribution: gradeDist,
        traineeResults,
      });
      setShowTraineeAverages(false);
    } catch (error) {
      console.error('Error fetching grading stats:', error);
      toast.error('Failed to fetch grading stats');
    } finally {
      setLoadingGradeTab(false);
    }
  };

  const fetchExamsForClass = async () => {
    if (!selectedClass && !selectedGradeClass) return;
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    const classId = activeExamSubTab === 'submissions' ? selectedClass : selectedGradeClass;
    if (!classId) return;

    setLoadingSubmissionTab(true);
    setLoadingGradeTab(true);
    try {
      const response = await fetch(`${api}/exams/${classId}/exams`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch exams');
      }
      const data = await response.json();
      setExams(data);
      setSelectedExamId(null);
      setSubmissions([]);
      setGradingStats(null);
      setShowTraineeAverages(false);
    } catch (error) {
      console.error('Error fetching exams for class:', error);
      toast.error('Failed to fetch exams for class');
    } finally {
      setLoadingSubmissionTab(false);
      setLoadingGradeTab(false);
    }
  };

  const calculateGradeDistribution = (percentages: number[]) => {
    const gradeRanges = [
      { grade: '90-100', min: 90, max: 100 },
      { grade: '80-89', min: 80, max: 89 },
      { grade: '70-79', min: 70, max: 79 },
      { grade: '60-69', min: 60, max: 69 },
      { grade: '0-59', min: 0, max: 59 },
    ];

    const totalSubmissions = percentages.length;
    const distribution = gradeRanges.map((range) => {
      const count = percentages.filter((percentage) => percentage >= range.min && percentage <= range.max).length;
      return {
        grade: range.grade,
        count,
        percentage: totalSubmissions ? Number(((count / totalSubmissions) * 100).toFixed(2)) : 0,
      };
    });

    return distribution;
  };

  const handleDownloadXLSX = () => {
    if (!gradingStats || !selectedExamId) {
      toast.error('No data available to download');
      return;
    }

    const selectedExam = exams.find((exam) => exam.id === selectedExamId);
    const worksheetData = gradingStats.traineeResults.map((result) => ({
      'Trainee Name': result.trainee_name,
      'Score': result.score ?? 'Pending',
      'Percentage (%)': result.percentage ?? 'Pending',
      'Status': result.passed ? 'Passed' : 'Failed',
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Grading Report');
    
    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
    ];

    XLSX.writeFile(workbook, `Grading_Report_${selectedExam?.title || 'Exam'}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleDownloadTraineeAverageXLSX = () => {
    if (!traineeAverages || traineeAverages.length === 0 || !selectedGradeClass){
     toast.error('No trainee average data available to download')
    }
    
    const selectedClass = classes.find((cls) => cls.id === selectedGradeClass);
    const worksheetData = traineeAverages.map((trainee) => ({
      'Name': trainee.name,
      'Phone': trainee.phone,
      'Email': trainee.email,
      'Graded Exams': trainee.graded_exams_count,
      'Average Score (%)': trainee.average_score
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Average Grading Report')

    worksheet['!cols'] = [
      { wch: 20},
      { wch: 25},
      { wch: 15},
      { wch: 15},
      { wch: 15}
    ];

    XLSX.writeFile(workbook, `Average_Grades_for_${selectedClass?.class_id || 'Class'}_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const handleReleaseResults = async () => {
    if (!selectedExamId || !user?.is_admin) return;

    setLoading(true);
    setLoadingSubmissionTab(true);
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        toast.error("No authentication token found");
        return;
      }

      const response = await fetch(`${api}/submissions/${selectedExamId}/release-results`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to release results");
      }

      toast.success("Results released successfully to trainees");
      setCanReleaseResults(false); // Disable button after release
      // Optionally refresh submissions or exam data if needed
      handleFetchSubmissions(selectedExamId);
    } catch (error) {
      console.error("Error releasing results:", error);
      toast.error("Failed to release results");
    } finally {
      setLoading(false);
      setLoadingSubmissionTab(false);
    }
  };

  const handleDeleteSubmission = async () => {
    if (!deleteSubmissionId || !deletePassword) return;

    setIsDeleting(true);
    try {
      const isPasswordValid = await verifyPassword(deletePassword);
      if (!isPasswordValid) {
        toast.error('Invalid password');
        return;
      }

      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/submissions/${deleteSubmissionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete submission');
      }

      toast.success('Submission deleted successfully');
      setDeleteSubmissionId(null);
      setDeletePassword('');
      
      if (selectedExamId) {
        handleFetchSubmissions(selectedExamId);
      }
    } catch (error) {
      console.error('Error deleting submission:', error);
      toast.error('Failed to delete submission');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <nav className="-mb-px flex space-x-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveExamSubTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeExamSubTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {activeExamSubTab === 'create' && (
        loadingCreate ? (
          <div className="min-h-screen flex items-center justify-center bg-white">
            <Loading />
          </div>
        ) : (
          <Card className="bg-cyan-50">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <GraduationCap className="w-5 h-5" />
                <span>{examForm.id ? 'Edit Exam' : 'Create New Exam'}</span>
              </CardTitle>
              <CardDescription>{examForm.id ? 'Modify exam parameters and questions' : 'Design and configure exam parameters'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="examTitle">Exam Title *</Label>
                  <Input
                    id="examTitle"
                    value={examForm.title}
                    onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                    placeholder="e.g., Loan Processing Assessment"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={examForm.duration}
                    onChange={(e) => setExamForm({ ...examForm, duration: e.target.value })}
                    placeholder="60"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="datetime-local"
                    value={examForm.date}
                    onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="passingMarks">Passing Marks *</Label>
                  <Input
                    id="passingMarks"
                    type="number"
                    value={examForm.passingMarks}
                    onChange={(e) => setExamForm({ ...examForm, passingMarks: e.target.value })}
                    placeholder="70"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Assign To Classes *</Label>
                <div className="flex flex-wrap gap-2">
                  {classes.length === 0 && (
                    <p className="text-sm text-gray-500">No classes available</p>
                  )}
                  {classes.map((classItem) => (
                    <Badge
                      key={classItem.id}
                      variant={examForm.assignTo.includes(classItem.id) ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => {
                        if (loading) return;
                        const updated = examForm.assignTo.includes(classItem.id)
                          ? examForm.assignTo.filter((c) => c !== classItem.id)
                          : [...examForm.assignTo, classItem.id];
                        setExamForm({ ...examForm, assignTo: updated });
                      }}
                    >
                      {classItem.class_id.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Questions ({examForm.questions.length})</h4>
                {examForm.questions.length > 0 ? (
                  <div className="border rounded-lg p-4 max-h-60 overflow-y-auto bg-green-100">
                    {examForm.questions.map((question, index) => (
                      <div key={question.id} className="flex items-center justify-between p-2 border-b last:border-b-0">
                        <div className="flex-1">
                          <p className="text-sm font-medium">Question {index + 1}: {question.question}</p>
                          <p className="text-sm text-gray-600">Format: {question.answerFormat}</p>
                          <p className="text-sm text-gray-600">Marks: {question.marks}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditQuestion(question)}
                          disabled={loading}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">No questions added yet.</p>
                )}
                <h4 className="font-medium">Add Question</h4>
                <div className="space-y-2">
                  <Label htmlFor="questionText">Question Text *</Label>
                  <Textarea
                    id="questionText"
                    value={currentQuestion.question}
                    onChange={(e) => setCurrentQuestion({ ...currentQuestion, question: e.target.value })}
                    placeholder="Enter question..."
                    rows={2}
                    className="bg-blue-100"
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expectedAnswer" className="italic text-gray-500">
                    Expected Answer (optional)
                  </Label>
                  <Textarea
                    id="expectedAnswer"
                    value={currentQuestion.expected_answer || ""}
                    onChange={(e) => setCurrentQuestion({ ...currentQuestion, expected_answer: e.target.value })}
                    placeholder="Enter expected answer..."
                    rows={2}
                    className="bg-pink-100"
                    disabled={loading}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="answerFormat">Answer Format *</Label>
                    <Select
                      value={currentQuestion.answerFormat}
                      onValueChange={(value: 'sentence' | 'point') => setCurrentQuestion({ ...currentQuestion, answerFormat: value })}
                      disabled={loading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select answer format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sentence">Sentence</SelectItem>
                        <SelectItem value="point">Point Form</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="questionMarks">Marks *</Label>
                    <Input
                      id="questionMarks"
                      type="number"
                      value={currentQuestion.marks}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, marks: e.target.value })}
                      placeholder="5"
                      disabled={loading}
                    />
                  </div>
                </div>
                <Button onClick={addQuestion} disabled={loading}>Add Question</Button>
              </div>

              <div className="flex space-x-2">
                <Button onClick={handleCreateExam} className="flex-1" disabled={loading}>
                  {examForm.id && examForm.status === 'draft' ? 'Release Exam' : 'Create & Assign Exam'}
                </Button>
                <Button variant="outline" onClick={handleSaveAsDraft} disabled={loading}>
                  Save as Draft
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      )}

      {activeExamSubTab === 'manage' && (
        loadingManageTab ? (
          <ManageTabLoadingSkeleton />
        ) : (
          <Card className="bg-purple-50">
            <CardHeader>
              <CardTitle>Active Exams</CardTitle>
              <CardDescription>Monitor and manage assigned exams</CardDescription>
              <div className='flex space-x-2'>
                <Button
                  variant={statusFilter === 'active' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('active')}
                >
                  Active
                </Button>
                <Button
                  variant={statusFilter === 'draft' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('draft')}
                >
                  Drafts
                </Button>
                <Button
                  variant={statusFilter === 'archived' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('archived')}
                >
                  Archived
                </Button>
                <Button
                  variant={statusFilter === 'all' ? 'default' : 'outline'}
                  onClick={() => setStatusFilter('all')}
                >
                  All Statuses
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {exams.length === 0 ? (
                  <p className="text-gray-600">No exams available. Create an exam to see it here.</p>
                ) : (
                  filteredExams.map((exam) => (
                    <div key={exam.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold">
                            {exam.title} {<Badge variant={exam.status==='active' ? 'default' : 'outline'}>{exam.status}</Badge>}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600">
                            <span>Duration: {exam.duration} min</span>
                            <span>Date: {new Date(exam.date).toLocaleDateString()}</span>
                            <span>Passing Marks: {exam.passing_marks}</span>
                            <span>Total Questions: {exam.total_questions}</span>
                            <span>
                              Assigned Classes:{' '}
                              {exam.assign_to?.length > 0
                                ? exam.assign_to
                                    .map((classId) => {
                                      const classData = classes.find((cls) => cls.id === classId);
                                      return classData ? classData.class_id.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : classId;
                                    })
                                    .join(', ')
                                : 'None'}
                            </span>
                          </div>
                        </div>
                        <div className="flex space-x-2 ml-4">
                          <Select
                            value={exam.status}
                            onValueChange={(value: "draft" | "active" | "archived") =>
                              handleChangeStatus(exam.id, value)
                            }
                            disabled={loading}
                          >
                            <SelectTrigger className="w-[120px]">
                              <SelectValue placeholder="Change Status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button size="sm" variant="outline" onClick={() => handleEditExam(exam)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleRecreateExam(exam)}>
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        )
      )}

      {activeExamSubTab === 'submissions' && (
        loadingSubmissionTab ? (
          <SubmissionTabLoadingSkeleton />
        ) : (
          <Card className="bg-blue-100">
            <CardHeader>
              <CardTitle>Exam Submissions</CardTitle>
              <CardDescription>Review and manage trainee submissions</CardDescription>
            </CardHeader>
            <CardContent>
              {user?.is_admin ? (
                <div className="space-y-6">
                  <div>
                    <Label className="mb-2 block">Select Class</Label>
                    <div className="flex flex-wrap gap-2">
                      {classes.length === 0 ? (
                        <p className="text-gray-600">No classes available.</p>
                      ) : (
                        classes.map((cls) => (
                          <button
                            key={cls.id}
                            onClick={() => {
                              setSelectedClass(cls.id);
                              setSelectedExamId(null);
                              setSubmissions([]);
                            }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                              selectedClass === cls.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white dark:border-gray-600'
                            }`}
                            disabled={loading}
                          >
                            {cls.class_id.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                  {selectedClass && (
                    <div>
                      <Label className="mb-2 block mt-4">Select Exam</Label>
                      <div className="flex flex-wrap gap-2">
                        {exams.length === 0 ? (
                          <p className="text-gray-600">No exams available for this class.</p>
                        ) : (
                          exams.map((exam) => (
                            <button
                              key={exam.id}
                              onClick={() => {
                                setSelectedExamId(exam.id);
                                handleFetchSubmissions(exam.id);
                              }}
                              className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                                selectedExamId === exam.id
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white dark:border-gray-600'
                              }`}
                              disabled={loading}
                            >
                              {exam.title}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  {selectedClass === null ? (
                    <p className="text-gray-600">Select a class to view exams.</p>
                  ) : selectedExamId === null ? (
                    <p className="text-gray-600">Select an exam to view submissions.</p>
                  ) : submissions.length === 0 ? (
                    <p className="text-gray-600">No submissions available for this exam.</p>
                  ) : (
                    <>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <Input
                          placeholder="Search trainee names..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-80"
                        />
                        {canReleaseResults && user?.is_admin && (
                          <Button onClick={handleReleaseResults} disabled={loading}>
                            Release Results
                          </Button>
                        )}
                      </div>
                    </div>
                    {submissions
                      .filter(submission => 
                        submission.trainee_name.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                      .map((submission) => (
                      <div key={submission.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="font-medium">{submission.trainee_name}</h4>
                              <Badge
                                variant={
                                  submission.graded
                                    ? 'default'
                                    : submission.score === null
                                    ? 'destructive'
                                    : 'secondary'
                                }
                              >
                                {submission.graded ? 'Graded' : 'Needs Review'}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-1">{submission.exam_title}</p>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span>Submitted: {new Date(submission.submitted_at).toLocaleString('en-US', { 
                                timeZone: 'Africa/Nairobi',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}</span>
                              <span>Score: {submission.score ?? 'Pending'}</span>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setGradingSubmission(submission)}
                              disabled={loading}
                            >
                              Mark
                            </Button>
                            {user?.role === 'super_admin' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDeleteSubmissionId(submission.id)}
                                disabled={loading}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    </>
                  )}
                </div>
              ) : (
                <p className="text-gray-600">Access restricted to administrators.</p>
              )}
            </CardContent>
          </Card>
        )
      )}

      {activeExamSubTab === 'grading' && (
        loadingGradeTab ? (
          <GradingTabLoadingSkeleton />
        ) : (
          <Card className="bg-indigo-100">
            <CardHeader>
              <CardTitle>Grading Center</CardTitle>
              <CardDescription>Review and finalize exam grades</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <Label className="mb-2 block">Select Class</Label>
                  <div className="flex flex-wrap gap-2">
                    {classes.length === 0 ? (
                      <p className="text-gray-600">No classes available.</p>
                    ) : (
                      classes.map((cls) => (
                        <button
                          key={cls.id}
                          onClick={() => setSelectedGradeClass(cls.id)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                            selectedGradeClass === cls.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white dark:border-gray-600'
                          }`}
                        >
                          {cls.class_id.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                        </button>
                      ))
                    )}
                  </div>
                </div>
                {selectedGradeClass && (
                  <div>
                    <Label className="mb-2 block mt-4">Select Exam</Label>
                    <div className="flex flex-wrap gap-2">
                      {exams.length === 0 ? (
                        <p className="text-gray-600">No exams available for this class.</p>
                      ) : (
                        exams.map((exam) => (
                          <button
                            key={exam.id}
                            onClick={() => setSelectedExamId(exam.id)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                              selectedExamId === exam.id
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white dark:border-gray-600'
                            }`}
                          >
                            {exam.title}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
                {selectedGradeClass && (
                  <div className="flex items-center space-x-4 mt-4">
                    <Button
                      variant="outline"
                      onClick={() => handleFetchTraineeAverages(selectedGradeClass)}
                      disabled={loading}
                    >
                      View Trainee Averages
                    </Button>
                  </div>
                )}
                {selectedGradeClass === null ? (
                  <p className="text-gray-600">Select a class to view exams.</p>
                ) : showTraineeAverages ? (
                  <div className="space-y-8">
                    <div>
                      <div className='flex items-center gap-4 mb-3'>
                      <h4 className="font-medium">Trainee Averages</h4>
                      <button
                          onClick={handleDownloadTraineeAverageXLSX}
                          disabled={!traineeAverages.length}
                          className='flex items-center text-white bg-indigo-500 hover:bg-indigo-700 px-2 py-1 rounded-lg'
                        > 
                          <Download className="w-4 h-4 mr-2" />
                          Download Report
                        </button>
                      </div>
                      {traineeAverages.length === 0 ? (
                        <p className="text-gray-600">No graded exams available for trainees in this class.</p>
                      ) : (
                        <div className="border rounded-lg overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-gray-100 dark:bg-gray-800">
                                <th className="p-3 text-left">Name</th>
                                <th className="p-3 text-left">Email</th>
                                <th className="p-3 text-left">Phone</th>
                                <th className="p-3 text-left">Graded Exams</th>
                                <th className="p-3 text-left">Average Score</th>
                              </tr>
                            </thead>
                            <tbody>
                              {traineeAverages.map((trainee, index) => (
                                <tr key={index} className="border-t">
                                  <td className="p-3">{trainee.name}</td>
                                  <td className="p-3">{trainee.email}</td>
                                  <td className="p-3">{trainee.phone}</td>
                                  <td className="p-3">{trainee.graded_exams_count}</td>
                                  <td className="p-3">{trainee.average_score}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : selectedExamId === null ? (
                  <p className="text-gray-600">Select an exam to view grading stats or view trainee averages.</p>
                ) : gradingStats ? (
                  <div className="space-y-8">
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                      <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{gradingStats.totalSubmissions}</div>
                        <div className="text-sm text-blue-700">Total Submissions</div>
                      </div>
                      <div className="bg-cyan-50 dark:bg-cyan-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-cyan-600">{gradingStats.passedTrainees}</div>
                        <div className="text-sm text-cyan-700">Passed</div>
                      </div>
                      <div className="bg-red-50 dark:bg-red-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">{gradingStats.failedTrainees}</div>
                        <div className="text-sm text-red-700">Failed</div>
                      </div>
                      <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600">{gradingStats.needsMarking}</div>
                        <div className="text-sm text-orange-700">Needs Review</div>
                      </div>
                      <div className="bg-purple-50 dark:bg-purple-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">{gradingStats.averageScore}%</div>
                        <div className="text-sm text-purple-700">Avg Score</div>
                      </div>
                      <div className="bg-teal-50 dark:bg-teal-950/20 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-teal-600">{gradingStats.totalExamMarks}</div>
                        <div className="text-sm text-teal-700">Total Exam Marks</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium mb-3">Grade Distribution</h4>
                        <div className="space-y-2">
                          {gradingStats.gradeDistribution.map((item, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <span className="text-sm">{item.grade}</span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-blue-500 h-2 rounded-full"
                                    style={{ width: `${item.percentage}%` }}
                                  ></div>
                                </div>
                                <span className="text-sm w-8">{item.count}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium">Trainee Results</h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadXLSX}
                          disabled={!gradingStats.traineeResults.length}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download Report
                        </Button>
                      </div>
                      {gradingStats.traineeResults.length === 0 ? (
                        <p className="text-gray-600">No trainee results available.</p>
                      ) : (
                        <div className="border rounded-lg overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-gray-100 dark:bg-gray-800">
                                <th className="p-3 text-left">Trainee Name</th>
                                <th className="p-3 text-left">Score</th>
                                <th className="p-3 text-left">Percentage</th>
                                <th className="p-3 text-left">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {gradingStats.traineeResults.map((result, index) => (
                                <tr
                                  key={index}
                                  className={`border-t ${
                                    result.passed ? 'bg-green-50 dark:bg-green-950/20' : 'bg-red-50 dark:bg-red-950/20'
                                  }`}
                                >
                                  <td className="p-3">{result.trainee_name}</td>
                                  <td className="p-3">{result.score ?? 'Pending'}</td>
                                  <td className="p-3">{result.percentage !== null ? `${result.percentage}%` : 'Pending'}</td>
                                  <td className="p-3">
                                    {(() => {
                                    const isPending = result.percentage == null;
                                    const isPassed = result.passed === true;

                                    const variant = isPending
                                      ? "neutral"
                                      : isPassed
                                        ? "default"
                                        : "destructive";

                                    const label = isPending
                                      ? "Pending"
                                      : isPassed
                                        ? "Passed"
                                        : "Failed";

                                    return <Badge variant={variant}>{label}</Badge>;
                                  })()}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-600">Select an exam to view grading stats or view trainee averages.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )
      )}


      {gradingSubmission && (
        <Dialog open={!!gradingSubmission} onOpenChange={() => setGradingSubmission(null)}>
          <DialogContent  className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Grade submission for: {gradingSubmission.trainee_name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">Exam: {gradingSubmission.exam_title}</p>
              {gradingSubmission.answers.map((answer, index) => (
                <div key={answer.question_id} className="border p-3 rounded">
                  <p className="font-medium">Question {index + 1}: {answer.question}</p>
                  <p className="text-sm text-gray-600">Format: {answer.answer_format}</p>
                  <Textarea
                    value={answer.answer_text}
                    readOnly
                    rows={answer.answer_format === 'point' ? 4 : 2}
                    className="mt-2"
                  />
                  <div className="mt-2">
                    <Label htmlFor={`marks-${answer.question_id}`}>Awarded Marks</Label>
                    <Select
                      value={answer.awarded_marks?.toString() || ''}
                      onValueChange={(value) => {
                        const updatedSubmission = { ...gradingSubmission };
                        updatedSubmission.answers[index].awarded_marks = parseInt(value);
                        setGradingSubmission(updatedSubmission);
                      }}
                    >
                      <SelectTrigger id={`marks-${answer.question_id}`}>
                        <SelectValue placeholder="Select marks" />
                      </SelectTrigger>
                      <SelectContent>
                        {[...Array(answer.marks + 1)].map((_, i) => (
                          <SelectItem key={i} value={i.toString()}>
                            {i}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-gray-500">/ {answer.marks}</span>
                  </div>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGradingSubmission(null)}>
                Cancel
              </Button>
              <Button onClick={() => handleGradeSubmission(gradingSubmission)}>
                Save Grades
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {deleteSubmissionId && (
        <Dialog open={!!deleteSubmissionId} onOpenChange={() => {
          setDeleteSubmissionId(null);
          setDeletePassword('');
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Submission</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                This action cannot be undone. Please enter your password to confirm deletion.
              </p>
              <div className="space-y-2">
                <Label htmlFor="deletePassword">Password</Label>
                <Input
                  id="deletePassword"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => {
                  setDeleteSubmissionId(null);
                  setDeletePassword('');
                }}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleDeleteSubmission}
                disabled={isDeleting || !deletePassword}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {editingQuestion && (
        <Dialog open={!!editingQuestion} onOpenChange={() => setEditingQuestion(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Question</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editQuestionText">Question Text *</Label>
                <Textarea
                  id="editQuestionText"
                  value={editingQuestion.question}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, question: e.target.value })}
                  placeholder="Enter question..."
                  rows={2}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editExpectedAnswer" className="italic text-gray-500">
                  Expected Answer (optional)
                </Label>
                <Textarea
                  id="editExpectedAnswer"
                  value={editingQuestion.expected_answer ?? ""}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, expected_answer: e.target.value })}
                  placeholder="Enter expected answer..."
                  rows={2}
                  className="bg-gray-100"
                  disabled={loading}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="editAnswerFormat">Answer Format *</Label>
                  <Select
                    value={editingQuestion.answerFormat}
                    onValueChange={(value: 'sentence' | 'point') => setEditingQuestion({ ...editingQuestion, answerFormat: value })}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select answer format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sentence">Sentence</SelectItem>
                      <SelectItem value="point">Point Form</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editQuestionMarks">Marks *</Label>
                  <Input
                    id="editQuestionMarks"
                    type="number"
                    value={editingQuestion.marks}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, marks: e.target.value })}
                    placeholder="5"
                    disabled={loading}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingQuestion(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveQuestion} disabled={loading}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function GradingTabLoadingSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Grading Center</CardTitle>
        <CardDescription>Review and finalize exam grades</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[...Array(3)].map((_, idx) => (
            <Skeleton key={idx} width={100} height={36} borderRadius={8} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {[...Array(5)].map((_, idx) => (
            <Skeleton key={idx} width={120} height={36} borderRadius={8} />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
          {[...Array(5)].map((_, idx) => (
            <div key={idx} className="p-4 rounded-lg bg-gray-100 dark:bg-gray-800">
              <Skeleton height={28} width={60} />
              <Skeleton height={14} width={100} className="mt-2" />
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-3">
          <Skeleton width={160} height={20} />
          {[...Array(5)].map((_, idx) => (
            <div key={idx} className="flex items-center gap-20">
              <Skeleton width={100} height={14} />
              <Skeleton width={100} height={8} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function SubmissionTabLoadingSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Exam Submissions</CardTitle>
        <CardDescription>Review and manage trainee submissions</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[...Array(3)].map((_, idx) => (
            <Skeleton key={idx} width={100} height={36} borderRadius={8} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {[...Array(5)].map((_, idx) => (
            <Skeleton key={idx} width={120} height={36} borderRadius={8} />
          ))}
        </div>
        {[...Array(7)].map((_, idx) => (
          <div key={idx} className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-2 w-full">
                <Skeleton width={120} height={16} />
                <Skeleton width={200} height={12} />
                <div className="flex space-x-4">
                  <Skeleton width={140} height={12} />
                  <Skeleton width={80} height={12} />
                </div>
              </div>
              <Skeleton width={64} height={32} borderRadius={8} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ManageTabLoadingSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Exams</CardTitle>
        <CardDescription>Monitor and manage assigned exams</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {[...Array(4)].map((_, idx) => (
          <div key={idx} className="border rounded-lg p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="space-y-2 w-full">
                <Skeleton width={200} height={20} />
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <Skeleton width={120} height={14} />
                  <Skeleton width={140} height={14} />
                  <Skeleton width={120} height={14} />
                  <Skeleton width={140} height={14} />
                  <Skeleton width={200} height={14} />
                </div>
              </div>
              <div className="ml-4">
                <Skeleton width={36} height={36} borderRadius={8} />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}