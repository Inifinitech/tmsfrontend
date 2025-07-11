"use client";

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/app/context/auth';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, FileText, Users, CheckCircle, GraduationCap, Edit } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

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
  score: number | null;
  graded: boolean;
  answers: SubmissionAnswer[];
  student_name: string;
  exam_title: string;
}

interface Tab {
  id: 'create' | 'manage' | 'submissions' | 'grading';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function ExamManagement() {
  const { user } = useAuth();
  const [examForm, setExamForm] = useState<ExamForm>({
    title: '',
    duration: '',
    date: '',
    passingMarks: '',
    assignTo: [],
    questions: []
  });
  const [currentQuestion, setCurrentQuestion] = useState<Question>({
    id: '',
    question: '',
    type: 'essay',
    marks: '',
    answerFormat: 'sentence'
  });
  const [classes, setClasses] = useState<Class[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionForm, setSubmissionForm] = useState<{ exam_id: string; answers: SubmissionAnswer[] }>({
    exam_id: '',
    answers: []
  });
  const [activeExamSubTab, setActiveExamSubTab] = useState<'create' | 'manage' | 'submissions' | 'grading'>('create');
  const [loading, setLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
  const isClassesFetched = useRef(false);
  const wsRetryCount = useRef(0);
  const maxRetries = 3;

  const tabs: Tab[] = [
    { id: 'create', label: 'Create Exam', icon: Plus },
    { id: 'manage', label: 'Manage Exams', icon: FileText },
    { id: 'submissions', label: 'Submissions', icon: Users },
    { id: 'grading', label: 'Grading', icon: CheckCircle }
  ];

  useEffect(() => {
    if (user && !isClassesFetched.current) {
      isClassesFetched.current = true;
      handleFetchClasses();
    }
  }, [user]);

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
  }, [user, classes]); // removed selectedClass dependency

  const setupWebSocket = async () => {
    if (!user || !classes.length) return;

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    const wsUrl = user.is_admin
      ? `${api.replace('http', 'ws')}/ws/admin?token=${token}`
      : `${api.replace('http', 'ws')}/ws/class/${selectedClass || classes[0].id}?token=${token}`;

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
          return [...prev, data.exam];
        });
      } else if (data.event === 'submission_created') {
        toast.success(`New submission for exam: ${data.submission.exam_title}`);
        setSubmissions((prev) => {
          if (prev.some((s) => s.id === data.submission.id)) return prev;
          return [...prev, data.submission];
        });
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
  

  const handleFetchClasses = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    try {
      const response = await fetch(`${api}/classes/`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch classes');
      }

      const data = await response.json();
      console.log('Fetched classes (raw):', data);
      const validClasses = data
        .map((cls: Class) => ({
          ...cls,
          class_id: cls.class_id && typeof cls.class_id === 'string' ? cls.class_id : `Unnamed_${cls.id || 'unknown'}`,
          status: cls.status || 'unknown',
          created_at: cls.created_at || ''
        }))
        .filter((cls: Class) => cls.id && cls.status === 'active');
      console.log('Filtered classes:', validClasses);
      setClasses(validClasses);
      if (validClasses.length > 0 && !selectedClass) {
        const classWithExam = validClasses.find((cls: Class) => cls.id === '782cb23a-268a-4e51-864c-fc9143e986ce') || validClasses[0];
        setSelectedClass(classWithExam.id);
      }
      if (validClasses.length === 0) {
        toast.warn('No valid classes found after filtering');
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to fetch classes');
    }
  };

  const handleFetchExams = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${api}/exams/`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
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
    }
  };

  const handleFetchSubmissions = async (classId: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${api}/submissions/?class_id=${classId}`, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch submissions');
      }

      const data = await response.json();
      setSubmissions(data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      toast.error('Failed to fetch submissions');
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
      questions: [...examForm.questions, { ...currentQuestion, id: uuidv4() }]
    });
    setCurrentQuestion({
      id: '',
      question: '',
      type: 'essay',
      marks: '',
      answerFormat: 'sentence'
    });
    toast.success('Question added to exam');
  };

  const handleCreateExam = async () => {
    if (!examForm.title || !examForm.duration || !examForm.date || !examForm.passingMarks || !examForm.assignTo.length || !examForm.questions.length) {
      toast.error('Please fill in all required fields and add at least one question');
      return;
    }

    setLoading(true);
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${api}/exams/`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          title: examForm.title,
          duration: parseInt(examForm.duration),
          date: examForm.date,
          passing_marks: parseInt(examForm.passingMarks),
          assign_to: examForm.assignTo,
          questions: examForm.questions.map(q => ({
            id: q.id,
            question: q.question,
            type: q.type,
            marks: parseInt(q.marks),
            answer_format: q.answerFormat
          }))
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create exam');
      }

      toast.success('Exam created and assigned to selected classes');
      setExamForm({
        title: '',
        duration: '',
        date: '',
        passingMarks: '',
        assignTo: [],
        questions: []
      });
      if (activeExamSubTab === 'manage') {
        handleFetchExams();
      }
    } catch (error) {
      console.error('Error creating exam:', error);
      toast.error('Failed to create exam');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!submissionForm.exam_id || !submissionForm.answers.length) {
      toast.error('Please select an exam and provide answers');
      return;
    }

    setLoading(true);
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${api}/submissions/`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          exam_id: submissionForm.exam_id,
          submitted_at: new Date().toISOString(),
          answers: submissionForm.answers
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit exam');
      }

      toast.success('Exam submitted successfully');
      setSubmissionForm({ exam_id: '', answers: [] });
      if (activeExamSubTab === 'submissions' && selectedClass) {
        handleFetchSubmissions(selectedClass);
      }
    } catch (error) {
      console.error('Error submitting exam:', error);
      toast.error('Failed to submit exam');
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
      awarded_marks: answer.awarded_marks || 0
    }));

    try {
      const response = await fetch(`${api}/submissions/${submission.id}/grade`, {
        method: 'PUT',
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          score: updatedAnswers.reduce((sum, a) => sum + (a.awarded_marks || 0), 0),
          graded: true,
          answers: updatedAnswers
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to grade submission');
      }

      toast.success('Submission graded successfully');
      setGradingSubmission(null);
      if (activeExamSubTab === 'submissions' && selectedClass) {
        handleFetchSubmissions(selectedClass);
      }
    } catch (error) {
      console.error('Error grading submission:', error);
      toast.error('Failed to grade submission');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 dark:border-gray-700">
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <GraduationCap className="w-5 h-5" />
              <span>Create New Exam</span>
            </CardTitle>
            <CardDescription>Design and configure exam parameters</CardDescription>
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
                    variant={examForm.assignTo.includes(classItem.id) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      if (loading) return;
                      const updated = examForm.assignTo.includes(classItem.id)
                        ? examForm.assignTo.filter(c => c !== classItem.id)
                        : [...examForm.assignTo, classItem.id];
                      setExamForm({ ...examForm, assignTo: updated });
                    }}
                  >
                    {classItem.class_id.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Add Question</h4>
              <div className="space-y-2">
                <Label htmlFor="questionText">Question Text *</Label>
                <Textarea
                  id="questionText"
                  value={currentQuestion.question}
                  onChange={(e) => setCurrentQuestion({ ...currentQuestion, question: e.target.value })}
                  placeholder="Enter question..."
                  rows={2}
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
                {loading ? 'Creating...' : 'Create & Assign Exam'}
              </Button>
              <Button variant="outline" disabled={loading}>Save as Draft</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeExamSubTab === 'manage' && (
      <Card>
        <CardHeader>
          <CardTitle>Active Exams</CardTitle>
          <CardDescription>Monitor and manage assigned exams</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {exams.length === 0 ? (
              <p className="text-gray-600">No exams available. Create an exam to see it here.</p>
            ) : (
              exams.map((exam) => (
                <div key={exam.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold">{exam.title}</h4>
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
                                  return classData ? classData.class_id || classId : classId;
                                })
                                .join(', ')
                            : 'None'}
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2 ml-4">
                      <Button size="sm" variant="outline">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    )}

      {activeExamSubTab === 'submissions' && (
        <Card>
          <CardHeader>
            <CardTitle>Exam Submissions</CardTitle>
            <CardDescription>Review and manage trainee submissions</CardDescription>
          </CardHeader>
          <CardContent>
            {user?.is_admin ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="classSelect">Filter by Class</Label>
                  <Select
                    value={selectedClass || ''}
                    onValueChange={(value) => setSelectedClass(value)}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((classItem) => (
                        <SelectItem key={classItem.id} value={classItem.id}>
                          {classItem.class_id.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {submissions.length === 0 ? (
                  <p className="text-gray-600">No submissions available for this class.</p>
                ) : (
                  submissions.map((submission) => (
                    <div key={submission.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="font-medium">{submission.student_name}</h4>
                            <Badge
                              variant={
                                submission.graded ? 'default' :
                                submission.score === null ? 'destructive' : 'secondary'
                              }
                            >
                              {submission.graded ? 'Graded' : 'Needs Review'}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">{submission.exam_title}</p>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>Submitted: {new Date(submission.submitted_at).toLocaleString()}</span>
                            <span>Score: {submission.score ?? 'Pending'}/100</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setGradingSubmission(submission)}
                          disabled={loading}
                        >
                          Mark
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="examSelect">Select Exam *</Label>
                  <Select
                    value={submissionForm.exam_id}
                    onValueChange={(value) => setSubmissionForm({ ...submissionForm, exam_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Answers *</Label>
                  {submissionForm.answers.map((answer, index) => (
                    <div key={index} className="space-y-2">
                      <Label htmlFor={`answer-${index}`}>Answer {index + 1}</Label>
                      <Input
                        id={`answer-${index}`}
                        placeholder="Question ID"
                        value={answer.question_id}
                        onChange={(e) => {
                          const newAnswers = [...submissionForm.answers];
                          newAnswers[index].question_id = e.target.value;
                          setSubmissionForm({ ...submissionForm, answers: newAnswers });
                        }}
                      />
                      <Textarea
                        placeholder="Answer text"
                        value={answer.answer_text}
                        onChange={(e) => {
                          const newAnswers = [...submissionForm.answers];
                          newAnswers[index].answer_text = e.target.value;
                          setSubmissionForm({ ...submissionForm, answers: newAnswers });
                        }}
                      />
                    </div>
                  ))}
                  <Button
                    onClick={() =>
                      setSubmissionForm({
                        ...submissionForm,
                        answers: [...submissionForm.answers, { question_id: '', answer_text: '' }]
                      })
                    }
                  >
                    Add Answer
                  </Button>
                </div>
                <Button onClick={handleSubmitExam} disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Exam'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeExamSubTab === 'grading' && (
        <Card>
          <CardHeader>
            <CardTitle>Grading Center</CardTitle>
            <CardDescription>Review and finalize exam grades</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-gray-600">No grades available.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {gradingSubmission && (
        <Dialog open={!!gradingSubmission} onOpenChange={() => setGradingSubmission(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Grade Submission: {gradingSubmission.student_name}</DialogTitle>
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
    </div>
  );
}