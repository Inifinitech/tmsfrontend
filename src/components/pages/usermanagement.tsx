"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/app/context/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Loading from "./loadingcomponents";
import { BRANCHES } from "@/constants/branches";
import toast from "react-hot-toast";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { Users, UserX, Trash2, UserCheck, RefreshCcw, Pencil, ArrowLeft } from "lucide-react";

interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  trainee_type?: string;
  traineeType?: string;
  branch?: string;
  enrolledAt?: string;
  status: "active" | "disabled";
  role: string;
  is_admin: boolean;
  class_name?: string;
}

interface Class {
  id: string;
  class_id: string;
  class_name?: string;
}

const traineeTypes = [
  { value: "loan_officer", label: "Loan Officer" },
  { value: "collection_officer", label: "Collection Officer" },
  { value: "team_leader", label: "Team Leader" },
  { value: "quality_assurance", label: "Quality Assurance" },
  { value: "bdo", label: "BDO" },
  { value: "operations", label: "Operations" },
  { value: "finance", label: "Finance" },
  { value: "call_center", label: "Call Center" },
  { value: "regional_manager", label: "Regional Manager" },
  { value: "compliance", label: "Compliance" },
  { value: 'surge', label: 'Surge'},
  { value: 'hr', label: 'Human Resource'},
  { value: 'it', label: 'IT'},
];

const traineeRoles = [
  { value: "admin", label: "Admin" },
  { value: "new_trainee", label: "New Trainee" },
  { value: "existing_trainee", label: "Existing Employee" },
  { value: "smt", label: "SMT"},
  { value: "ceo", label: "CEO"},
];

export default function UserManagement() {
  const { user, allUsers, updateUserStatus, deleteUser, fetchAllUsers, loading } = useAuth();
  const [displayedUsers, setDisplayedUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "disabled">("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    traineeType: "",
    branch: "",
    class_id: "",
    role: "new_trainee",
    status: "active",
    password: "",
  });
  const [classes, setClasses] = useState<Class[]>([]);
  const [formLoading, setFormLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const api = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

  useEffect(() => {
    fetchAllUsers();
  }, []);

  useEffect(() => {
    let filteredUsers = [...allUsers];
    if (searchQuery) {
      filteredUsers = filteredUsers.filter(
        (user) =>
          user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filteredUsers = filteredUsers.filter((user) => user.status === statusFilter);
    }

    if (departmentFilter !== "all") {
      filteredUsers = filteredUsers.filter((user) => user.traineeType === departmentFilter);
    }

    if (branchFilter !== "all") {
      filteredUsers = filteredUsers.filter((user) => user.branch === branchFilter);
    }

    filteredUsers.sort((a, b) => {
      const dateA = a.enrolledAt ? new Date(a.enrolledAt).getTime() : 0;
      const dateB = b.enrolledAt ? new Date(b.enrolledAt).getTime() : 0;
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    setDisplayedUsers(filteredUsers.slice(start, end));
    setTotalPages(Math.ceil(filteredUsers.length / pageSize) || 1);
    // console.log("Filtered and sorted users:", filteredUsers.map(u => ({ id: u.id, enrolledAt: u.enrolledAt, status: u.status, trainee_type: u.trainee_type })));
  }, [allUsers, page, searchQuery, sortOrder, statusFilter, departmentFilter, branchFilter, pageSize]);

  useEffect(() => {
    if (editingUserId) {
      const fetchUserAndClasses = async () => {
        setFormLoading(true);
        try {
          const token = localStorage.getItem("access_token");
          const userResponse = await fetch(`${api}/auth/users/${editingUserId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!userResponse.ok) {
            const errorData = await userResponse.json().catch(() => ({}));
            throw new Error(errorData.detail || `Failed to fetch user (status: ${userResponse.status})`);
          }
          const userData = await userResponse.json();
          // console.log("Fetched user data:", userData);
          setFormData({
            full_name: userData.full_name || "",
            email: userData.email || "",
            phone: userData.phone || "",
            traineeType: userData.trainee_type || "",
            branch: userData.branch || "",
            class_id: userData.class_id || "",
            role: userData.role || "new_trainee",
            status: userData.status || "active",
            password: "",
          });

          const classesResponse = await fetch(`${api}/classes`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!classesResponse.ok) {
            const errorData = await classesResponse.json().catch(() => ({}));
            throw new Error(errorData.detail || `Failed to fetch classes (status: ${classesResponse.status})`);
          }
          const classesData = await classesResponse.json();
          // console.log("Fetched classes:", classesData);
          setClasses(classesData);
        } catch (error: any) {
          console.error("Fetch error:", error.message);
          toast.error(error.message || "Failed to load user or classes");
          setEditingUserId(null);
        } finally {
          setFormLoading(false);
        }
      };
      fetchUserAndClasses();
    }
  }, [editingUserId, api]);

  const handleRefresh = async () => {
    try {
      await fetchAllUsers();
      setPage(1);
      setSearchQuery("");
      setSortOrder("newest");
      setStatusFilter("all"); 
      setDepartmentFilter("all");
      setBranchFilter("all");
    } catch (error) {
      console.error("Refresh error:", error);
      toast.error("Failed to refresh users");
    }
  };

  const handleSearch = () => {
    setPage(1);
  };

  const handleStatusChange = async (userId: string, newStatus: "active" | "disabled") => {
    setLoadingId(userId);
    try {
      const success = await updateUserStatus(userId, newStatus);
      if (success) {
        toast.success(`User ${newStatus === "active" ? "enabled" : "disabled"} successfully.`);
        await fetchAllUsers();
      } else {
        throw new Error("Failed to update user status.");
      }
    } catch (error: any) {
      console.error("Status change error:", error.message, error.stack);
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
        await fetchAllUsers();
      } else {
        throw new Error("Failed to delete user.");
      }
    } catch (error: any) {
      console.error("Delete user error:", error.message, error.stack);
      toast.error(error.message || "Failed to delete user.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleEditUser = (userId: string) => {
    setEditingUserId(userId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email) {
      toast.error("Full name and email are required");
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("access_token");
      const payload: any = {
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone || undefined,
        trainee_type: formData.traineeType || undefined,
        branch: formData.branch || undefined,
        class_id: formData.class_id || undefined,
        role: formData.role,
        status: formData.status,
      };
      if (formData.password) {
        payload.password = formData.password;
      }
      // console.log("PATCH payload:", payload);
      const response = await fetch(`${api}/auth/users/${editingUserId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to update user (status: ${response.status})`);
      }

      await fetchAllUsers();
      toast.success("User updated successfully");
      setEditingUserId(null);
      setFormData({
        full_name: "",
        email: "",
        phone: "",
        traineeType: "",
        branch: "",
        class_id: "",
        role: "new_trainee",
        status: "active",
        password: "",
      });
    } catch (error: any) {
      console.error("Update error:", error.message);
      toast.error(error.message || "Failed to update user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    setEditingUserId(null);
    setFormData({
      full_name: "",
      email: "",
      phone: "",
      traineeType: "",
      branch: "",
      class_id: "",
      role: "new_trainee",
      status: "active",
      password: "",
    });
  };

  const formatTraineeType = (type?: string) => {
    if (!type) return "Not specified";
    const typeOption = traineeTypes.find((t) => t.value === type);
    return typeOption ? typeOption.label : type.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const formatBranch = (branch?: string) => {
    if (!branch) return "N/A";
    const branchOption = BRANCHES.find((b) => b.value === branch);
    return branchOption ? branchOption.label : branch.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Users className="w-6 h-6 text-blue-600" />
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">User Management</h2>
          <p className="text-gray-600 dark:text-gray-400">Manage trainee accounts and monitor progress</p>
        </div>
      </div>
      <Card className="bg-blue-100">
        {editingUserId ? (
          <>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Edit User</CardTitle>
                <Button variant="outline" onClick={handleBack} disabled={submitting}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Users
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {formLoading ? (
                <div className="min-h-screen flex items-center justify-center bg-white">
                  <Loading />
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Enter new password (optional)"
                    />
                  </div>
                  <div>
                    <Label htmlFor="traineeType">Department</Label>
                    <Select
                      value={formData.traineeType}
                      onValueChange={(value) => setFormData({ ...formData, traineeType: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select trainee department" />
                      </SelectTrigger>
                      <SelectContent>
                        {traineeTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="branch">Branch</Label>
                    <Select
                      value={formData.branch}
                      onValueChange={(value) => setFormData({ ...formData, branch: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCHES.map((branch) => (
                          <SelectItem key={branch.value} value={branch.value}>
                            {branch.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="class_id">Class</Label>
                    <Select
                      value={formData.class_id}
                      onValueChange={(value) => setFormData({ ...formData, class_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {classes.map((cls) => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.class_id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="role">Role</Label>
                    <Select
                      value={formData.role}
                      onValueChange={(value) => setFormData({ ...formData, role: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {traineeRoles.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData({ ...formData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="disabled">Disabled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex space-x-2">
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Saving..." : "Save Changes"}
                    </Button>
                    <Button variant="outline" onClick={handleBack} disabled={submitting}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>Registered Trainees ({allUsers.length})</CardTitle>
                <button
                  onClick={handleRefresh}
                  className="flex items-center gap-2 text-sm bg-black/80 text-gray-100 px-2 py-1 rounded-lg cursor-pointer"
                >
                  <RefreshCcw size={12} />
                  Refresh List
                </button>
              </div>
              <div className="overflow-x-auto">
              <div className="flex gap-4 mt-2">
                <Input
                  placeholder="Search by name or email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  className="min-w-[200px] sm:min-w-[300px] w-full sm:w-auto text-base h-10"
                />
                <Select value={statusFilter} onValueChange={(value: "all" | "active" | "disabled") => setStatusFilter(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={departmentFilter} onValueChange={(value) => setDepartmentFilter(value)}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {traineeTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={branchFilter} onValueChange={(value) => setBranchFilter(value)}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by branch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Branches</SelectItem>
                    {BRANCHES.map((branch) => (
                      <SelectItem key={branch.value} value={branch.value}>
                        {branch.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortOrder} onValueChange={(value: "newest" | "oldest") => setSortOrder(value)}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Sort order" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest to Oldest</SelectItem>
                    <SelectItem value="oldest">Oldest to Newest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              </div>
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
                      <TableHead>Branch</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Enrolled</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading
                      ? [...Array(12)].map((_, i) => (
                          <TableRow key={i}>
                            <TableCell><Skeleton width={100} height={14} /></TableCell>
                            <TableCell><Skeleton width={140} height={14} /></TableCell>
                            <TableCell><Skeleton width={90} height={14} /></TableCell>
                            <TableCell><Skeleton width={100} height={14} /></TableCell>
                            <TableCell><Skeleton width={100} height={14} /></TableCell>
                            <TableCell><Skeleton width={100} height={14} /></TableCell>
                            <TableCell><Skeleton width={80} height={24} borderRadius={6} /></TableCell>
                            <TableCell><Skeleton width={80} height={14} /></TableCell>
                            <TableCell><Skeleton width={70} height={24} borderRadius={6} /></TableCell>
                            <TableCell>
                              <div className="flex space-x-1">
                                {[...Array(3)].map((_, j) => (
                                  <Skeleton key={j} width={28} height={28} borderRadius={6} />
                                ))}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      : displayedUsers.map((trainee) => (
                          <TableRow key={trainee.id}>
                            <TableCell className="font-medium">{trainee.full_name}</TableCell>
                            <TableCell>{trainee.email}</TableCell>
                            <TableCell>{trainee.phone || "Not provided"}</TableCell>
                            <TableCell>{formatTraineeType(trainee.traineeType)}</TableCell>
                            <TableCell>{formatBranch(trainee.branch)}</TableCell>
                            <TableCell>{trainee.class_name || "N/A"}</TableCell>
                            <TableCell>
                              <Badge variant={trainee.role === "trainee" ? "secondary" : "default"}>
                                {traineeRoles.find((r) => r.value === trainee.role)?.label || trainee.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {trainee.enrolledAt ? new Date(trainee.enrolledAt).toLocaleDateString() : "N/A"}
                            </TableCell>
                            <TableCell>
                              <Badge variant={trainee.status === "disabled" ? "destructive" : "default"}>
                                {trainee.status === "disabled" ? "Disabled" : "Active"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-1">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={trainee.id === user?.id || loadingId === trainee.id}
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Edit User</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Edit details for {trainee.full_name}.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleEditUser(trainee.id)}
                                        className="bg-blue-600 hover:bg-blue-700"
                                      >
                                        Edit
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                                {trainee.status !== "disabled" ? (
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={trainee.id === user?.id || loadingId === trainee.id}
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
                                          onClick={() => handleStatusChange(trainee.id, "disabled")}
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
                                        disabled={trainee.id === user?.id || loadingId === trainee.id}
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
                                          onClick={() => handleStatusChange(trainee.id, "active")}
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
                                      disabled={trainee.id === user?.id || loadingId === trainee.id}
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
                </Table>
              </div>
              {!loading && displayedUsers.length === 0 && (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    {searchQuery ? "No users found" : "No trainees registered"}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {searchQuery ? "Try a different search term." : "Start by creating trainee accounts in the enrollment section."}
                  </p>
                </div>
              )}
              {!loading && displayedUsers.length > 0 && (
                <div className="flex items-center justify-between mt-4">
                  <Button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1 || loading}
                    variant="outline"
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Page {page} of {totalPages} ({allUsers.length} users)
                  </span>
                  <Button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages || loading}
                    variant="outline"
                  >
                    Next
                  </Button>
                </div>
              )}
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}