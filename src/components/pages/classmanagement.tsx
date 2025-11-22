"use client";

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { School, Edit, Trash, Users, Calendar as CalendarIcon, CheckCircle, XCircle, Phone, Clock, ArrowLeft, RefreshCw, Download, Eye, ChevronDown, Search, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { useAuth } from '@/app/context/auth';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import ClassRatingsModal from '@/components/ui/class-ratings-modal';
import * as XLSX from 'xlsx';

interface Class {
  id: string;
  class_id: string;
  created_at: string;
  status: string;
}

interface Trainee {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  trainee_type: string;
  role: string;
  enrolledAt: string;
  status: string;
}

interface AttendanceRecord {
  trainee: Trainee;
  status: 'present' | 'absent' | 'apologies';
  check_in_time: string | null;
}

interface AttendanceForDate {
  class_data: Class;
  date: string;
  attendance: AttendanceRecord[];
}

export default function ClassManagement() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [memberCounts, setMemberCounts] = useState<{ [key: string]: number }>({});
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [attendanceForDate, setAttendanceForDate] = useState<AttendanceForDate | null>(null);
  const [newClassData, setNewClassData] = useState({ class_id: '' });
  const [editClassData, setEditClassData] = useState({ id: '', class_id: '', status: 'active' as 'active' | 'archived' });
  const [viewAttendanceDate, setViewAttendanceDate] = useState<Date>(new Date());
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isViewingAttendance, setIsViewingAttendance] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingTrainees, setLoadingTrainees] = useState(false);
  const [loadingViewAttendance, setLoadingViewAttendance] = useState(false);
  const [isSilentUpdate, setIsSilentUpdate] = useState(false);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: { edit: boolean; viewTrainees: boolean; viewAttendance: boolean; triggerRating: boolean } }>({});
  const [attendanceLoading, setAttendanceLoading] = useState<{ [traineeId: string]: { present: boolean; absent: boolean; apologies: boolean } }>({});
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState<Class | null>(null);
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showRatingsModal, setShowRatingsModal] = useState(false);
  const [selectedRatingsClass, setSelectedRatingsClass] = useState<Class | null>(null);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  // Function to format date to YYYY-MM-DD in local timezone
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'super_admin')) {
      fetchClasses();
    }
  }, [user, statusFilter]);

  useEffect(() => {
    if (classes.length > 0) {
      fetchMemberCounts();
    }
  }, [classes]);

  useEffect(() => {
    if (selectedClassId) {
      fetchClassData(selectedClassId);
    }
  }, [selectedClassId, viewAttendanceDate]);

  const fetchClasses = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoading(true);
    try {
      const endpoint = statusFilter === 'active' ? `${api}/classes/` : `${api}/classes/all`;
      const response = await fetch(endpoint, {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch classes');
      }
      const data = await response.json();
      setClasses(data);
      // Initialize action loading states for each class
      setActionLoading(
        data.reduce((acc: any, cls: Class) => ({
          ...acc,
          [cls.id]: { edit: false, viewTrainees: false, viewAttendance: false, triggerRating: false },
        }), {})
      );
    } catch (error: any) {
      console.error('Error fetching classes:', error);
      toast.error(error.message || 'Failed to fetch classes');
    } finally {
      setLoading(false);
    }
  };

  const fetchMemberCounts = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    const counts: { [key: string]: number } = {};
    try {
      for (const cls of classes) {
        const response = await fetch(`${api}/classes/${cls.id}/trainees`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          counts[cls.id] = data.trainees.length;
        } else {
          counts[cls.id] = 0;
        }
      }
      setMemberCounts(counts);
    } catch (error) {
      console.error('Error fetching member counts:', error);
    }
  };

  const fetchClassData = useCallback(async (classId: string) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('No authentication token found');
      return;
    }

    setLoadingTrainees(true);
    setLoadingViewAttendance(true);
    try {
      // Fetch trainees
      const traineesResponse = await fetch(`${api}/classes/${classId}/trainees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!traineesResponse.ok) {
        const errorData = await traineesResponse.json();
        throw new Error(errorData.detail || 'Failed to fetch trainees');
      }
      const traineesData = await traineesResponse.json();
      console.log('Fetched trainees for class', classId, ':', traineesData.trainees.map((t: Trainee) => t.id));

      // Initialize attendance loading states for each trainee
      setAttendanceLoading(
        traineesData.trainees.reduce((acc: any, trainee: Trainee) => ({
          ...acc,
          [trainee.id]: { present: false, absent: false, apologies: false },
        }), {})
      );

      // Fetch attendance
      const attendanceResponse = await fetch(`${api}/classes/${classId}/attendance?date=${formatDateLocal(viewAttendanceDate)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!traineesResponse.ok) {
        const errorData = await attendanceResponse.json();
        throw new Error(errorData.detail || 'Failed to fetch attendance');
      }
      const attendanceData = await attendanceResponse.json();
      console.log('Fetched attendance for class', classId, ':', attendanceData.attendance.map((a: AttendanceRecord) => a.trainee.id));

      setTrainees(traineesData.trainees);
      setSelectedClass(traineesData.class_data);
      setAttendanceForDate(attendanceData);
    } catch (error: any) {
      console.error('Error fetching class data:', error);
      toast.error(error.message || 'Failed to fetch class data');
    } finally {
      setLoadingTrainees(false);
      setLoadingViewAttendance(false);
      setIsSilentUpdate(false);
      setActionLoading((prev) => ({
        ...prev,
        [classId]: { ...prev[classId], viewTrainees: false, viewAttendance: false },
      }));
    }
  }, [viewAttendanceDate]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassData.class_id.trim()) {
      toast.error("Class ID is required.");
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error("You're not authenticated.");
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch(`${api}/classes/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ class_id: newClassData.class_id.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create class.');
      }

      toast.success('Class created successfully');
      setNewClassData({ class_id: '' });
      fetchClasses();
    } catch (error: any) {
      console.error('Error creating class:', error);
      toast.error(error.message || 'Failed to create class');
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editClassData.class_id.trim()) {
      toast.error("Class ID is required.");
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error("You're not authenticated.");
      return;
    }

    setIsUpdating(true);
    setActionLoading((prev) => ({
      ...prev,
      [editClassData.id]: { ...prev[editClassData.id], edit: true },
    }));
    try {
      const response = await fetch(`${api}/classes/${editClassData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ class_id: editClassData.class_id.trim(), status: editClassData.status }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update class.');
      }

      toast.success('Class updated successfully');
      setEditClassData({ id: '', class_id: '', status: 'active' });
      setIsEditing(false);
      fetchClasses();
    } catch (error: any) {
      console.error('Error updating class:', error);
      toast.error(error.message || 'Failed to update class');
    } finally {
      setIsUpdating(false);
      setActionLoading((prev) => ({
        ...prev,
        [editClassData.id]: { ...prev[editClassData.id], edit: false },
      }));
    }
  };

  const handleDeleteClass = async () => {
    if (!classToDelete) return;

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error("You're not authenticated.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${api}/classes/${classToDelete.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to delete class.');
      }

      toast.success('Class deleted successfully');
      fetchClasses();
      if (selectedClassId === classToDelete.id) {
        setSelectedClassId(null);
        setSelectedClass(null);
        setTrainees([]);
        setAttendanceForDate(null);
      }
    } catch (error: any) {
      console.error('Error deleting class:', error);
      toast.error(error.message || 'Failed to delete class');
    } finally {
      setLoading(false);
      setIsDeleteModalOpen(false);
      setClassToDelete(null);
    }
  };

  const handleViewTrainees = (classId: string) => {
    setActionLoading((prev) => ({
      ...prev,
      [classId]: { ...prev[classId], viewTrainees: true },
    }));
    setSelectedClassId(classId);
    setIsViewingAttendance(false);
  };

  const handleViewAttendance = (classId: string) => {
    setActionLoading((prev) => ({
      ...prev,
      [classId]: { ...prev[classId], viewAttendance: true },
    }));
    setSelectedClassId(classId);
    setIsViewingAttendance(true);
  };

  const handleTriggerRating = async (classId: string) => {
    setActionLoading((prev) => ({
      ...prev,
      [classId]: { ...prev[classId], triggerRating: true },
    }));

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/ratings/trigger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          class_id: classId,
        }),
      });

      if (response.ok) {
        toast.success('Rating session triggered for all trainees in this class');
      } else {
        const errorData = await response.json();
        toast.error(errorData.detail || 'Failed to trigger rating session');
      }
    } catch (error: any) {
      console.error('Error triggering rating:', error);
      toast.error('Failed to trigger rating session');
    } finally {
      setActionLoading((prev) => ({
        ...prev,
        [classId]: { ...prev[classId], triggerRating: false },
      }));
    }
  };

  const handleViewRatings = (cls: Class) => {
    setSelectedRatingsClass(cls);
    setShowRatingsModal(true);
  };

  const handleOpenDeleteModal = (cls: Class) => {
    setClassToDelete(cls);
    setIsDeleteModalOpen(true);
  };

  const handleMarkTraineeAttendance = async (traineeId: string, status: 'present' | 'absent' | 'apologies') => {
    const token = localStorage.getItem('access_token');
    if (!token || !selectedClassId) {
      toast.error('No authentication token or class selected');
      return;
    }

    const traineeExists = trainees.some((trainee) => trainee.id === traineeId);
    if (!traineeExists) {
      console.log('Trainee not found in trainees:', traineeId, 'Trainees:', trainees.map(t => t.id));
      toast.error('Trainee is not enrolled in this class');
      setIsSilentUpdate(true);
      fetchClassData(selectedClassId);
      return;
    }

    setAttendanceLoading((prev) => ({
      ...prev,
      [traineeId]: { ...prev[traineeId], [status]: true },
    }));
    try {
      const response = await fetch(`${api}/classes/${selectedClassId}/mark-attendance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: formatDateLocal(viewAttendanceDate),
          attendance: [{ trainee_id: traineeId, status }],
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to mark attendance');
      }
      toast.success(`Attendance marked as ${status} for trainee`);
      setIsSilentUpdate(true);
      fetchClassData(selectedClassId);
    } catch (error: any) {
      console.error('Error marking trainee attendance:', error);
      toast.error(error.message || 'Failed to mark attendance');
      setIsSilentUpdate(true);
      fetchClassData(selectedClassId);
    } finally {
      setAttendanceLoading((prev) => ({
        ...prev,
        [traineeId]: { ...prev[traineeId], [status]: false },
      }));
    }
  };

  const handleDownloadXLSX = () => {
    if (!attendanceForDate || !selectedClass) return;

    const data = attendanceForDate.attendance.map((record) => ({
      "Trainee Name": record.trainee.full_name,
      "Phone": record.trainee.phone,
      "Email": record.trainee.email,
      "Attendance Status": record.status.charAt(0).toUpperCase() + record.status.slice(1),
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
    XLSX.writeFile(workbook, `${selectedClass.class_id}_Attendance_${formatDateLocal(viewAttendanceDate)}.xlsx`);
  };

  const handleBack = () => {
    setSelectedClassId(null);
    setSelectedClass(null);
    setTrainees([]);
    setAttendanceForDate(null);
    setIsViewingAttendance(false);
    // Reset actionLoading for all classes
    setActionLoading(
      classes.reduce((acc, cls) => ({
        ...acc,
        [cls.id]: { edit: false, viewTrainees: false, viewAttendance: false, triggerRating: false },
      }), {})
    );
  };

  const getAttendanceStats = () => {
    if (!attendanceForDate) return { total: 0, present: 0, absent: 0, apologies: 0 };
    const total = attendanceForDate.attendance.length;
    const present = attendanceForDate.attendance.filter((a) => a.status === 'present').length;
    const absent = attendanceForDate.attendance.filter((a) => a.status === 'absent').length;
    const apologies = attendanceForDate.attendance.filter((a) => a.status === 'apologies').length;
    return { total, present, absent, apologies };
  };

  // Filter and sort classes
  const filteredClasses = classes
    .filter((cls) =>
      statusFilter === 'all' ? true : cls.status === statusFilter
    )
    .filter((cls) =>
      searchQuery
        ? cls.class_id.toLowerCase().includes(searchQuery.toLowerCase())
        : true
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Slice classes for pagination
  const displayedClasses = isExpanded ? filteredClasses : filteredClasses.slice(0, 5);

  return (
    <div className="space-y-6">
      <Card className="bg-cyan-50 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-2xl font-semibold">
            <School className="w-6 h-6 text-cyan-600" />
            <span>Class Management</span>
          </CardTitle>
          <CardDescription>Manage classes, trainees, and attendance records</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {selectedClass ? (
            <div className="space-y-6">
              <div className="flex space-x-4">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="mb-4 flex items-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Classes</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => selectedClassId && fetchClassData(selectedClassId)}
                  disabled={loadingTrainees || loadingViewAttendance}
                  className="mb-4 flex items-center"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Data</span>
                </Button>
              </div>
              {isViewingAttendance ? (
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <CardTitle className="text-lg font-medium">View Attendance for {selectedClass.class_id}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !viewAttendanceDate && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {viewAttendanceDate ? format(viewAttendanceDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={viewAttendanceDate}
                              onSelect={(date) => date && setViewAttendanceDate(date)}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div className='flex space-x-4'>
                        <Button
                          onClick={() => fetchClassData(selectedClassId!)}
                          disabled={loadingViewAttendance}
                          className="w-[200px] bg-cyan-600 hover:bg-cyan-700"
                        >
                          <Eye />
                          {loadingViewAttendance ? 'Loading...' : 'View Attendance'}
                        </Button>
                        <Button
                          onClick={handleDownloadXLSX}
                          disabled={loadingViewAttendance || !attendanceForDate}
                          className="w-[200px] bg-cyan-600 hover:bg-cyan-700"
                        >
                          <Download />
                          Download XLSX
                        </Button>
                      </div>
                      {attendanceForDate && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Phone</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {attendanceForDate.attendance.map((record) => (
                              <TableRow key={record.trainee.id}>
                                <TableCell>{record.trainee.full_name}</TableCell>
                                <TableCell>{record.trainee.phone}</TableCell>
                                <TableCell>
                                  <a href={`mailto:${record.trainee.email}`} className="text-cyan-600 hover:underline">
                                    {record.trainee.email}
                                  </a>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={
                                      record.status === 'present'
                                        ? 'default'
                                        : record.status === 'absent'
                                        ? 'destructive'
                                        : 'secondary'
                                    }
                                  >
                                    {record.status === 'present' && <CheckCircle className="w-4 h-4 mr-1" />}
                                    {record.status === 'absent' && <XCircle className="w-4 h-4 mr-1" />}
                                    {record.status === 'apologies' && <Clock className="w-4 h-4 mr-1" />}
                                    {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="text-lg font-medium">Attendance Stats for {selectedClass.class_id}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Date</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !viewAttendanceDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {viewAttendanceDate ? format(viewAttendanceDate, "PPP") : <span>Pick a date</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={viewAttendanceDate}
                                onSelect={(date) => date && setViewAttendanceDate(date)}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                        {loadingViewAttendance && !isSilentUpdate ? (
                          <Skeleton count={4} height={60} />
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <Card className="bg-gray-100">
                              <CardHeader>
                                <CardTitle className="text-sm font-medium">Total Trainees</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-2xl font-bold">{getAttendanceStats().total}</p>
                              </CardContent>
                            </Card>
                            <Card className="bg-green-100">
                              <CardHeader>
                                <CardTitle className="text-sm font-medium">Present Today</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-2xl font-bold">{getAttendanceStats().present}</p>
                              </CardContent>
                            </Card>
                            <Card className="bg-red-100">
                              <CardHeader>
                                <CardTitle className="text-sm font-medium">Absent Today</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-2xl font-bold">{getAttendanceStats().absent}</p>
                              </CardContent>
                            </Card>
                            <Card className="bg-yellow-100">
                              <CardHeader>
                                <CardTitle className="text-sm font-medium">Apologies Today</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-2xl font-bold">{getAttendanceStats().apologies}</p>
                              </CardContent>
                            </Card>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="text-lg font-medium">Trainees in {selectedClass.class_id}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {loadingTrainees && !isSilentUpdate ? (
                        <Skeleton count={5} height={40} />
                      ) : trainees.length === 0 ? (
                        <p className="text-gray-600">No trainees in this class.</p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Trainee Name</TableHead>
                              <TableHead>Phone</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead>Check In Time</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {trainees.map((trainee) => (
                              <TableRow key={trainee.id}>
                                <TableCell>{trainee.full_name}</TableCell>
                                <TableCell>
                                  <a
                                    href={
                                      /Mobi|Android/i.test(navigator.userAgent)
                                        ? `tel:${trainee.phone}`
                                        : `https://wa.me/${trainee.phone.replace(/\D/g, '')}`
                                    }
                                    className="flex items-center space-x-2 text-cyan-600 hover:underline"
                                  >
                                    <Phone size={15} />
                                    <span>{trainee.phone}</span>
                                  </a>
                                </TableCell>
                                <TableCell>
                                  <a href={`mailto:${trainee.email}`} className="text-cyan-600 hover:underline">
                                    {trainee.email}
                                  </a>
                                </TableCell>
                                <TableCell>
                                  {attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'present' &&
                                  attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.check_in_time
                                    ? format(new Date(attendanceForDate.attendance.find((a) => a.trainee.id === trainee.id)!.check_in_time!), 'PPp')
                                    : 'N/A'}
                                </TableCell>
                                <TableCell>
                                  <div className="flex space-x-2">
                                    <Button
                                      size="sm"
                                      variant={
                                        attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'present'
                                          ? 'default'
                                          : 'outline'
                                      }
                                      onClick={() => handleMarkTraineeAttendance(trainee.id, 'present')}
                                      disabled={attendanceLoading[trainee.id]?.present}
                                    >
                                      {attendanceLoading[trainee.id]?.present ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        'Present'
                                      )}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={
                                        attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'absent'
                                          ? 'secondary'
                                          : 'outline'
                                      }
                                      className={
                                        attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'absent'
                                          ? 'bg-red-600 text-white hover:bg-red-700'
                                          : ''
                                      }
                                      onClick={() => handleMarkTraineeAttendance(trainee.id, 'absent')}
                                      disabled={attendanceLoading[trainee.id]?.absent}
                                    >
                                      {attendanceLoading[trainee.id]?.absent ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        'Absent'
                                      )}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={
                                        attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'apologies'
                                          ? 'secondary'
                                          : 'outline'
                                      }
                                      className={
                                        attendanceForDate?.attendance.find((a) => a.trainee.id === trainee.id)?.status === 'apologies'
                                          ? 'bg-gray-300 text-gray-800 hover:bg-gray-400'
                                          : ''
                                      }
                                      onClick={() => handleMarkTraineeAttendance(trainee.id, 'apologies')}
                                      disabled={attendanceLoading[trainee.id]?.apologies}
                                    >
                                      {attendanceLoading[trainee.id]?.apologies ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        'Apologies'
                                      )}
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-0 shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg font-medium">Create New Class</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateClass} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="class_id" className="font-medium">Class ID *</Label>
                      <Input
                        id="class_id"
                        value={newClassData.class_id}
                        onChange={(e) => setNewClassData({ ...newClassData, class_id: e.target.value })}
                        placeholder="e.g., SEPTEMBER-BDO2"
                        required
                        className="border-gray-300 focus:border-cyan-500"
                      />
                    </div>
                    <Button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-700" disabled={isCreating}>
                      {isCreating ? 'Creating...' : 'Create Class'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg font-medium">Existing Classes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex space-x-2 mb-4">
                      <Button
                        variant={statusFilter === 'active' ? 'default' : 'outline'}
                        onClick={() => {
                          setStatusFilter('active');
                          setIsExpanded(false);
                          setSearchQuery('');
                        }}
                        className={statusFilter === 'active' ? 'bg-cyan-600 hover:bg-cyan-700' : ''}
                      >
                        Active
                      </Button>
                      <Button
                        variant={statusFilter === 'archived' ? 'default' : 'outline'}
                        onClick={() => {
                          setStatusFilter('archived');
                          setIsExpanded(false);
                          setSearchQuery('');
                        }}
                        className={statusFilter === 'archived' ? 'bg-cyan-600 hover:bg-cyan-700' : ''}
                      >
                        Archived
                      </Button>
                      <Button
                        variant={statusFilter === 'all' ? 'default' : 'outline'}
                        onClick={() => {
                          setStatusFilter('all');
                          setIsExpanded(false);
                          setSearchQuery('');
                        }}
                        className={statusFilter === 'all' ? 'bg-cyan-600 hover:bg-cyan-700' : ''}
                      >
                        All Statuses
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="search_class_id" className="font-medium">Search Class</Label>
                      <div className="relative">
                        <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="search_class_id"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by class ID..."
                          className="pl-8 border-gray-300 focus:border-cyan-500"
                        />
                      </div>
                    </div>
                    {loading ? (
                      <Skeleton count={3} height={40} />
                    ) : filteredClasses.length === 0 ? (
                      <p className="text-gray-600">
                        No classes found{searchQuery ? ' for this search query' : ' for this status'}. 
                        {searchQuery ? ' Try a different search term.' : ' Try checking other statuses.'}
                      </p>
                    ) : (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Class Name</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Members Count</TableHead>
                              <TableHead>Date Created</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {displayedClasses.map((cls) => (
                              <TableRow key={cls.id}>
                                <TableCell>{cls.class_id}</TableCell>
                                <TableCell>
                                  <Badge variant={cls.status === 'active' ? 'default' : 'secondary'}>
                                    {cls.status.charAt(0).toUpperCase() + cls.status.slice(1)}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {memberCounts[cls.id] !== undefined ? memberCounts[cls.id] : <Skeleton width={20} />}
                                </TableCell>
                                <TableCell>{format(new Date(cls.created_at), 'PP')}</TableCell>
                                <TableCell>
                                  <div className="flex space-x-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setEditClassData({ id: cls.id, class_id: cls.class_id, status: cls.status as 'active' | 'archived' });
                                        setIsEditing(true);
                                        setActionLoading((prev) => ({
                                          ...prev,
                                          [cls.id]: { ...prev[cls.id], edit: true },
                                        }));
                                      }}
                                      disabled={actionLoading[cls.id]?.edit}
                                      className="border-gray-300"
                                    >
                                      {actionLoading[cls.id]?.edit ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        <Edit className="w-4 h-4" />
                                      )}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleOpenDeleteModal(cls)}
                                      className="border-gray-300"
                                    >
                                      <Trash className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleViewTrainees(cls.id)}
                                      disabled={actionLoading[cls.id]?.viewTrainees}
                                      className="border-gray-300"
                                    >
                                      {actionLoading[cls.id]?.viewTrainees ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        <Users className="w-4 h-4" />
                                      )}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleViewAttendance(cls.id)}
                                      disabled={actionLoading[cls.id]?.viewAttendance}
                                      className="border-gray-300"
                                    >
                                      {actionLoading[cls.id]?.viewAttendance ? (
                                        <>
                                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                          Loading...
                                        </>
                                      ) : (
                                        <CalendarIcon className="w-4 h-4" />
                                      )}
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="border-gray-300"
                                          title="Rating options"
                                        >
                                          <Star className="w-4 h-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent>
                                        <DropdownMenuItem
                                          onClick={() => handleTriggerRating(cls.id)}
                                          disabled={actionLoading[cls.id]?.triggerRating}
                                        >
                                          {actionLoading[cls.id]?.triggerRating ? (
                                            <>
                                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                              Triggering...
                                            </>
                                          ) : (
                                            <>
                                              <Star className="w-4 h-4 mr-2" />
                                              Trigger Rating
                                            </>
                                          )}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleViewRatings(cls)}>
                                          <Eye className="w-4 h-4 mr-2" />
                                          View Ratings
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        {filteredClasses.length > 5 && !isExpanded && (
                          <div className="flex justify-center mt-4">
                            <Button
                              variant="outline"
                              onClick={() => setIsExpanded(true)}
                              className="flex items-center space-x-2"
                            >
                              <ChevronDown className="w-4 h-4" />
                              <span>Show More</span>
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          <Dialog open={isEditing} onOpenChange={(open) => {
            setIsEditing(open);
            if (!open && editClassData.id) {
              setActionLoading((prev) => ({
                ...prev,
                [editClassData.id]: { ...prev[editClassData.id], edit: false },
              }));
            }
            setEditClassData({ id: '', class_id: '', status: 'active' });
          }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Class</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpdateClass} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_class_id">Class ID *</Label>
                  <Input
                    id="edit_class_id"
                    value={editClassData.class_id}
                    onChange={(e) => setEditClassData({ ...editClassData, class_id: e.target.value })}
                    placeholder="e.g., SEPTEMBER-BDO2"
                    required
                    className="border-gray-300 focus:border-cyan-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_class_status">Status *</Label>
                  <Select
                    value={editClassData.status}
                    onValueChange={(value) => setEditClassData({ ...editClassData, status: value as 'active' | 'archived' })}
                  >
                    <SelectTrigger id="edit_class_status" className="border-gray-300 focus:border-cyan-500">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setIsEditing(false);
                      if (editClassData.id) {
                        setActionLoading((prev) => ({
                          ...prev,
                          [editClassData.id]: { ...prev[editClassData.id], edit: false },
                        }));
                      }
                      setEditClassData({ id: '', class_id: '', status: 'active' });
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isUpdating}
                    className="bg-cyan-600 hover:bg-cyan-700"
                  >
                    {isUpdating ? 'Updating...' : 'Update Class'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Confirm Deletion</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <p className="text-sm text-gray-600">
                  Are you sure you want to delete the class <strong>{classToDelete?.class_id}</strong>? This action cannot be undone.
                </p>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setClassToDelete(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="bg-cyan-600 hover:bg-cyan-700"
                  onClick={handleDeleteClass}
                  disabled={loading}
                >
                  {loading ? 'Deleting...' : 'Delete'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <ClassRatingsModal
            isOpen={showRatingsModal}
            onClose={() => setShowRatingsModal(false)}
            classId={selectedRatingsClass?.id || ''}
            className={selectedRatingsClass?.class_id || ''}
          />
        </CardContent>
      </Card>
    </div>
  );
}