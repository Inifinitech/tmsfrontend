"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "./ui/button";
import { toast } from "react-hot-toast";
import Loading from "./pages/loadingcomponents";
import { useAuth } from "@/app/context/auth";
import { ArrowLeft, Book } from "lucide-react";

interface ReleasedResult {
  exam_title: string;
  total_percentage: number;
  answers: {
    question: string;
    trainee_answer: string;
    expected_answer: string | null;
    marks: number;
    awarded_marks: number;
  }[];
}

export function ResultsViewer() {
  const { user } = useAuth();
  const [results, setResults] = useState<ReleasedResult[]>([]);
  const [selectedExam, setSelectedExam] = useState<ReleasedResult | null>(null);
  const [loading, setLoading] = useState(true);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  useEffect(() => {
    const fetchResults = async () => {
      if (!user) return;

      try {
        setLoading(true);
        const token = localStorage.getItem("access_token");
        const response = await fetch(`${api}/submissions/released-results/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("Failed to fetch results");
        const data = await response.json();
        setResults(data);
      } catch (error) {
        console.error("Error fetching results:", error);
        toast.error("Failed to load released results");
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [user]); // Only re-fetch if user changes

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loading />
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-8">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
            No Released Results
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            No exam results have been released yet. Check back later.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-white dark:bg-gray-900 select-none">
      <div className="w-full lg:pl-4">
        <div className="px-6 py-8">
          {!selectedExam ? (
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
                Released Results
              </h2>
              <div className="space-y-4">
                {results.map((result, index) => (
                  <Button
                    key={index}
                    onClick={() => setSelectedExam(result)}
                    className="w-full text-left p-4 mb-2 rounded-lg bg-gradient-to-r from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 dark:from-gray-800 dark:to-gray-700 dark:hover:from-gray-700 dark:hover:to-gray-600 transition-all duration-300 flex items-center justify-between shadow-md"
                  >
                    <div className="flex items-center space-x-3">
                      <Book className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      <span className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                        {result.exam_title}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {result.total_percentage.toFixed(2)}%
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                  {selectedExam.exam_title}
                </h2>
                <Button
                  variant="outline"
                  onClick={() => setSelectedExam(null)}
                  className="text-sm flex items-center"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Results
                </Button>
              </div>
              <Card className="bg-gray-50 dark:bg-gray-800">
                <CardHeader>
                  <CardTitle>{selectedExam.exam_title}</CardTitle>
                  <p className="text-sm text-gray-500">
                    Total Score: {selectedExam.total_percentage.toFixed(2)}%
                  </p>
                </CardHeader>
                <CardContent>
                  {selectedExam.answers.map((answer, ansIndex) => (
                    <div key={ansIndex} className="mb-6">
                      <p className="font-medium text-lg text-gray-900 dark:text-white mb-2">
                        {ansIndex + 1}. {answer.question}
                      </p>
                      <div className="relative mb-4 border border-gray-300 dark:border-gray-600 rounded-lg p-4 bg-white dark:bg-gray-700">
                        <p className="text-gray-800">Your Answer: <span className="text-sky-800">{answer.trainee_answer}</span></p>
                        <div className="absolute inset-0 bg-gray-200 dark:bg-gray-900 opacity-40 flex items-center justify-center pointer-events-none">
                          <span className="text-5xl font-bold text-red-800 dark:text-white">
                            {answer.awarded_marks}
                          </span>
                        </div>
                      </div>
                      {answer.expected_answer && (
                        <div className="mb-4 border border-gray-300 dark:border-gray-600 rounded-lg p-4 bg-white dark:bg-gray-700">
                          <p className="text-gray-800 dark:text-gray-200">Expected Answer: {answer.expected_answer}</p>
                        </div>
                      )}
                      <p className="text-sm text-gray-500">
                        Marks: {answer.marks}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}