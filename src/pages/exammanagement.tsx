"use client";

import { useState, useEffect } from 'react';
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
  const [activeExamSubTab, setActiveExamSubTab] = useState<'create' | 'manage' | 'submissions' | 'grading'>('create');
  const [loading, setLoading] = useState(false);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const tabs: Tab[] = [
    { id: 'create', label: 'Create Exam', icon: Plus },
    { id: 'manage', label: 'Manage Exams', icon: FileText },
    { id: 'submissions', label: 'Submissions', icon: Users },
    { id: 'grading', label: 'Grading', icon: CheckCircle }
  ];

  useEffect(() => {
    if (user) {
      handleFetchClasses();
      if (activeExamSubTab === 'manage') {
        handleFetchExams();
      }
    }
  }, [user, activeExamSubTab]);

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
  if (
    !examForm.title ||
    !examForm.duration ||
    !examForm.date ||
    !examForm.passingMarks ||
    !examForm.assignTo.length ||
    !examForm.questions.length
  ) {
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

  const payload = {
    title: examForm.title,
    duration: parseInt(examForm.duration),
    date: new Date(examForm.date).toISOString(),
    passing_marks: parseInt(examForm.passingMarks),
    assign_to: examForm.assignTo,
    questions: examForm.questions.map((q) => ({
      id: q.id,
      question: q.question,
      type: q.type,
      marks: parseInt(q.marks),
      answer_format: q.answerFormat.toLowerCase()
    }))
  };

  console.log("Payload being sent:", payload);

  try {
    const response = await fetch(`${api}/exams/`, {
      method: 'POST',
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("FastAPI validation error:", errorData);

      if (errorData?.detail) {
        toast.error(`Error: ${errorData.detail}`);
      } else if (Array.isArray(errorData)) {
        toast.error(`Validation Error: ${errorData[0].msg}`);
      } else {
        toast.error('Failed to create exam');
      }
      return;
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
    console.error('Error creating exam (network or JSON):', error);
    toast.error('Unexpected error creating exam');
  } finally {
    setLoading(false);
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
                          <span>Assigned Classes: {exam.assign_to.length}</span>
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
            <div className="space-y-4">
              <p className="text-gray-600">No submissions available.</p>
            </div>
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
    </div>
  );
}