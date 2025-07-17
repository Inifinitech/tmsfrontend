"use client"

import { useEffect, useState } from 'react';
import { useAuth } from '@/app/context/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { Users, UserX, Trash2, UserCheck, RefreshCcw } from 'lucide-react';
// import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  traineeType?: string;
  enrolledAt?: string;
  status: 'active' | 'disabled';
  role: string;
  is_admin: boolean;
}

export function UserManagement() {
  const { user, users, updateUserStatus, deleteUser, refreshUserPage, loading } = useAuth();
  const [classes, setClasses] = useState<{id: string; class_id: string}[]> ([])
  const [loadingId, setLoadingId] = useState<string | null>(null);
  // const router = useRouter();
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

  // if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
  //   router.push('/');
  //   return null;
  // }

  const trainees = users.filter(user => user.role === 'trainee');

  const handleRefresh = async () => {
    refreshUserPage()
  }

  const handleStatusChange = async (userId: string, newStatus: 'active' | 'disabled') => {
    setLoadingId(userId);
    try {
      const success = await updateUserStatus(userId, newStatus);
      if (success) {
        toast.success(`User ${newStatus === 'active' ? 'enabled' : 'disabled'} successfully.`);
      } else {
        throw new Error("Failed to update user status.");
      }
    } catch (error: any) {
      console.error('Status change error:', error.message, error.stack);
      toast.error(error.message || "Failed to update user status.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setLoadingId(userId);
    try {
      const success = await deleteUser(userId);
      if (success) {
        toast.success("User deleted successfully.");
      } else {
        throw new Error("Failed to delete user.");
      }
    } catch (error: any) {
      console.error('Delete user error:', error.message, error.stack);
      toast.error(error.message || "Failed to delete user.");
    } finally {
      setLoadingId(null);
    }
  };

  // const getProgressPercentage = (userId: string) => {
  //   const mockProgress = Math.floor(Math.random() * 100);
  //   return mockProgress;
  // };

  const formatTraineeType = (type?: string) => {
    if (!type) return 'Not specified';
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // useEffect(() => {
  //   if (user) {}
  //   handleFetchClasses()
  // }, [user])

  // const handleFetchClasses = async () => {
  //   const token = localStorage.getItem('access_token');
  //   if (!token) return;

  //   try {
  //     const response = await fetch(`${api}classes/`, {
  //       headers: {
  //         "Content-Type": "application/json",
  //         "Authorization": `Bearer ${token}`
  //       }
  //     })

  //     if (!response.ok) {
  //       const errorData = await response.json();
  //       throw new Error(errorData.detail || 'Failed to fetch classes')
  //     }

  //     const data = await response.json()
  //     setClasses(data)
  //   } catch (error) {
  //     console.error('Error', error)
  //   }
  // }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Users className="w-6 h-6 text-blue-600" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">User Management</h2>
          <p className="text-gray-600 dark:text-gray-400">Manage trainee accounts and monitor progress</p>
        </div>
      </div>

      <Card className='bg-blue-100'>
        <CardHeader>
          <div className='flex items-center gap-2'>
          <CardTitle>Registered Trainees ({trainees.length})</CardTitle>
            <button
              onClick={handleRefresh}
              className='flex items-center gap-2 text-sm bg-black/80 text-gray-100 px-2 py-1 rounded-lg cursor-pointer'
            >
              <RefreshCcw size={12}/>
              Refresh List
            </button>
          </div>
          {/* <CardDescription>
            View and manage all registered trainee accounts
          </CardDescription> */}
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Enrolled</TableHead>
                  {/* <TableHead>Progress</TableHead> */}
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              {(loading ? (
                <TraineeTableSkeleton />
              ) : (
                <TableBody>
                {trainees.map((trainee) => (
                  <TableRow key={trainee.id}>
                    <TableCell className="font-medium">{trainee.full_name}</TableCell>
                    <TableCell>{trainee.email}</TableCell>
                    <TableCell>{trainee.phone || 'Not provided'}</TableCell>
                    <TableCell>{formatTraineeType(trainee.traineeType)}</TableCell>
                    <TableCell>
                      {trainee.class_name ? trainee.class_name : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={trainee.role === 'trainee' ? 'secondary' : 'default'}>
                        {trainee.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {trainee.enrolledAt ? new Date(trainee.enrolledAt).toLocaleDateString() : 'N/A'}
                    </TableCell>
                    {/* <TableCell>
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${getProgressPercentage(trainee.id)}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-600">{getProgressPercentage(trainee.id)}%</span>
                      </div>
                    </TableCell> */}
                    <TableCell>
                      <Badge variant={trainee.status === 'disabled' ? 'destructive' : 'default'}>
                        {trainee.status === 'disabled' ? 'Disabled' : 'Active'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-1">
                        {trainee.status !== 'disabled' ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={trainee.id === user.id || loadingId === trainee.id}
                                // onClick={() => console.log('Disable clicked for', trainee.id)}
                              >
                                <UserX className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Disable User</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to disable {trainee.full_name}? They will not be able to log in until re-enabled.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleStatusChange(trainee.id, 'disabled')}
                                  className="bg-orange-600 hover:bg-orange-700"
                                  disabled={loadingId === trainee.id}
                                >
                                  Disable User
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={trainee.id === user.id || loadingId === trainee.id}
                                // onClick={() => console.log('Enable clicked for', trainee.id)}
                              >
                                <UserCheck className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Enable User</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to enable {trainee.full_name}? They will be able to log in again.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleStatusChange(trainee.id, 'active')}
                                  className="bg-green-600 hover:bg-green-700"
                                  disabled={loadingId === trainee.id}
                                >
                                  Enable User
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={trainee.id === user.id || loadingId === trainee.id}
                              // onClick={() => console.log('Delete clicked for', trainee.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to permanently delete {trainee.full_name}? This action cannot be undone and they will lose all progress data.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteUser(trainee.id)}
                                className="bg-red-600 hover:bg-red-700"
                                disabled={loadingId === trainee.id}
                              >
                                Delete User
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              ))}
            </Table>
          </div>

          {!loading && trainees.length === 0 && (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No trainees registered</h3>
              <p className="text-gray-600 dark:text-gray-400">Start by creating trainee accounts in the enrollment section.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TraineeTableSkeleton() {
  return (
    <>
      {[...Array(12)].map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton width={100} height={14} /></TableCell> {/* Name */}
          <TableCell><Skeleton width={140} height={14} /></TableCell> {/* Email */}
          <TableCell><Skeleton width={90} height={14} /></TableCell> {/* Phone */}
          <TableCell><Skeleton width={100} height={14} /></TableCell> {/* Department */}
          <TableCell><Skeleton width={100} height={14} /></TableCell> {/* Class */}
          <TableCell><Skeleton width={80} height={24} borderRadius={6} /></TableCell> {/* Role Badge */}
          <TableCell><Skeleton width={80} height={14} /></TableCell> {/* Enrolled */}
          {/* <TableCell>
            <div className="flex items-center space-x-2">
              <Skeleton width={64} height={8} />
              <Skeleton width={30} height={12} />
            </div>
          </TableCell> Progress */}
          <TableCell><Skeleton width={70} height={24} borderRadius={6} /></TableCell> {/* Status */}
          <TableCell>
            <div className="flex space-x-1">
              {[...Array(3)].map((_, j) => (
                <Skeleton key={j} width={28} height={28} borderRadius={6} />
              ))}
            </div>
          </TableCell> {/* Actions */}
        </TableRow>
      ))}
    </>
  );
}