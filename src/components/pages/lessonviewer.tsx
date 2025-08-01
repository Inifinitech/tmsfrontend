import { useState, useEffect } from 'react';
import { useLMS } from '@/app/context/lmscontext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
// import { Progress } from '@/components/ui/progress';
import MarkdownRenderer from './markdownrenderer';
import { Clock, BookOpen, ChevronRight, ChevronLeft } from 'lucide-react';
// import { toast } from 'react-hot-toast'
import { Tooltip } from 'react-tooltip'
import SenseiBot from '../senseibot';

// export function LessonViewer() {
//   const { 
//     currentLesson, 
//     modules, 
//     markLessonComplete, 
//     isLessonCompleted, 
//     setCurrentLesson 
//   } = useLMS();

const capitalize = (str:string) => {
  if (!str) return 'Unknown';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

  export default function LessonViewer() {
  const { 
    currentLesson, 
    modules, 
    setCurrentLesson 
  } = useLMS();
  
  const [readingTime, setReadingTime] = useState(0);

  useEffect(() => {
    if (currentLesson) {
      setReadingTime(0);
      const timer = setInterval(() => {
        setReadingTime(prev => prev + 1);
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentLesson]);

  // const handleMarkComplete = () => {
  //   if (currentLesson && !isLessonCompleted(currentLesson.id)) {
  //     markLessonComplete(currentLesson.id);
  //     toast.success("Great job! You've successfully completed this lesson🎉.")
  //   }
  // };

  const getNavigationButtons = () => {
    if (!currentLesson) return { prev: null, next: null };

  const allLessons = modules
    .flatMap(module =>
      module.lessons.map(lesson => ({
        ...lesson,
        module: module.slug, // or module.id if you sort by ID
        moduleOrder: module.order
      }))
    )
    .sort((a, b) => {
      if (a.module !== b.module) {
        return (a.moduleOrder || 0) - (b.moduleOrder || 0);
      }
      return a.order - b.order;
    });

    const currentIndex = allLessons.findIndex(lesson => lesson.id === currentLesson.id);
    
    return {
      prev: currentIndex > 0 ? allLessons[currentIndex - 1] : null,
      next: currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null
    };
  };

  const { prev, next } = getNavigationButtons();

  if (!currentLesson) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-8">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
            Welcome to Your Training Journey
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Select a lesson from the sidebar to begin your onboarding training.
          </p>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm text-blue-600 dark:text-blue-400">
              💡 <strong>Pro tip:</strong> Start with the &quot;Getting Started&quot; module to get familiar with our company culture and values.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // const isCompleted = isLessonCompleted(currentLesson.id);
  const currentModule = modules.find(m => m.id === currentLesson.module_id);

  return (
    <div className="flex-1 bg-white dark:bg-gray-900">
      <div className="w-full lg:pl-4">
        <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 sticky top-0 z-10">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Badge variant="outline" className="text-xs">
                  {capitalize(currentModule?.type ?? "")}
                </Badge>
                <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  <span>{currentLesson.estimated_time} min read</span>
                </div>
              </div>
              {/* <div className="flex items-center space-x-2">
                {isCompleted ? (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Completed
                  </Badge>
                ) : (
                  <Button onClick={handleMarkComplete} size="sm">
                    Mark Complete
                  </Button>
                )}
              </div> */}
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {currentLesson.title}
            </h1>

          {/*             
            <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
              <span>Reading time: {Math.floor(readingTime / 60)}:{(readingTime % 60).toString().padStart(2, '0')}</span>
            </div> */}
          </div>
        </div>

        <div className="px-6 py-8">
          <MarkdownRenderer content={currentLesson.content} />
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            {prev ? (
              <Button
                variant="outline"
                onClick={() => setCurrentLesson(prev)}
                className="flex items-center space-x-2"
              >
                <div className="text-left flex">
                  <ChevronLeft className="w-4 h-4" />
                  <div 
                    className="text-xs text-gray-500"
                    data-tooltip-id="previous-btn"
                    >
                      Previous
                      <Tooltip id='previous-btn' content={prev.title} place='right' clickable/>
                      </div>
                  {/* <div className="font-medium">{prev.title}</div> */}
                </div>
              </Button>
            ) : (
              <div />
            )}

            {next ? (
              <Button
                onClick={() => setCurrentLesson(next)}
                className="flex items-center space-x-2"
              >
                <div className="text-right flex">
                  <div 
                    className="text-xs opacity-80"
                    data-tooltip-id="next-btn"
                    >
                      Next
                      <Tooltip id='next-btn' content={next.title} place='left' clickable/>
                      </div>
                  <ChevronRight className="w-4 h-4" />
                  {/* <div className="font-medium">{next.title}</div> */}
                </div>
                
              </Button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
      <div className='fixed bottom-4 right-4 z-50'>
        <SenseiBot />
      </div>
    </div>
  );
}
