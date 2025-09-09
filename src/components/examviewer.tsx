"use client"

import { useState, useEffect, useRef } from "react"
import { useLMS } from "@/app/context/lmscontext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { toast } from "react-hot-toast"
import { Clock, BookOpen, ArrowLeft } from "lucide-react"
import { useExamSecurity } from "@/hooks/use-exam-security"
import Loading from "./pages/loadingcomponents"
import { useAuth } from "@/app/context/auth"

interface User {
  role: string;
}

interface Question {
  id: string
  question: string
  type: string
  answer_format: string
  marks: number
}

interface Answer {
  question_id: string
  answer_text: string
}

export function ExamViewer() {
  useExamSecurity()

  const { currentExam, setCurrentExam, submissions, markExamSubmitted } = useLMS()
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Answer[]>([])
  const [loading, setLoading] = useState(false)
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const isSubmittingRef = useRef(false)
  const { user } = useAuth()
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

  useEffect(() => {
    if (currentExam && !hasSubmitted) {
      const examStartKey = `exam_start_${currentExam.id}`
      const storedStartTime = localStorage.getItem(examStartKey)
      const durationSeconds = currentExam.duration * 60

      const storedAnswers = localStorage.getItem(`exam_answers_${currentExam.id}`)
      if (storedAnswers) {
        try {
          const parsedAnswers: Answer[] = JSON.parse(storedAnswers)
          setAnswers(parsedAnswers)
        } catch (error) {
          console.warn("Failed to parse stored answers:", error)
          setAnswers([])
        }
      }

      if (storedStartTime) {
        const startTime = new Date(storedStartTime).getTime()
        const now = new Date().getTime()
        const elapsedSeconds = Math.floor((now - startTime) / 1000)
        const remainingSeconds = durationSeconds - elapsedSeconds

        if (remainingSeconds <= 0) {
          handleSubmit()
          setTimeLeft(0)
        } else {
          setTimeLeft(remainingSeconds)
        }
      } else {
        const startTime = new Date().toISOString()
        localStorage.setItem(examStartKey, startTime)
        setTimeLeft(durationSeconds)
      }
    }
  }, [currentExam, hasSubmitted])

  useEffect(() => {
    if (currentExam) {
      const fetchQuestions = async () => {
        try {
          setLoading(true)
          const token = localStorage.getItem("access_token")
          const response = await fetch(`${api}/exams/${currentExam.id}/questions`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (!response.ok) throw new Error("Failed to fetch questions")
          const data = await response.json()
          setQuestions(data)

          const storedAnswers = localStorage.getItem(`exam_answers_${currentExam.id}`)
          if (storedAnswers) {
            try {
              const parsedAnswers: Answer[] = JSON.parse(storedAnswers)
              setAnswers(
                data.map((q: Question) => ({
                  question_id: q.id,
                  answer_text:
                    parsedAnswers.find((a) => a.question_id === q.id)?.answer_text || "",
                }))
              )
            } catch (error) {
              console.warn("Failed to parse stored answers:", error)
              setAnswers(data.map((q: Question) => ({ question_id: q.id, answer_text: "" })))
            }
          } else {
            setAnswers(data.map((q: Question) => ({ question_id: q.id, answer_text: "" })))
          }
        } catch (error) {
          console.error("Error fetching questions:", error)
          toast.error("Failed to load exam questions")
        } finally {
          setLoading(false)
        }
      }
      fetchQuestions()
    }
  }, [currentExam])

  // Save answers to localStorage every 3 seconds
  useEffect(() => {
    if (!currentExam || answers.length === 0 || hasSubmitted) return

    const saveInterval = setInterval(() => {
      try {
        localStorage.setItem(`exam_answers_${currentExam.id}`, JSON.stringify(answers))
        // console.log(`Answers saved to localStorage for exam ${currentExam.id}`)
      } catch (error) {
        console.warn("Failed to save answers to localStorage:", error)
      }
    }, 3000)

    return () => clearInterval(saveInterval)
  }, [answers, currentExam, hasSubmitted])

  // Timer countdown and auto-submit
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || !currentExam || hasSubmitted) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null
        if (prev <= 1) {
          handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, currentExam, hasSubmitted])

  const formatTime = (seconds: number | null) => {
    if (seconds === null || seconds <= 0) return "00:00"
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers((prev) =>
      prev.map((ans) => (ans.question_id === questionId ? { ...ans, answer_text: answer } : ans))
    )
  }

  const handleSubmit = async () => {
    if (!currentExam || hasSubmitted || isSubmittingRef.current) return

    isSubmittingRef.current = true
    setHasSubmitted(true)

    try {
      setLoading(true)
      const token = localStorage.getItem("access_token")
      const response = await fetch(`${api}/submissions/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          exam_id: currentExam.id,
          submitted_at: new Date().toISOString(),
          answers,
        }),
      })

      if (response.ok) {
        const submission = await response.json()
        markExamSubmitted(currentExam.id, {
          id: submission.id,
          exam_id: submission.exam_id,
          trainee_id: submission.trainee_id,
          submitted_at: submission.submitted_at,
          score: submission.score,
          graded: submission.graded,
          trainee_name: submission.trainee_name,
          exam_title: submission.exam_title,
          answers: submission.answers.map((a: any) => ({
            question_id: a.question_id,
            answer_text: a.answer_text,
            question: a.question,
            type: a.type,
            answer_format: a.answer_format,
            marks: a.marks,
            awarded_marks: a.awarded_marks,
          })),
        })

        localStorage.removeItem(`exam_answers_${currentExam.id}`)
        localStorage.removeItem(`exam_start_${currentExam.id}`)
        toast.success("Exam submitted successfully!")
        setCurrentExam(null)
      } else {
        throw new Error("Submission failed")
      }
    } catch (error) {
      console.error("Error submitting exam:", error)
      toast.error("Failed to submit exam")
      setHasSubmitted(false)
      isSubmittingRef.current = false
    } finally {
      setLoading(false)
    }
  }

  if (!currentExam || timeLeft === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-8">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
            {timeLeft === 0 ? "Exam Time Expired" : "No Exam Selected"}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {timeLeft === 0
              ? "The exam has been submitted automatically."
              : "Select an exam from the sidebar to start."}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 bg-white dark:bg-gray-900 select-none">
      <div className="w-full lg:pl-4">
        <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 sticky top-0 z-10">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>Time Left: {formatTime(timeLeft)}</span>
                </div>
              </div>
              {user && user.role !== "new_trainee" && (
                <Button onClick={() => setCurrentExam(null)} variant="outline" size="sm" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4"/>
                Back
              </Button>
              )}
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {currentExam.title}
            </h1>
          </div>
        </div>

        <div className="px-6 py-8">
          {loading ? (
            <div className="min-h-screen flex items-center justify-center bg-white">
              <Loading />
            </div>
          ) : questions.length === 0 ? (
            <p className="text-gray-600">No questions available for this exam.</p>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Questions</CardTitle>
              </CardHeader>
              <CardContent>
                {questions.map((question, index) => {
                  const answer = answers.find((ans) => ans.question_id === question.id)

                  return (
                    <div key={question.id} className="mb-6">
                      <p className="font-semibold text-lg">
                        {index + 1}. {question.question}
                      </p>
                      <p className="text-sm text-gray-500 mb-2">-- {question.marks} marks</p>

                      {question.answer_format === "point" ? (
                        <div className="space-y-2">
                          {Array.from({ length: question.marks }).map((_, i) => (
                            <input
                              key={i}
                              type="text"
                              className="w-full p-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 dark:text-white"
                              placeholder={`Point ${i + 1}`}
                              value={answer?.answer_text.split("\n")[i] || ""}
                              onChange={(e) => {
                                const updatedPoints = [...(answer?.answer_text.split("\n") || [])]
                                updatedPoints[i] = e.target.value
                                handleAnswerChange(question.id, updatedPoints.join("\n"))
                              }}
                            />
                          ))}
                        </div>
                      ) : (
                        <textarea
                          className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring focus:ring-blue-300 dark:bg-gray-800 dark:text-white"
                          rows={4}
                          placeholder="Type your answer here..."
                          value={answer?.answer_text || ""}
                          onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        />
                      )}
                    </div>
                  )
                })}

                <Button onClick={handleSubmit} disabled={loading || hasSubmitted}>
                  {loading ? "Submitting..." : "Submit Exam"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
