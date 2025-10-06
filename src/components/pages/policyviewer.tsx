"use client";

import { useState, useEffect } from 'react';
import { useLMS } from '@/app/context/lmscontext';
import { useAuth } from '@/app/context/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import MarkdownRenderer from './markdownrenderer';
import { FileText, ChevronRight, ChevronLeft, Building2 } from 'lucide-react';
import { Tooltip } from 'react-tooltip'
import SenseiBot from '../senseibot';

interface Policy {
  id: string;
  title: string;
  department: string; // 'all' for company-wide policies, specific department name otherwise
  content: string;
  created_at: string;
  updated_at: string;
  order: number;
}

const capitalize = (str: string) => {
  if (!str) return 'Unknown';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export default function PolicyViewer() {
  const { user } = useAuth();
  const { policies, currentPolicy, setCurrentPolicy } = useLMS();
  
  const [filteredPolicies, setFilteredPolicies] = useState<Policy[]>([]);
  const [currentDepartment, setCurrentDepartment] = useState<string>('all');

  useEffect(() => {
    if (!user || !policies) return;
    
    // Filter policies based on user's department
    let userDepartment = user.traineeType || 'all';
    if (!userDepartment) userDepartment = 'all';
    
    const userPolicies = policies.filter(policy => 
      policy.department === 'all' || policy.department === userDepartment
    ).sort((a, b) => a.order - b.order);
    
    setFilteredPolicies(userPolicies);
  }, [policies, user]);

  const getNavigationButtons = () => {
    if (!currentPolicy || !filteredPolicies.length) return { prev: null, next: null };

    const currentIndex = filteredPolicies.findIndex(policy => policy.id === currentPolicy.id);
    
    return {
      prev: currentIndex > 0 ? filteredPolicies[currentIndex - 1] : null,
      next: currentIndex < filteredPolicies.length - 1 ? filteredPolicies[currentIndex + 1] : null
    };
  };

  const { prev, next } = getNavigationButtons();

  if (!currentPolicy) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center max-w-md mx-auto p-8">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
            Department Policies
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Select a policy from the sidebar to review department-specific or company-wide policies.
          </p>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm text-blue-600 dark:text-blue-400">
              📋 <strong>Tip:</strong> Review all applicable policies to stay compliant with company standards.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-white dark:bg-gray-900">
      <div className="w-full lg:pl-4">
        <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 sticky top-0 z-10">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Badge variant="outline" className="text-xs">
                  {currentPolicy.department === 'all' ? 'Company Wide' : capitalize(currentPolicy.department)}
                </Badge>
                <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                  <Building2 className="w-4 h-4" />
                  <span>Policy</span>
                </div>
              </div>
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {currentPolicy.title}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Last updated: {new Date(currentPolicy.updated_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="px-6 py-8">
          <MarkdownRenderer content={currentPolicy.content} />
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            {prev ? (
              <Button
                variant="outline"
                onClick={() => setCurrentPolicy(prev)}
                className="flex items-center space-x-2"
              >
                <div className="text-left flex">
                  <ChevronLeft className="w-4 h-4" />
                  <div 
                    className="text-xs text-gray-500"
                    data-tooltip-id="previous-policy-btn"
                  >
                    Previous
                    <Tooltip id='previous-policy-btn' content={prev.title} place='right' clickable/>
                  </div>
                </div>
              </Button>
            ) : (
              <div />
            )}

            {next ? (
              <Button
                onClick={() => setCurrentPolicy(next)}
                className="flex items-center space-x-2"
              >
                <div className="text-right flex">
                  <div 
                    className="text-xs opacity-80"
                    data-tooltip-id="next-policy-btn"
                  >
                    Next
                    <Tooltip id='next-policy-btn' content={next.title} place='left' clickable/>
                  </div>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </Button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
      <div className='fixed bottom-24 right-4 z-50'>
        <SenseiBot />
      </div>
    </div>
  );
}