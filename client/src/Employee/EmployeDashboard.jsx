import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useGetTodaysReportQuery, useUpdateTodaysReportMutation, useGetEmployeesQuery, useGetHolidaysQuery, useGetMyTasksQuery, useGetAllTasksQuery, useGetAllMyReportsQuery, useGetActiveAnnouncementQuery, useGetEmployeeEOMHistoryQuery, useProcessPastDueTasksMutation, useUpdateEmployeeMutation, useCreateMultipleTasksMutation, useUpdateTaskMutation, useGetReportsByEmployeeQuery, useCreateTaskMutation, useUploadScreenshotMutation } from '../services/EmployeApi';
import { apiSlice, useLogoutMutation } from '../services/apiSlice';
import toast from 'react-hot-toast';
import { ArrowPathIcon, PaperAirplaneIcon, BriefcaseIcon, CheckCircleIcon, HomeIcon, ChartBarIcon, UserGroupIcon, InformationCircleIcon, CalendarDaysIcon, ClipboardDocumentListIcon, CheckBadgeIcon, ArchiveBoxIcon, TrophyIcon, StarIcon, ShieldCheckIcon, ExclamationTriangleIcon, ClockIcon, CalendarIcon, ChevronDoubleLeftIcon, ChevronDownIcon, ArrowRightOnRectangleIcon, Cog8ToothIcon, ArrowDownTrayIcon, ChevronRightIcon, CameraIcon, TrashIcon, UserIcon, EnvelopeIcon, MapPinIcon, BuildingOfficeIcon, AcademicCapIcon, GlobeAltIcon, PlusIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { EyeIcon, XMarkIcon, FlagIcon, LinkIcon, CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/24/solid';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, setCredentials, selectCurrentToken } from '../app/authSlice'; // Removed useForgotPasswordMutation as it's not used here
import PastReportsList from './PastReports';
import AttendanceCalendar from '../services/AttendanceCalendar';
import TaskApprovals from '../Admin/TaskApprovals';
import ThemeToggle from '../ThemeToggle.jsx';
import AssignTask from '../Senior/AssignTask.jsx'; 
import AnnouncementWidget from '../services/AnnouncementWidget.jsx';
import ViewTeamTasks from '../Senior/ViewTeamTasks.jsx';
import { TaskDetailsModal } from '../Admin/TaskOverview.jsx';
import { TeamReports } from '../Admin/AdminDashboard.jsx';
import GooglePieChart from '../Admin/GooglePieChart.jsx';
import GoogleAreaChart from '../Admin/GoogleAreaChart.jsx';
import AppHeader from '../app/AppHeader.jsx';
import StatCard from '../shared/StatCard.jsx';
import volgaInfosysLogo from '../assets/volgainfosys.png';
import starPublicityLogo from '../assets/starpublicity.png';
import DurationFilter from '../shared/DurationFilter.jsx';
import HallOfFame from '../Admin/HallOfFame.jsx';
import Sidebar from '../shared/Sidebar.jsx';

const safeDate = (dateVal) => {
  if (!dateVal) return new Date();
  const d = new Date(dateVal);
  return isNaN(d.getTime()) ? new Date() : d;
};

const isSameDay = (date1, date2) => {
  if (!date1 || !date2) return false;
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate();
};

// Admin-style SVG donut chart — module scope for stable identity
const EmpDonutChart = ({ segments, total, size = 180 }) => {
  const [hovered, setHovered] = React.useState(null);
  const cx = size / 2, cy = size / 2;
  const r = Math.floor(size * 0.36), strokeW = Math.floor(size * 0.175), gapDeg = 6;
  const circ = 2 * Math.PI * r;
  const gapFrac = gapDeg / 360;
  const slices = React.useMemo(() => {
    let cum = 0;
    return segments.map(s => {
      const pct = s.val / (total || 1);
      const arcFrac = Math.max(pct - gapFrac, 0.01);
      const dash = arcFrac * circ;
      const offset = -(cum * circ) + circ * 0.25;
      cum += pct;
      return { ...s, dash, offset };
    });
  }, [segments, total, circ, gapFrac]);

  return (
    <div className="flex items-center gap-6">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} onMouseLeave={() => setHovered(null)}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f0fa" strokeWidth={strokeW} />
          {slices.map(s => {
            const isHov = hovered === s.label;
            return (
              <circle key={s.label} cx={cx} cy={cy} r={r} fill="none"
                stroke={s.color}
                strokeWidth={isHov ? strokeW + 6 : strokeW}
                strokeDasharray={`${s.dash} ${circ - s.dash}`}
                strokeDashoffset={s.offset}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0px ${isHov ? 6 : 4}px ${isHov ? 10 : 6}px rgba(0,0,0,${isHov ? 0.25 : 0.15}))`, transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
                onMouseEnter={() => setHovered(s.label)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {hovered ? (
            <>
              <span className="text-xl font-extrabold text-slate-800 leading-none">{slices.find(s => s.label === hovered)?.val}</span>
              <span className="text-[10px] font-semibold text-slate-400 mt-0.5 text-center px-2 leading-tight">{hovered}</span>
            </>
          ) : (
            <>
              <span className="text-2xl font-extrabold text-slate-800 leading-none">{total}</span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Total</span>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 flex-1">
        {slices.map(s => {
          const pct = total > 0 ? ((s.val / total) * 100).toFixed(0) : 0;
          const isHov = hovered === s.label;
          return (
            <div key={s.label}
              className={`flex items-center justify-between rounded-xl px-2 py-1 transition-all cursor-pointer ${isHov ? 'bg-purple-50' : ''}`}
              onMouseEnter={() => setHovered(s.label)}
              onMouseLeave={() => setHovered(null)}>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                <span className={`text-xs font-medium transition-colors ${isHov ? 'text-slate-800 font-bold' : 'text-slate-500'}`}>{s.label}</span>
              </div>
              <span className={`text-xs font-bold ${isHov ? 'text-slate-800' : 'text-slate-400'}`}>{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const InfoField = ({ label, value }) => (
  <div>
    <p className="text-sm text-gray-500 dark:text-slate-400">{label}</p>
    <p className="text-md font-semibold text-gray-800 dark:text-slate-200">{value || 'N/A'}</p>
  </div>
);

const EditField = ({ label, name, value, onChange, type = 'text' }) => (
  <div>
    <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-slate-300">{label}</label>
    <input
      type={type}
      name={name}
      id={name}
      value={value}
      onChange={onChange}
      className="mt-1 w-full text-sm border border-gray-300 dark:border-slate-600 rounded-lg p-2 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 dark:focus:border-blue-400 outline-none transition"
    />
  </div>
);

const ProfileInputField = ({ label, name, value, type = 'text', icon: Icon, onChange }) => (
  <div>
    <label className="block text-sm font-semibold text-slate-600 mb-1.5">{label}</label>
    <div className="flex items-center gap-2 border border-purple-200 rounded-xl px-3 py-2.5 bg-white focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-200 transition">
      {Icon && (
        <span className="flex items-center justify-center h-7 w-7 rounded-lg bg-purple-50 flex-shrink-0">
          <Icon className="h-4 w-4 text-purple-500" />
        </span>
      )}
      {name === 'gender' ? (
        <select name={name} value={value} onChange={onChange}
          className="flex-1 bg-transparent text-sm text-slate-700 outline-none">
          <option value="">Select...</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      ) : (
        <input type={type} name={name} value={value} onChange={onChange}
          className="flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-300" />
      )}
    </div>
  </div>
);

export const Dashboard = ({ user, onNavigate }) => {
  // Skip queries if user is not authenticated
  const isAuthenticated = !!user?._id;
  const { data: tasks = [], isLoading } = useGetMyTasksQuery(undefined, { pollingInterval: 30000, skip: !isAuthenticated });
  const { data: _announcement } = useGetActiveAnnouncementQuery(undefined, { skip: !isAuthenticated });

  const [filterType, setFilterType] = useState('week');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  useEffect(() => {
    const today = new Date();
    if (filterType === 'week') {
      const firstDay = new Date(today.setDate(today.getDate() - today.getDay()));
      const lastDay = new Date(firstDay);
      lastDay.setDate(lastDay.getDate() + 6);
      setDateRange({
        startDate: firstDay.toISOString().split('T')[0],
        endDate: lastDay.toISOString().split('T')[0],
      });
    } else if (filterType === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      setDateRange({
        startDate: firstDay.toISOString().split('T')[0],
        endDate: lastDay.toISOString().split('T')[0],
      });
    }
  }, [filterType]);

  // Find next due date for user's own tasks
  const _nextMyTaskDueDate = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to midnight for date-only comparison
    const upcoming = tasks
      .filter(task => task.dueDate && !['Completed', 'Not Completed', 'Pending Verification'].includes(task.status) && safeDate(task.dueDate) >= today)
      .map(task => safeDate(task.dueDate))
      .sort((a, b) => a - b);
    return upcoming.length > 0 ? upcoming[0] : null;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (!dateRange.startDate || !dateRange.endDate) return tasks;
    const start = new Date(dateRange.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);
    
    return tasks.filter(task => {
      const taskDate = new Date(task.createdAt || task.updatedAt);
      return taskDate >= start && taskDate <= end;
    });
  }, [tasks, dateRange]);

  const stats = useMemo(() => {
    const taskStats = { active: 0, inProgress: 0, pending: 0, completed: 0, notCompleted: 0 };
    const recentActivityLog = [];

    filteredTasks.forEach(task => {
      if (!['Completed', 'Not Completed', 'Pending Verification'].includes(task.status)) {
        taskStats.active++;
        if (task.status === 'In Progress') {
          taskStats.inProgress++;
        }
        if (task.status === 'Pending') {
          taskStats.pending++;
        }
      } else if (task.status === 'Completed') {
        taskStats.completed++;
      } else if (task.status === 'Not Completed') {
        taskStats.notCompleted++;
      }
      recentActivityLog.push(task);
    });

    const activeTaskList = filteredTasks.filter(t => !['Completed', 'Not Completed', 'Pending Verification'].includes(t.status)).sort((a, b) => safeDate(a.dueDate).getTime() - safeDate(b.dueDate).getTime()).slice(0, 5);
    const sortedRecentActivity = recentActivityLog.sort((a, b) => safeDate(b.updatedAt || b.createdAt).getTime() - safeDate(a.updatedAt || a.createdAt).getTime()).slice(0, 5);

    return { taskStats, activeTaskList, recentActivityLog: sortedRecentActivity, totalTasks: filteredTasks.length };
  }, [filteredTasks]);

  const formatDueDate = (dateObj) => {
    if (!dateObj) return 'N/A';
    const today = new Date();
    if (
      dateObj.getDate() === today.getDate() &&
      dateObj.getMonth() === today.getMonth() &&
      dateObj.getFullYear() === today.getFullYear()
    ) {
      return 'Today';
    }
    return dateObj.toLocaleDateString();
  };

  const { data: myReports = [] } = useGetAllMyReportsQuery(user?._id);

  // Dynamic Upcoming Deadlines
  const upcomingTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return filteredTasks
      .filter(t => t.dueDate && safeDate(t.dueDate) >= today && !['Completed', 'Not Completed'].includes(t.status))
      .sort((a, b) => safeDate(a.dueDate).getTime() - safeDate(b.dueDate).getTime())
      .slice(0, 3);
  }, [filteredTasks]);

  // Dynamic Productivity Trend (Last 7 Days)
  const _productivityTrend = useMemo(() => {
    const data = [['Day', 'Tasks Completed']];
    if (!dateRange.startDate || !dateRange.endDate) return data;
    
    const start = new Date(dateRange.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);
    
    const daysCount = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
    const maxDays = Math.min(daysCount, 31); 

    for (let i = maxDays - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const completedCount = tasks.filter(t => t.completionDate && isSameDay(safeDate(t.completionDate), d)).length;
      data.push([d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), completedCount]);
    }
    return data;
  }, [tasks, dateRange]);

  // Dynamic Personal Attendance Tracker
  const attendanceData = useMemo(() => {
    const days = [];
    if (!dateRange.startDate || !dateRange.endDate) return { days, presentCount: 0, totalDays: 0 };
    
    const start = new Date(dateRange.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);

    const now = new Date();
    const evaluatedEnd = end > now ? now : end; 
    
    const daysCount = Math.max(0, Math.floor((evaluatedEnd - start) / (1000 * 60 * 60 * 24)) + 1);
    const employmentStartDate = user?.joiningDate || user?.createdAt;
    const joiningDate = employmentStartDate ? new Date(employmentStartDate) : null;
    joiningDate?.setHours(0, 0, 0, 0);

    let presentCount = 0;
    let totalDays = 0;
    
    for (let i = 0; i < daysCount; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const isNotEmployed = joiningDate && d < joiningDate;

      let isPresent = false;
      if (!isNotEmployed) {
        totalDays++;

        // 1. Filter tasks assigned exactly on this day
        const tasksOnDate = tasks.filter(task => {
          const taskDate = new Date(task.createdAt);
          taskDate.setHours(0, 0, 0, 0);
          return taskDate.getTime() === d.getTime();
        });

        // 2. Condition B: Default is Present if no tasks were assigned
        isPresent = true;

        if (tasksOnDate.length > 0) {
          // Condition A: Absent if any assigned task is incomplete/unreported
          const hasMissingReports = tasksOnDate.some(t => !['Completed', 'Pending Verification', 'Not Completed'].includes(t.status) && (t.progress || 0) === 0);
          if (hasMissingReports) {
            isPresent = false;
          }
        }

        // 3. Fallback: If they successfully submitted a report today
        const hasSubmittedReport = myReports.some(r => r.reportDate && r.status === 'Submitted' && isSameDay(safeDate(r.reportDate), d));
        if (hasSubmittedReport) {
          isPresent = true;
        }

        // 4. Manual Override by Admin
        if (user?.manualAttendanceStatus && user?.manualAttendanceDate === dateStr) {
          isPresent = user.manualAttendanceStatus === 'Present';
        }

        if (isPresent) presentCount++;
      }
      
      days.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
        isPresent,
        isNotEmployed: Boolean(isNotEmployed),
        isFuture: false // Last 7 days are always past or present
      });
    }
    return { days, presentCount, totalDays };
  }, [tasks, myReports, user, dateRange]);

  const totalPct = stats.totalTasks > 0;
  const pendingPct = totalPct ? ((stats.taskStats.pending / stats.totalTasks) * 100).toFixed(0) : 0;
  const completedPct = totalPct ? ((stats.taskStats.completed / stats.totalTasks) * 100).toFixed(0) : 0;
  const inProgressPct = totalPct ? (((stats.taskStats.inProgress || 0) / stats.totalTasks) * 100).toFixed(0) : 0;
  const performanceScore = totalPct ? Math.round((stats.taskStats.completed / stats.totalTasks) * 100) : 0;

  const donutData = [
    { name: 'Completed', value: filteredTasks.filter(t => t.status === 'Completed').length },
    { name: 'In Progress', value: filteredTasks.filter(t => t.status === 'In Progress').length },
    { name: 'Pending', value: filteredTasks.filter(t => t.status === 'Pending').length },
    { name: 'Not Completed', value: filteredTasks.filter(t => t.status === 'Not Completed').length },
    { name: 'Pending Verification', value: filteredTasks.filter(t => t.status === 'Pending Verification').length },
  ].filter(d => d.value > 0);
  const donutTotal = filteredTasks.length;
  const DONUT_COLORS = { 'Completed': '#10b981', 'In Progress': '#3b82f6', 'Pending': '#f97316', 'Not Completed': '#ef4444', 'Pending Verification': '#8E5FD0', 'No Tasks': '#e2e8f0' };

  if (isLoading) return <div className="p-8 text-center">Loading dashboard...</div>;

  // --- Employee Dashboard (Admin-style UI) ---
  return (
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>
      <AnnouncementWidget />

      {/* Welcome Bar — matches admin purple gradient */}
      <div className="mb-8 flex flex-col md:flex-row items-center justify-between gap-4 rounded-2xl px-8 py-8 text-white" style={{ background: 'linear-gradient(135deg, #48306A, #8E5FD0)' }}>
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-wide">Welcome Back, {user?.name?.split(' ')[0] || 'Employee'} !</h1>
          <p className="text-base mt-3 text-purple-200">Track Your Tasks, Performance And Daily Progress From One Place</p>
        </div>
        <div className="hidden md:block w-px self-stretch bg-white/20" />
        <div data-tour="employee-duration-filter">
          <DurationFilter filterType={filterType} setFilterType={setFilterType} dateRange={dateRange} setDateRange={setDateRange} />
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        <StatCard title="Total Tasks" value={stats?.totalTasks || 0} subtext="Selected Period" icon={ClipboardDocumentListIcon} />
        <StatCard title="Pending Tasks" value={stats?.taskStats?.pending || 0} subtext={`${pendingPct}%`} isWarning icon={ClockIcon} />
        <StatCard title="Completed" value={stats?.taskStats?.completed || 0} subtext={`${completedPct}%`} isSuccess icon={CheckCircleIcon} />
        <StatCard title="In Progress" value={stats?.taskStats?.inProgress || 0} subtext={`${inProgressPct}%`} isInfo icon={ShieldCheckIcon} />
        <StatCard title="Attendance" value={`${Math.round((attendanceData?.presentCount / (attendanceData?.totalDays || 1)) * 100) || 0}%`} subtext="Selected Period" isDanger icon={CalendarDaysIcon} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Personal Task Status Donut */}
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
          <h3 className="text-base font-bold text-slate-800 mb-1">Personal Task Overview</h3>
          <p className="text-xs text-slate-400 mb-4">Task status breakdown for selected period</p>
          <EmpDonutChart
            total={donutTotal}
            size={180}
            segments={donutData.map(d => ({ label: d.name, val: d.value, color: DONUT_COLORS[d.name] }))}
          />
        </div>

        {/* Task Completion Trend */}
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
          <h3 className="text-base font-bold text-slate-800 mb-2">Task Completion Trend</h3>
          <div className="h-52 -ml-4 -mb-2">
            <GoogleAreaChart data={_productivityTrend} colors={['#8E5FD0']} />
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div data-tour="employee-upcoming-deadlines" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-slate-800">Upcoming Deadlines</h3>
            <button onClick={() => onNavigate('my-tasks')} className="text-xs font-bold px-3 py-1 rounded-lg text-white transition" style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>View All</button>
          </div>
          <div className="space-y-3">
            {upcomingTasks?.map(task => {
              const target = safeDate(task.dueDate); target.setHours(0,0,0,0);
              const todayD = new Date(); todayD.setHours(0,0,0,0);
              const daysLeft = Math.round((target - todayD) / (1000 * 60 * 60 * 24));
              const isToday = daysLeft === 0;
              const isSoon = daysLeft > 0 && daysLeft <= 3;
              return (
                <div key={task._id} className="p-3 rounded-xl bg-purple-50 border border-purple-100 flex justify-between items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{task.title}</p>
                    <p className="text-[11px] text-slate-400">{new Date(task.dueDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border flex-shrink-0 ${isToday ? 'text-rose-600 bg-rose-50 border-rose-200' : isSoon ? 'text-orange-600 bg-orange-50 border-orange-200' : 'text-purple-600 bg-purple-50 border-purple-200'}`}>
                    {isToday ? 'Today' : `${daysLeft}d left`}
                  </span>
                </div>
              );
            })}
            {(!upcomingTasks || upcomingTasks.length === 0) && <p className="text-sm text-slate-400">No upcoming deadlines.</p>}
          </div>
        </div>
      </div>

      {/* Lower Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* My Active Tasks */}
        <div data-tour="employee-active-tasks" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-slate-800">My Active Tasks</h3>
            <button onClick={() => onNavigate('my-tasks')} className="text-xs font-bold px-3 py-1 rounded-lg text-white transition" style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>View All</button>
          </div>
          <div className="space-y-3 flex-1 overflow-y-auto pr-1">
            {stats?.activeTaskList?.length > 0 ? stats.activeTaskList.map(task => (
              <div key={task._id} className="p-3 border border-purple-100 rounded-xl flex items-center justify-between hover:bg-purple-50 transition">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="font-bold text-sm text-slate-800 truncate">{task.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{formatDueDate(new Date(task.dueDate))}</p>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0 ${task.priority === 'High' ? 'bg-red-100 text-red-700 border border-red-200' : task.priority === 'Medium' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
                  {task.priority || 'Medium'}
                </span>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <CheckCircleIcon className="h-10 w-10 text-emerald-400 mb-2" />
                <p className="font-semibold text-sm">All caught up!</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div data-tour="employee-recent-activity" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-slate-800">Recent Activity</h3>
            <button onClick={() => onNavigate('my-history')} className="text-xs font-bold px-3 py-1 rounded-lg text-white transition" style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>View All</button>
          </div>
          <div className="relative border-l-2 border-purple-100 ml-4 space-y-4">
            {stats?.recentActivityLog?.slice(0, 4).map((activity, i) => (
              <div key={i} className="relative pl-5">
                <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-white flex-shrink-0" style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }} />
                <p className="text-xs font-bold text-slate-800 leading-tight truncate">Task Update: {activity.title}</p>
                <p className="text-[10px] font-bold text-purple-400 mt-0.5">{safeDate(activity.updatedAt || activity.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
            {(!stats?.recentActivityLog || stats.recentActivityLog.length === 0) && <p className="text-xs text-slate-400 pl-5">No recent activities.</p>}
          </div>
        </div>

        {/* My Performance */}
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6 flex flex-col items-center justify-center text-center">
          <h3 className="text-base font-bold text-slate-800 mb-4 self-start">My Performance</h3>
          <div className="relative w-40 h-40 flex items-center justify-center mb-3 mx-auto">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f0fa" strokeWidth="12" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="url(#empPurpleGrad)" strokeWidth="12"
                strokeDasharray="251.2" strokeDashoffset={251.2 - (251.2 * performanceScore / 100)}
                strokeLinecap="round" />
              <defs>
                <linearGradient id="empPurpleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#48306A" />
                  <stop offset="100%" stopColor="#8E5FD0" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-2xl font-black text-slate-800 leading-none">{performanceScore}%</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Score</p>
            </div>
          </div>
          <span className={`text-[13px] font-bold px-3 py-1 rounded-full uppercase tracking-wider ${performanceScore >= 80 ? 'text-emerald-600 bg-emerald-50' : performanceScore >= 50 ? 'text-purple-600 bg-purple-50' : 'text-orange-600 bg-orange-50'}`}>
            {performanceScore >= 80 ? 'Excellent' : performanceScore >= 50 ? 'Good' : 'Needs Focus'}
          </span>
          <p className="text-xs text-slate-400 mt-2">Keep up the great work!</p>
        </div>
      </div>

      {/* Attendance Row */}
      <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-base font-bold text-slate-800">Personal Attendance Tracker</h3>
          <button onClick={() => onNavigate('attendance')} className="text-xs font-bold px-3 py-1 rounded-lg text-white transition" style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>View All</button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-purple-50 rounded-xl p-3 text-center border border-purple-100">
            <p className="text-lg font-black text-purple-600 leading-tight">{attendanceData?.presentCount || 0}<span className="text-sm font-bold text-purple-400">/{attendanceData?.totalDays || 0}</span></p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Present</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
            <p className="text-lg font-black text-slate-700 leading-tight">{(attendanceData?.presentCount || 0) * 8}<span className="text-sm font-bold text-slate-400">h</span></p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Hours</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 text-center border border-orange-100">
            <p className="text-lg font-black text-orange-500 leading-tight">0</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Leaves</p>
          </div>
        </div>

        {/* Day circles strip */}
        <div className="flex justify-between items-center w-full overflow-x-auto pb-1 gap-1">
          {attendanceData?.days?.map((day, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1.5 flex-shrink-0">
              <div className={`h-9 w-9 rounded-full border-2 flex items-center justify-center ${day.isNotEmployed ? 'border-slate-300 bg-slate-100' : day.isPresent ? 'border-purple-400 bg-purple-50' : 'border-slate-200 border-dashed'}`}>
                {day.isPresent && <CheckCircleIcon className="h-4.5 w-4.5 text-purple-500" />}
                {day.isNotEmployed && <span className="text-[8px] font-bold text-slate-500">N/A</span>}
              </div>
              <span className="text-[9px] font-bold text-slate-400 uppercase">{day.label}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export const AnalyticsDonutChart = ({ segments, total, size = 260 }) => {
  const [hovered, setHovered] = React.useState(null);
  const cx = size / 2, cy = size / 2;
  const r = 90, strokeW = 36, gapDeg = 6;
  const circ = 2 * Math.PI * r;
  const gapFrac = gapDeg / 360;
  let cumPct = 0;
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} onMouseLeave={() => setHovered(null)}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f0fa" strokeWidth={strokeW} />
          {segments.map(s => {
            const pct = s.val / (total || 1);
            const arcFrac = Math.max(pct - gapFrac, 0.01);
            const dash = arcFrac * circ;
            const dashOffset = -(cumPct * circ) + circ * 0.25;
            cumPct += pct;
            const isHov = hovered === s.label;
            return (
              <circle key={s.label} cx={cx} cy={cy} r={r} fill="none"
                stroke={s.color}
                strokeWidth={isHov ? strokeW + 6 : strokeW}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0px ${isHov ? 6 : 4}px ${isHov ? 10 : 6}px rgba(0,0,0,${isHov ? 0.25 : 0.15}))`, transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
                onMouseEnter={() => setHovered(s.label)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {hovered ? (
            <>
              <span className="text-xl font-extrabold text-slate-800 leading-none">{segments.find(s => s.label === hovered)?.val}</span>
              <span className="text-[10px] font-semibold text-slate-400 mt-0.5 text-center px-2 leading-tight">{hovered}</span>
            </>
          ) : (
            <>
              <span className="text-2xl font-extrabold text-slate-800 leading-none">{total}</span>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Total</span>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3 flex-1 w-full">
        {segments.map(s => {
          const pct = total > 0 ? ((s.val / total) * 100).toFixed(0) : 0;
          const isHov = hovered === s.label;
          return (
            <div key={s.label}
              className={`flex items-center justify-between rounded-xl px-2 py-1 transition-all cursor-pointer ${isHov ? 'bg-purple-50' : ''}`}
              onMouseEnter={() => setHovered(s.label)}
              onMouseLeave={() => setHovered(null)}
            >
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                <span className={`text-xs font-medium transition-colors ${isHov ? 'text-slate-800 font-bold' : 'text-slate-500'}`}>{s.label}</span>
              </div>
              <span className={`text-xs font-bold ${isHov ? 'text-slate-800' : 'text-slate-400'}`}>{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AnalyticsStatCard = ({ grade, count, accentColor }) => {
  const ACCENT = accentColor || '#8E5FD0';
  const GRADE_ICONS = {
    'Avg. Completion': ChartBarIcon,
    'Total Tasks': ClipboardDocumentListIcon,
    'In Progress': ArrowPathIcon,
    'In Verification': ShieldCheckIcon,
    'Completed': TrophyIcon,
    'Not Completed': ExclamationTriangleIcon,
    'Pending': ExclamationTriangleIcon,
  };
  const Icon = GRADE_ICONS[grade] || InformationCircleIcon;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-5 flex items-start gap-4 hover:shadow-md transition-shadow">
      <div className="flex-shrink-0 p-3 rounded-xl" style={{ backgroundColor: `${ACCENT}18`, color: ACCENT }}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">{grade}</p>
        <p className="text-4xl font-extrabold text-slate-800 leading-none">{count}</p>
        <div className="h-0.5 w-8 rounded-full mt-2" style={{ backgroundColor: ACCENT }} />
      </div>
    </div>
  );
};

export const Analytics = ({ user }) => {
  const [view, setView] = useState('my_stats');
  const [selectedUserId, setSelectedUserId] = useState('');

  useEffect(() => {
    if (user) {
      if (user.role === 'Admin' || user.role === 'Super Admin') {
        setView('org_stats');
      } else if (user.canViewTeam) {
        setView('team_stats');
      } else {
        setView('my_stats');
      }
      setSelectedUserId('');
    }
  }, [user?.role, user?.canViewTeam]);

  const { data: allTasks = [], isLoading: isLoadingAllTasks } = useGetAllTasksQuery(undefined, { pollingInterval: 30000 });
  const { data: allEmployees = [], isLoading: isLoadingEmployees } = useGetEmployeesQuery();
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  });

  const teamMemberIds = useMemo(() => {
    if (!allEmployees || !user?._id) return new Set();
    const subordinates = [];
    const getTeamLeadId = (emp) => emp.teamLead?._id ? String(emp.teamLead._id) : (emp.teamLead ? String(emp.teamLead) : null);
    const managerIdStr = String(user._id);
    const queue = allEmployees.filter(emp => getTeamLeadId(emp) === managerIdStr);
    const visited = new Set(queue.map(e => String(e._id)));
    while (queue.length > 0) {
      const currentEmployee = queue.shift();
      subordinates.push(currentEmployee);
      const directReports = allEmployees.filter(emp => getTeamLeadId(emp) === String(currentEmployee._id));
      for (const report of directReports) {
        if (!visited.has(String(report._id))) {
          visited.add(String(report._id));
          queue.push(report);
        }
      }
    }
    return new Set(subordinates.map(emp => String(emp._id)));
  }, [allEmployees, user]);

  const employeesForDropdown = useMemo(() => {
    if (!allEmployees) return [];
    if (user?.role === 'Admin' || user?.role === 'Super Admin') {
      return allEmployees.filter(emp => emp.dashboardAccess === 'Manager Dashboard' || emp.dashboardAccess === 'Employee Dashboard');
    } else if (user?.canViewTeam) {
      return allEmployees.filter(emp => teamMemberIds.has(String(emp._id)));
    }
    return [];
  }, [allEmployees, user, teamMemberIds]);

  const { performanceStats, title } = useMemo(() => {
    const stats = {
      totalTasks: 0,
      totalProgress: 0,
      averageCompletion: 0,
      tasksInVerification: 0,
      tasksInProgress: 0,
      pending: 0,
      inProgress: 0,
      pendingVerification: 0,
      completed: 0,
      notCompleted: 0,
    };
    let relevantTasks = [];
    let viewTitle = '';

    if (view === 'my_stats') {
      relevantTasks = allTasks.filter(task => {
        const id = task.assignedTo?._id || task.assignedTo;
        return id && String(id) === String(user?._id);
      });
      viewTitle = "My Performance Analytics";
    } else if (view === 'team_stats') {
      relevantTasks = allTasks.filter(task => {
        const id = task.assignedTo?._id || task.assignedTo;
        return id && teamMemberIds.has(String(id));
      });
      viewTitle = "Team Performance Analytics";
    } else if (view === 'org_stats') {
      relevantTasks = allTasks;
      viewTitle = "Organization Performance Analytics";
    } else if (view === 'user_stats' && selectedUserId) {
      relevantTasks = allTasks.filter(task => {
        const id = task.assignedTo?._id || task.assignedTo;
        return id && String(id) === String(selectedUserId);
      });
      const selectedUserObj = allEmployees.find(e => String(e._id) === String(selectedUserId));
      viewTitle = selectedUserObj ? `${selectedUserObj.name}'s Performance Analytics` : "User Performance Analytics";
    }

    let dateFilteredTasks = relevantTasks;

    if (dateRange.startDate && dateRange.endDate) {
      const start = new Date(dateRange.startDate);
      const end = new Date(dateRange.endDate);
      end.setHours(23, 59, 59, 999);
      dateFilteredTasks = relevantTasks.filter(task => {
        const assignedDate = new Date(task.createdAt);
        return assignedDate >= start && assignedDate <= end;
      });
    }

    const gradedTasks = dateFilteredTasks.filter(task => task.status === 'Completed' || task.status === 'Not Completed');
    stats.totalTasks = dateFilteredTasks.length;
    gradedTasks.forEach(task => {
      stats.totalProgress += task.progress || 0;
    });
    stats.averageCompletion = gradedTasks.length > 0 ? (stats.totalProgress / gradedTasks.length) : 0;
    stats.tasksInProgress = dateFilteredTasks.filter(t => t.status === 'In Progress').length;
    stats.tasksInVerification = dateFilteredTasks.filter(t => t.status === 'Pending Verification').length;

    dateFilteredTasks.forEach(task => {
      switch(task.status) {
        case 'Pending': stats.pending++; break;
        case 'In Progress': stats.inProgress++; break;
        case 'Pending Verification': stats.pendingVerification++; break;
        case 'Completed': stats.completed++; break;
        case 'Not Completed': stats.notCompleted++; break;
      }
    });

    return { performanceStats: stats, title: viewTitle };
  }, [allTasks, user, view, teamMemberIds, dateRange, selectedUserId, allEmployees]);

  const chartData = useMemo(() => {
    if (!performanceStats) return [];
    const { pending, inProgress, pendingVerification, completed, notCompleted } = performanceStats;
    return [
      { name: 'Pending', value: pending },
      { name: 'In Progress', value: inProgress },
      { name: 'Pending Verification', value: pendingVerification },
      { name: 'Completed', value: completed },
      { name: 'Not Completed', value: notCompleted },
    ].filter(item => item.value > 0);
  }, [performanceStats]);

  const GRADE_COLORS = {
    'Avg. Completion': '#10B981',
    'Total Tasks': '#3B82F6',
    'In Progress': '#F59E0B',
    'In Verification': '#8B5CF6',
    'Not Completed': '#f97316',
    'Completed': '#10B981', 'Moderate': '#3B82F6', 'Low': '#F59E0B', 'Pending': '#EF4444',
    'Pending Verification': '#8B5CF6',
  };
  const GRADE_ICONS = { Completed: TrophyIcon, Moderate: ShieldCheckIcon, Low: StarIcon, Pending: ExclamationTriangleIcon };

  if (isLoadingAllTasks || isLoadingEmployees) {
    return (
      <div className="min-h-full flex items-center justify-center" style={{ backgroundColor: '#DFCDFE' }}>
        <p className="text-slate-500 font-medium">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full p-6 lg:p-8" style={{ backgroundColor: '#DFCDFE' }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <div data-tour="analytics-intro" className="mb-2">
        <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Performance Analytics</h2>
        <div className="h-1 w-12 rounded-full mt-1 mb-3" style={{ background: 'linear-gradient(90deg,#48306A,#8E5FD0)' }} />
        <p className="text-slate-500 text-sm">An Overview Of Task Completion And Progress</p>
      </div>

      {/* ── Toolbar ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 my-6">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <svg className="h-4 w-4 text-slate-400 absolute top-1/2 left-3 -translate-y-1/2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" /></svg>
          <input type="text" placeholder="Search Anything..." className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-purple-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 shadow-sm" readOnly />
        </div>

        {/* View toggle */}
        <div className="flex items-center rounded-xl overflow-hidden border border-purple-200 bg-white shadow-sm">
          {(user?.role === 'Admin' || user?.role === 'Super Admin') && (
            <button
              onClick={() => { setView('org_stats'); setSelectedUserId(''); }}
              className="px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap"
              style={view === 'org_stats' ? { background: 'linear-gradient(135deg,#48306A,#8E5FD0)', color: '#fff' } : { color: '#48306A' }}
            >ORG</button>
          )}
          {user?.canViewTeam && user?.role !== 'Admin' && user?.role !== 'Super Admin' && (
            <button
              onClick={() => { setView('team_stats'); setSelectedUserId(''); }}
              className="px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap"
              style={view === 'team_stats' ? { background: 'linear-gradient(135deg,#48306A,#8E5FD0)', color: '#fff' } : { color: '#48306A' }}
            >Team</button>
          )}
          {user?.role !== 'Admin' && user?.role !== 'Super Admin' && (
            <button
              onClick={() => { setView('my_stats'); setSelectedUserId(''); }}
              className="px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap"
              style={view === 'my_stats' ? { background: 'linear-gradient(135deg,#48306A,#8E5FD0)', color: '#fff' } : { color: '#48306A' }}
            >My Stats</button>
          )}
        </div>

        {/* User dropdown */}
        {(user?.role === 'Admin' || user?.role === 'Super Admin' || user?.canViewTeam) && employeesForDropdown.length > 0 && (
          <select
            value={selectedUserId}
            onChange={e => {
              setSelectedUserId(e.target.value);
              setView(e.target.value ? 'user_stats' : (user?.role === 'Admin' || user?.role === 'Super Admin' ? 'org_stats' : 'team_stats'));
            }}
            className="text-sm border border-purple-200 rounded-xl px-4 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 shadow-sm font-semibold text-slate-700"
          >
            <option value="">All User</option>
            {employeesForDropdown.map(emp => (
              <option key={emp._id} value={emp._id}>{emp.name}</option>
            ))}
          </select>
        )}

        {/* Date pickers */}
        <div data-tour="analytics-date-range" className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-purple-200 rounded-xl px-3 py-2.5 shadow-sm">
            <CalendarIcon className="h-4 w-4 text-purple-400 flex-shrink-0" />
            <input
              type="date" value={dateRange.startDate}
              onChange={e => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="text-sm text-slate-600 outline-none bg-transparent w-32"
            />
          </div>
          <span className="text-slate-500 text-sm font-semibold">TO</span>
          <div className="flex items-center gap-1.5 bg-white border border-purple-200 rounded-xl px-3 py-2.5 shadow-sm">
            <CalendarIcon className="h-4 w-4 text-purple-400 flex-shrink-0" />
            <input
              type="date" value={dateRange.endDate}
              onChange={e => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="text-sm text-slate-600 outline-none bg-transparent w-32"
            />
          </div>
        </div>
      </div>

      {/* ── Stat Cards ──────────────────────────────────────────── */}
      <div data-tour="analytics-summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <AnalyticsStatCard grade="Avg. Completion" count={`${performanceStats.averageCompletion.toFixed(1)}%`} accentColor="#8E5FD0" />
        <AnalyticsStatCard grade="Total Tasks"     count={performanceStats.totalTasks}           accentColor="#3B82F6" />
        <AnalyticsStatCard grade="In Progress"     count={performanceStats.tasksInProgress}       accentColor="#10B981" />
        <AnalyticsStatCard grade="In Verification" count={performanceStats.tasksInVerification}   accentColor="#F59E0B" />
      </div>

      {/* ── Bottom Row ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-8">

        {/* Active Task Status */}
        <div data-tour="analytics-status-chart" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6 flex flex-col">
          <h3 className="text-lg font-extrabold text-slate-800 mb-5">Active Task Status</h3>
          {chartData.length > 0 ? (
            <AnalyticsDonutChart
              segments={chartData.map(d => ({ label: d.name, val: d.value, color: GRADE_COLORS[d.name] }))}
              total={performanceStats.totalTasks}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <ChartBarIcon className="h-10 w-10 mb-2 text-purple-200" />
              <p className="text-sm">No task data to display.</p>
            </div>
          )}
          <div className="pt-4 mt-4 border-t border-purple-100">
            <p className="text-sm font-semibold text-slate-500">Total Task</p>
            <p className="text-3xl font-extrabold text-slate-800">{performanceStats.totalTasks}</p>
            <div className="h-0.5 w-8 rounded-full mt-1" style={{ background: 'linear-gradient(90deg,#48306A,#8E5FD0)' }} />
          </div>
        </div>

        {/* Metric Definitions */}
        <div data-tour="analytics-metric-definitions" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6 flex flex-col">
          <h3 className="text-lg font-extrabold text-slate-800 mb-5">Metric Definitions</h3>
          <div className="space-y-0 divide-y divide-purple-50">
            {[
              {
                icon: ChartBarIcon,
                color: '#8E5FD0',
                title: 'Average Completion',
                desc: 'Average Final Progress Of All Graded Task In The Selected Data Range',
              },
              {
                icon: ClipboardDocumentListIcon,
                color: '#3B82F6',
                title: 'Total Task',
                desc: 'All Task Assign Within The Selected Range Time',
              },
              {
                icon: ArrowPathIcon,
                color: '#10B981',
                title: 'Inprogress',
                desc: 'Task Currently Being Worked On By Employee',
              },
              {
                icon: ShieldCheckIcon,
                color: '#F59E0B',
                title: 'In Verification',
                desc: 'Tasks Submitted By Employee And Awaiting Approval',
              },
            ].map(({ icon: Icon, color, title, desc }) => (
              <div key={title} className="flex items-start gap-4 py-4">
                <div className="flex-shrink-0 p-2.5 rounded-xl" style={{ backgroundColor: `${color}18`, color }}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-800">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export const MyTasks = () => {
  const { data: myTasks = [], isLoading } = useGetMyTasksQuery(undefined, { pollingInterval: 30000 });
  const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();
  const [viewingTask, setViewingTask] = useState(null);
  const [viewingTaskNumber, setViewingTaskNumber] = useState(null);
  const [activeTab, setActiveTab] = useState('Active');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'Medium', dueDate: '' });
  const currentUser = useSelector(selectCurrentUser);

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) { toast.error('Task title is required.'); return; }
    if (!newTask.dueDate) { toast.error('Due date is required.'); return; }
    try {
      await createTask({
        title: newTask.title.trim(),
        description: newTask.description.trim(),
        priority: newTask.priority,
        dueDate: newTask.dueDate,
        assignedTo: currentUser._id,
      }).unwrap();
      toast.success('Add on task added!');
      setNewTask({ title: '', description: '', priority: 'Medium', dueDate: '' });
      setShowAddTask(false);
    } catch (err) {
      toast.error(err.data?.message || 'Failed to create task.');
    }
  };

  useEffect(() => {
    // Set default date range to the current week
    const today = new Date();
    const firstDay = new Date(today.setDate(today.getDate() - today.getDay()));
    const lastDay = new Date(firstDay);
    lastDay.setDate(lastDay.getDate() + 6);

    setDateRange({
      startDate: firstDay.toISOString().split('T')[0],
      endDate: lastDay.toISOString().split('T')[0],
    });
  }, []);

  const { stats, tasksToShow } = useMemo(() => {
    let dateFilteredTasks = myTasks;
    if (dateRange.startDate && dateRange.endDate) {
      const start = new Date(dateRange.startDate);
      const end = new Date(dateRange.endDate);
      end.setHours(23, 59, 59, 999); // Include the whole end day

      dateFilteredTasks = myTasks.filter(task => {
        const assignedDate = new Date(task.createdAt);
        return assignedDate >= start && assignedDate <= end;
      });
    }

    // Use UTC dates for reliable, timezone-agnostic comparison to prevent bugs
    const now = new Date();
    const todayUTCStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    // A task is overdue only if its due date has passed, its progress is less than 100%,
    // AND it is still an active task (not Completed, Not Completed, or Pending Verification).
    const overdue = dateFilteredTasks.filter(t => t.progress < 100 && ['Pending', 'In Progress'].includes(t.status) && t.dueDate && new Date(t.dueDate) < todayUTCStart);
    // Active tasks are those not yet graded and not in the overdue list.
    const activeAndNotOverdue = dateFilteredTasks.filter(t => !['Completed', 'Not Completed', 'Pending Verification'].includes(t.status) && !overdue.some(ot => ot._id === t._id));
    const completed = dateFilteredTasks.filter(t => ['Completed', 'Not Completed'].includes(t.status));
    
    const stats = {
      active: activeAndNotOverdue.length,
      overdue: overdue.length,
      completed: completed.length,
    };

    let tasks = [];
    if (activeTab === 'Active') {
      tasks = activeAndNotOverdue;
    } else if (activeTab === 'Completed') {
      tasks = completed; 
    } else { // 'All' tab
      tasks = dateFilteredTasks;
    }

    return { stats, tasksToShow: tasks };
  }, [myTasks, activeTab, dateRange]);

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading tasks...</div>;

  const statusStyles = {
    'Pending': 'bg-amber-50 text-amber-700 border border-amber-200',
    'In Progress': 'bg-blue-50 text-blue-700 border border-blue-200',
    'Completed': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    'Pending Verification': 'bg-purple-50 text-purple-700 border border-purple-200',
    'Not Completed': 'bg-orange-50 text-orange-700 border border-orange-200',
  };
  const priorityColors = { High: '#ef4444', Medium: '#f59e0b', Low: '#10b981' };

  return (
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>

      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 uppercase tracking-wide">My Tasks</h1>
          <p className="text-sm text-slate-500 mt-1">Stay on top of your assigned tasks and deadlines</p>
        </div>
        <button
          data-tour="employee-add-on-task"
          onClick={() => setShowAddTask(true)}
          className="flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl text-white shadow-sm transition text-sm whitespace-nowrap flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#0f766e,#14b8a6)' }}>
          <PlusIcon className="h-4 w-4" />
          Add On Task
        </button>
      </div>

      {/* Add Extra Task Modal */}
      {showAddTask && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-purple-100 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 flex items-center gap-3"
              style={{ background: 'linear-gradient(135deg,#0f766e,#14b8a6)' }}>
              <PlusIcon className="h-5 w-5 text-white" />
              <h3 className="text-base font-bold text-white">Add On Task</h3>
              <button onClick={() => setShowAddTask(false)} className="ml-auto text-white/70 hover:text-white transition">
                <XCircleIcon className="h-5 w-5" />
              </button>
            </div>
            {/* Body */}
            <div className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Task Title <span className="text-red-500">*</span></label>
                <input
                  data-tour="employee-add-task-title"
                  type="text"
                  placeholder="What do you need to do?"
                  value={newTask.title}
                  onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                  className="w-full text-sm border border-purple-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-teal-300 outline-none bg-slate-50"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Description <span className="font-normal normal-case">(optional)</span></label>
                <textarea
                  data-tour="employee-add-task-description"
                  placeholder="Describe the task..."
                  value={newTask.description}
                  onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
                  rows={3}
                  className="w-full text-sm border border-purple-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-teal-300 outline-none bg-slate-50 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Priority</label>
                  <select
                    data-tour="employee-add-task-priority"
                    value={newTask.priority}
                    onChange={e => setNewTask(p => ({ ...p, priority: e.target.value }))}
                    className="w-full text-sm border border-purple-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-teal-300 outline-none bg-slate-50">
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Due Date <span className="text-red-500">*</span></label>
                  <input
                    data-tour="employee-add-task-due-date"
                    type="date"
                    value={newTask.dueDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))}
                    className="w-full text-sm border border-purple-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-teal-300 outline-none bg-slate-50"
                  />
                </div>
              </div>
              <div className="bg-teal-50 border border-teal-100 rounded-xl px-4 py-3">
                <p className="text-xs text-teal-700 font-medium">This task will be assigned to yourself and visible to your admin and manager for approval when completed.</p>
              </div>
            </div>
            {/* Footer */}
            <div className="px-6 pb-6 flex justify-end gap-3">
              <button data-tour="employee-add-task-cancel" onClick={() => setShowAddTask(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 bg-white border border-purple-200 rounded-xl hover:bg-slate-50 transition">
                Cancel
              </button>
              <button data-tour="employee-add-task-submit" onClick={handleCreateTask} disabled={isCreating}
                className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white rounded-xl disabled:opacity-50 transition"
                style={{ background: 'linear-gradient(135deg,#0f766e,#14b8a6)' }}>
                {isCreating ? <ArrowPathIcon className="animate-spin h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
                Add Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div data-tour="employee-task-summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {/* Active Tasks — blue pastel */}
        <div className="flex items-center gap-4 bg-white rounded-2xl border border-blue-100 p-5 shadow-sm">
          <div className="rounded-xl p-2.5 bg-blue-50 flex-shrink-0">
            <ClipboardDocumentListIcon className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Active Tasks</p>
            <p className="text-4xl font-extrabold text-blue-600 mt-1">{stats.active}</p>
          </div>
        </div>
        {/* Overdue Tasks — red pastel */}
        <div className="flex items-center gap-4 bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
          <div className="rounded-xl p-2.5 bg-red-50 flex-shrink-0">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Overdue Tasks</p>
            <p className="text-4xl font-extrabold text-red-500 mt-1">{stats.overdue}</p>
          </div>
        </div>
        {/* Completed Tasks — green pastel */}
        <div className="flex items-center gap-4 bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <div className="rounded-xl p-2.5 bg-emerald-50 flex-shrink-0">
            <CheckCircleIcon className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Completed Tasks</p>
            <p className="text-4xl font-extrabold text-emerald-600 mt-1">{stats.completed}</p>
          </div>
        </div>
      </div>

      {/* Task Table Card */}
      <div className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden">
        <div data-tour="employee-task-filters" className="px-6 py-4 border-b border-purple-50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center bg-purple-50 rounded-xl p-1 gap-1">
            {['All', 'Active', 'Completed'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === tab ? 'text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                style={activeTab === tab ? { background: 'linear-gradient(135deg,#48306A,#8E5FD0)' } : {}}>
                {tab}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 border border-purple-200 rounded-xl px-3 py-2 bg-white">
              <CalendarIcon className="h-4 w-4 text-purple-400 flex-shrink-0" />
              <input type="date" value={dateRange.startDate}
                onChange={e => setDateRange(p => ({ ...p, startDate: e.target.value }))}
                className="text-xs font-semibold text-slate-600 bg-transparent outline-none" />
              <span className="text-slate-300 font-bold">-</span>
              <input type="date" value={dateRange.endDate}
                onChange={e => setDateRange(p => ({ ...p, endDate: e.target.value }))}
                className="text-xs font-semibold text-slate-600 bg-transparent outline-none" />
            </div>
            <p className="text-xs text-slate-400 font-semibold whitespace-nowrap">{tasksToShow.length} task{tasksToShow.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        <div data-tour="employee-task-list" className="divide-y divide-purple-50">
          {tasksToShow.length > 0 ? tasksToShow.map((task, index) => {
            const now = new Date();
            const todayUTCStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
            const isOverdue = !['Completed', 'Not Completed', 'Pending Verification'].includes(task.status) && task.dueDate && new Date(task.dueDate) < todayUTCStart;
            return (
              <div key={task._id} className="px-6 py-4 hover:bg-purple-50/50 transition flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: priorityColors[task.priority] || '#94a3b8' }} title={`${task.priority} Priority`} />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">{task.title}</p>
                    <span className={`text-[10px] font-bold ${isOverdue ? 'text-rose-600' : 'text-slate-400'}`}>
                      Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
                      {isOverdue && ' · Overdue'}
                    </span>
                    {/* Approved / Rejected by */}
                    {['Completed', 'Not Completed'].includes(task.status) && (() => {
                      const approver = task.approvedBy;
                      const fallback = task.comments?.find(c =>
                        c.text?.startsWith('Approval comment:') ||
                        c.text?.startsWith("Task graded as 'Not Completed'")
                      )?.author?.name;
                      const name = approver?.name || fallback;
                      if (!name) return null;
                      return (
                        <p className={`text-[10px] font-semibold mt-0.5 ${task.status === 'Completed' ? 'text-emerald-600' : 'text-red-500'}`}>
                          {task.status === 'Completed' ? '✓ Approved' : '✗ Rejected'} by {name}
                          {approver?.role && <span className="font-normal text-slate-400"> ({approver.role})</span>}
                        </p>
                      );
                    })()}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${statusStyles[task.status] || ''}`}>
                    {task.status}
                  </span>
                  <button onClick={() => { setViewingTask(task); setViewingTaskNumber(index + 1); }}
                    className="text-xs font-bold px-3 py-1.5 rounded-lg text-white transition"
                    style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                    Details
                  </button>
                </div>
              </div>
            );
          }) : (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <ClipboardDocumentListIcon className="h-12 w-12 text-purple-200 mb-3" />
              <p className="font-bold text-slate-500">No {activeTab.toLowerCase()} tasks.</p>
              <p className="text-sm mt-1">Tasks assigned to you will appear here.</p>
            </div>
          )}
        </div>
      </div>

      <TaskDetailsModal
        isOpen={!!viewingTask}
        onClose={() => setViewingTask(null)}
        task={viewingTask}
        taskNumber={viewingTaskNumber}
      />
    </div>
  );
};

const statusConfig = {
  'Completed':            { label: 'Approved',          bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  'Not Completed':        { label: 'Rejected',          bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-200',     dot: 'bg-red-500' },
  'Pending Verification': { label: 'Awaiting Approval', bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   dot: 'bg-amber-400' },
  'In Progress':          { label: 'In Progress',       bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    dot: 'bg-blue-500' },
  'Pending':              { label: 'Pending',           bg: 'bg-slate-50',   text: 'text-slate-500',   border: 'border-slate-200',   dot: 'bg-slate-400' },
};

export const MyReportHistory = ({ employeeId }) => {
  const { data: reports = [], isLoading } = useGetAllMyReportsQuery(employeeId);
  const [expandedId, setExpandedId] = useState(null);
  const [viewingTask, setViewingTask] = useState(null);
  const [viewingTaskNumber, setViewingTaskNumber] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [filterType, setFilterType] = useState('month');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  // Set default to current month
  useEffect(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setDateRange({
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
    });
  }, []);

  // Update date range when filterType changes
  useEffect(() => {
    if (filterType === 'week') {
      const now = new Date();
      const day = now.getDay();
      const start = new Date(now); start.setDate(now.getDate() - day);
      const end = new Date(start); end.setDate(start.getDate() + 6);
      setDateRange({ startDate: start.toISOString().split('T')[0], endDate: end.toISOString().split('T')[0] });
    } else if (filterType === 'month') {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setDateRange({ startDate: start.toISOString().split('T')[0], endDate: end.toISOString().split('T')[0] });
    }
  }, [filterType]);

  const filteredReports = useMemo(() => {
    if (!dateRange.startDate || !dateRange.endDate) return reports;
    const start = new Date(dateRange.startDate);
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);
    return reports.filter(r => {
      const d = new Date(r.reportDate);
      return d >= start && d <= end;
    });
  }, [reports, dateRange]);

  const renderScreenshots = (update) => {
    const urls = update.screenshotUrls?.length ? update.screenshotUrls
      : update.screenshotUrl ? [update.screenshotUrl] : [];
    if (!urls.length) return null;
    return (
      <div className="px-4 py-3 border-t border-purple-100">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Screenshots ({urls.length})</p>
        <div className="flex flex-wrap gap-2">
          {urls.map((url, idx) => (
            <button key={idx} onClick={() => setLightboxUrl(url)}
              className="flex-shrink-0 h-20 w-20 rounded-xl overflow-hidden border border-purple-100 hover:ring-2 hover:ring-purple-400 transition focus:outline-none">
              <img src={url} alt={`screenshot-${idx+1}`} className="w-full h-full object-cover"/>
            </button>
          ))}
        </div>
      </div>
    );
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading report history...</div>;

  return (
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>

      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 data-tour="report-history-intro" className="text-2xl font-extrabold text-slate-800 uppercase tracking-wide">My Report History</h1>
          <p className="text-sm text-slate-500 mt-1">Click on a date card to view tasks for that day</p>
        </div>
        <div data-tour="report-history-filter">
          <DurationFilter filterType={filterType} setFilterType={setFilterType} dateRange={dateRange} setDateRange={setDateRange} variant="theme" />
        </div>
      </div>

      {/* Report accordion list */}
      <div className="space-y-3 pb-8">
        {filteredReports.length > 0 ? filteredReports.map(report => {
          let taskUpdates = [];
          let reportNote = '';
          try {
            const data = JSON.parse(report.content);
            taskUpdates = data.taskUpdates || [];
            reportNote = data.reportNote || '';
          } catch { /* ignore */ }

          const isOpen = expandedId === report._id;
          const taskCount = taskUpdates.length;

          return (
            <div key={report._id} className="bg-white rounded-2xl border border-purple-100 shadow-sm overflow-hidden">

              {/* ── Date card (always visible, clickable) ── */}
              <button
                data-tour="report-history-date-card"
                onClick={() => setExpandedId(isOpen ? null : report._id)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-purple-50/50 transition group"
              >
                <div className="flex items-center gap-4">
                  {/* Calendar icon block */}
                  <div className="flex-shrink-0 h-11 w-11 rounded-xl flex flex-col items-center justify-center border border-purple-100"
                    style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                    <span className="text-[10px] font-bold text-purple-200 uppercase leading-none">
                      {new Date(report.reportDate).toLocaleDateString('en-US', { month: 'short' })}
                    </span>
                    <span className="text-lg font-extrabold text-white leading-tight">
                      {new Date(report.reportDate).getUTCDate()}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-slate-800 text-sm">
                      {new Date(report.reportDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {taskCount} task{taskCount !== 1 ? 's' : ''} reported
                      {reportNote ? ' · has notes' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    report.status === 'Submitted'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {report.status}
                  </span>
                  <ChevronDownIcon className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* ── Expanded task content ── */}
              {isOpen && (
                <div className="border-t border-purple-100 px-6 py-4 space-y-3 bg-slate-50/40">

                  {/* Notes */}
                  {reportNote && (
                    <div className="bg-purple-50 border border-purple-100 rounded-xl px-4 py-3">
                      <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-wider mb-1">My Notes</h4>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{reportNote}</p>
                    </div>
                  )}

                  {/* Task cards */}
                  {taskUpdates.map((update, i) => {
                    const task = update.taskId;
                    const isCompleted = task?.status === 'Completed';
                    const isNotCompleted = task?.status === 'Not Completed';
                    const isPendingVerification = task?.status === 'Pending Verification';
                    const isFinalized = isCompleted || isNotCompleted;
                    const sc = task?.status ? (statusConfig[task.status] || statusConfig['Pending']) : null;

                    return (
                      <div key={i} data-tour="report-history-task-card" className="bg-white border border-purple-100 rounded-xl overflow-hidden">
                        {/* Task header */}
                        <div className="flex justify-between items-center px-4 py-2.5 bg-purple-50 border-b border-purple-100 gap-2">
                          <p className="font-bold text-slate-800 text-sm truncate">
                            Task {i + 1}: {task?.title || 'Unknown Task'}
                          </p>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {sc && (
                              <span data-tour="report-history-task-status" className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${sc.bg} ${sc.text} ${sc.border}`}>
                                <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${sc.dot}`} />
                                {sc.label}
                              </span>
                            )}
                            {update.timeSpent !== undefined && update.timeSpent !== '' && (
                              <span data-tour="report-history-task-time" className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700 whitespace-nowrap">
                                <ClockIcon className="h-3 w-3 text-orange-600" aria-hidden="true" />
                                {update.timeSpent} {Number(update.timeSpent) === 1 ? 'hr' : 'hrs'}
                              </span>
                            )}
                            {task && (
                              <button
                                data-tour="report-history-task-details"
                                onClick={() => { setViewingTask(task); setViewingTaskNumber(i + 1); }}
                                className="text-xs font-bold px-3 py-1 rounded-lg text-white transition"
                                style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}
                              >
                                Details
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Description */}
                        {update.note ? (
                          <div data-tour="report-history-task-description">
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap px-4 py-3">{update.note}</p>
                          </div>
                        ) : (
                          <p data-tour="report-history-task-description" className="text-xs text-slate-400 italic px-4 py-3">No description submitted for this task.</p>
                        )}
                        {update.link && (
                          <div className="px-4 pb-3">
                            <a href={update.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-[10px] font-bold text-purple-700 shadow-sm transition hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-purple-300">
                              <LinkIcon className="h-3 w-3" aria-hidden="true" />
                              Open Link
                            </a>
                          </div>
                        )}
                        {renderScreenshots(update)}

                        {/* Approval / Rejection info */}
                        {isFinalized && (
                          <div className={`flex items-center justify-between px-4 py-2.5 border-t ${isCompleted ? 'border-emerald-100 bg-emerald-50/60' : 'border-red-100 bg-red-50/60'}`}>
                            <div className="flex items-center gap-2">
                              {isCompleted
                                ? <CheckCircleIcon className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                                : <XCircleIcon className="h-4 w-4 text-red-500 flex-shrink-0" />}
                              <span className={`text-xs font-bold ${isCompleted ? 'text-emerald-700' : 'text-red-700'}`}>
                                {isCompleted ? 'Approved' : 'Rejected'}
                                {task?.approvedBy?.name ? (
                                  <span className="font-normal text-slate-500"> by {task.approvedBy.name}
                                    {task.approvedBy.role && <span className="text-slate-400"> ({task.approvedBy.role})</span>}
                                  </span>
                                ) : task?.assignedBy?.name ? (
                                  <span className="font-normal text-slate-500"> by {task.assignedBy.name}</span>
                                ) : null}
                              </span>
                            </div>
                            {isCompleted && task?.progress !== undefined && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                                {task.progress}% · {task.completionCategory || 'Completed'}
                              </span>
                            )}
                            {isNotCompleted && task?.rejectionReason && (
                              <span className="text-xs text-red-600 italic max-w-[200px] truncate" title={task.rejectionReason}>
                                "{task.rejectionReason}"
                              </span>
                            )}
                          </div>
                        )}

                        {isPendingVerification && (
                          <div className="flex items-center gap-2 px-4 py-2.5 border-t border-amber-100 bg-amber-50/60">
                            <ClockIcon className="h-4 w-4 text-amber-500 flex-shrink-0" />
                            <span className="text-xs font-semibold text-amber-700">Waiting for admin/manager approval</span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {taskUpdates.length === 0 && !reportNote && (
                    <p className="text-sm text-slate-400 italic text-center py-4">No content in this report.</p>
                  )}
                </div>
              )}
            </div>
          );
        }) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-purple-100 shadow-sm text-slate-400">
            <ArchiveBoxIcon className="h-12 w-12 text-purple-200 mb-3" />
            <p className="font-bold text-slate-500 text-base">No Reports Found</p>
            <p className="text-sm mt-1">{reports.length > 0 ? 'No reports match the selected date range.' : 'You have not submitted any reports yet.'}</p>
          </div>
        )}
      </div>

      <TaskDetailsModal isOpen={!!viewingTask} onClose={() => setViewingTask(null)} task={viewingTask} taskNumber={viewingTaskNumber} />

      {/* Lightbox */}
      {lightboxUrl && (
        <div className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}>
          <div className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center"
            onClick={e => e.stopPropagation()}>
            <img src={lightboxUrl} alt="Screenshot" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain"/>
            <button onClick={() => setLightboxUrl(null)}
              className="absolute -top-4 -right-4 h-9 w-9 rounded-full bg-white flex items-center justify-center shadow-lg hover:bg-slate-100 transition">
              <XMarkIcon className="h-5 w-5 text-slate-700"/>
            </button>
            <a href={lightboxUrl} target="_blank" rel="noreferrer"
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs font-bold text-white bg-black/50 rounded-full px-4 py-1.5 hover:bg-black/70 transition">
              Open full size
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export const TeamInformation = ({ seniorId }) => {
  const { data: allEmployees, isLoading: isLoadingEmployees } = useGetEmployeesQuery();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const teamMembers = useMemo(() => {
    if (!allEmployees || !seniorId) return [];

    const getAllSubordinates = (managerId, employees) => {
      const subordinates = [];
      const getTeamLeadId = (emp) => emp.teamLead?._id ? String(emp.teamLead._id) : (emp.teamLead ? String(emp.teamLead) : null);
      const managerIdStr = String(managerId);
      const queue = employees.filter(emp => getTeamLeadId(emp) === managerIdStr);
      const visited = new Set(queue.map(e => String(e._id)));

      while (queue.length > 0) {
        const currentEmployee = queue.shift();
        subordinates.push(currentEmployee);

        const directReports = employees.filter(emp => getTeamLeadId(emp) === String(currentEmployee._id));
        for (const report of directReports) {
          if (!visited.has(String(report._id))) {
            visited.add(String(report._id));
            queue.push(report);
          }
        }
      }
      return subordinates;
    };

    return getAllSubordinates(seniorId, allEmployees);
  }, [allEmployees, seniorId]);

  useEffect(() => {
    if (teamMembers.length > 0 && !selectedEmployee) {
      setSelectedEmployee(teamMembers[0]);
    } else if (teamMembers.length === 0) {
      setSelectedEmployee(null);
    }
  }, [teamMembers, selectedEmployee]);

  const filteredTeamMembers = useMemo(() => {
    if (!searchTerm) return teamMembers;
    return teamMembers.filter(emp =>
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [teamMembers, searchTerm]);

  if (isLoadingEmployees) {
    return <div className="p-8 text-center">Loading team information...</div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 h-full flex flex-col bg-slate-50/50 font-manrope">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Team Information</h1>
        <p className="text-slate-500 mt-2">View details and attendance for your team members.</p>
      </div>
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-6 md:gap-8">
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 shadow-lg flex flex-col">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-800">Team Members ({teamMembers.length})</h2>
            <input type="text" placeholder="Search team..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="mt-3 w-full text-sm border-slate-300 rounded-lg p-2 focus:ring-blue-500" />
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {filteredTeamMembers.map(employee => (
              <button key={employee._id} onClick={() => setSelectedEmployee(employee)} className={`w-full text-left p-3 my-1 rounded-lg transition-all flex items-center gap-3 ${selectedEmployee?._id === employee._id ? 'bg-blue-100' : 'hover:bg-slate-100'}`}>
                <img src={employee.profilePicture || `https://ui-avatars.com/api/?name=${employee.name}&background=random`} alt={employee.name} className="h-10 w-10 rounded-full object-cover" />
                <div>
                  <p className={`font-semibold ${selectedEmployee?._id === employee._id ? 'text-blue-800' : 'text-slate-800'}`}>{employee.name}</p>
                  <p className="text-xs text-slate-500">{employee.role}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="xl:col-span-3">
          {selectedEmployee ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6">
              <div className="flex items-center gap-4 mb-6 pb-6 border-b">
                <img src={selectedEmployee.profilePicture || `https://ui-avatars.com/api/?name=${selectedEmployee.name}&background=random`} alt={selectedEmployee.name} className="h-20 w-20 rounded-full object-cover" />
                <div>
                  <h3 className="text-2xl font-bold text-slate-800">{selectedEmployee.name}</h3>
                  <p className="text-slate-500">{selectedEmployee.role} &middot; {selectedEmployee.department}</p>
                  <p className="text-sm text-slate-400 font-mono">{selectedEmployee.employeeId}</p>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Attendance Calendar</h3>
              <AttendanceCalendar employeeId={selectedEmployee._id} employee={selectedEmployee} />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 bg-white rounded-2xl border-2 border-dashed p-8">
              <UserGroupIcon className="h-16 w-16 text-slate-400 mb-4" />
              <p className="font-semibold">No Team Members Found</p>
              <p className="text-sm">You do not have any team members assigned to you.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const MyDailyReport = ({ employeeId }) => {
  const { data: assignedTasks = [], isLoading: isLoadingTasks } = useGetMyTasksQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: todaysReport, isLoading: isLoadingReport } = useGetTodaysReportQuery(employeeId);
  const [updateTodaysReport, { isLoading: isUpdating }] = useUpdateTodaysReportMutation();
  const [uploadScreenshot] = useUploadScreenshotMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [requestingTaskId, setRequestingTaskId] = useState(null);
  const [completionConfirmTasks, setCompletionConfirmTasks] = useState(null);
  const [taskNotes, setTaskNotes] = useState({});
  const [taskTimeSpent, setTaskTimeSpent] = useState({});
  const [taskLinks, setTaskLinks] = useState({});
  const [taskLinkFields, setTaskLinkFields] = useState(new Set());
  const [taskScreenshots, setTaskScreenshots] = useState({}); // { taskId: File[] }
  const [taskScreenshotUrls, setTaskScreenshotUrls] = useState({}); // { taskId: string[] }
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  const [selectedTasks, setSelectedTasks] = useState(new Set());
  const [reportNote, setReportNote] = useState('');
  const currentUser = useSelector(selectCurrentUser);
  const requiresScreenshot = currentUser?.requiresScreenshot || false;
  
  const isReadOnly = useMemo(() => {
    const now = new Date();
    const isPastCutoff = now.getHours() >= 21; // 9:00 PM
    const isSubmitted = todaysReport?.status === 'Submitted';
    return isPastCutoff || isSubmitted;
  }, [todaysReport]);

  const isTaskReadOnly = (task) => {
    // A task is read-only if the main report is read-only.
    // We allow editing rejected tasks (which are In Progress) so the employee can correct them.
    return isReadOnly;
  };

  useEffect(() => {
    // Initialize or update progress state when tasks or the report status changes
    const initialNotes = {};
    const initialTimeSpent = {};
    const initialLinks = {};
    const initialLinkFields = new Set();
    const initialSelected = new Set();
    if (todaysReport?.status === 'Submitted') {
      try {
        const content = JSON.parse(todaysReport.content);
        if (content.taskUpdates) {
          const urls = {};
          content.taskUpdates.forEach(update => {
            initialNotes[update.taskId] = update.note || '';
            initialTimeSpent[update.taskId] = update.timeSpent ?? '';
            initialLinks[update.taskId] = update.link || '';
            if (update.link) initialLinkFields.add(update.taskId);
            initialSelected.add(update.taskId);
            if (update.screenshotUrls?.length) urls[update.taskId] = update.screenshotUrls;
            else if (update.screenshotUrl) urls[update.taskId] = [update.screenshotUrl]; // backward compat
          });
          setTaskScreenshotUrls(urls);
        }
        if (content.reportNote) setReportNote(content.reportNote);
      } catch { /* ignore */ }
    } else {
      // If not submitted or reopened, initialize empty notes, nothing pre-selected
      assignedTasks.forEach(task => {
        initialNotes[task._id] = '';
        initialTimeSpent[task._id] = '';
        initialLinks[task._id] = '';
      });
    } 
    setTaskNotes(initialNotes);
    setTaskTimeSpent(initialTimeSpent);
    setTaskLinks(initialLinks);
    setTaskLinkFields(initialLinkFields);
    setSelectedTasks(initialSelected);
  }, [assignedTasks, todaysReport]);

  const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length;

  const handleRequestCompletion = async (task) => {
    setRequestingTaskId(task._id);
    try {
      await updateTask({ id: task._id, status: 'Pending Verification' }).unwrap();
      toast.success(`Completion request sent for "${task.title}". Awaiting approval.`);
      // Deselect the task since it's now pending verification
      setSelectedTasks(prev => { const next = new Set(prev); next.delete(task._id); return next; });
    } catch (err) {
      toast.error(err.data?.message || 'Failed to send completion request.');
    } finally {
      setRequestingTaskId(null);
    }
  };

  const handleRequestCompletionForSelected = async () => {
    const tasksToRequest = tasksToDisplay.filter(t => selectedTasks.has(t._id));
    if (tasksToRequest.length === 0) {
      toast.error('Please select at least one task to request completion for.');
      return;
    }
    for (const task of tasksToRequest) {
      await handleRequestCompletion(task);
    }
  };

  const toggleTaskSelection = (taskId) => {
    setSelectedTasks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const handleSubmit = async () => {
    const tasksToSubmit = tasksToDisplay.filter(t => selectedTasks.has(t._id));

    if (tasksToDisplay.length > 0 && tasksToSubmit.length === 0) {
      toast.error('Please select at least one task to report on.');
      return;
    }

    for (const task of tasksToSubmit) {
      const note = taskNotes[task._id] || '';
      if (!note.trim()) {
        toast.error(`Please fill in the task description for "${task.title}".`);
        return;
      }
      if (countWords(note) < 10) {
        toast.error(`The description for "${task.title}" must be at least 10 words.`);
        return;
      }
      const timeSpent = Number(taskTimeSpent[task._id]);
      if (!Number.isFinite(timeSpent) || timeSpent <= 0) {
        toast.error(`Please enter time spent on "${task.title}" in hours.`);
        return;
      }
      const link = (taskLinks[task._id] || '').trim();
      if (link) {
        try {
          const parsedLink = new URL(link);
          if (!['http:', 'https:'].includes(parsedLink.protocol)) throw new Error('Unsupported URL protocol');
        } catch {
          toast.error(`Please enter a valid link for "${task.title}".`);
          return;
        }
      }
      // Screenshot is optional — no validation needed

    }

    // Upload any pending screenshots to Cloudinary
    const finalUrls = {};
    Object.entries(taskScreenshotUrls).forEach(([id, arr]) => { finalUrls[id] = [...(arr || [])]; });

    for (const task of tasksToSubmit) {
      const files = taskScreenshots[task._id] || [];
      for (const file of files) {
        setUploadingTaskId(task._id);
        try {
          const fd = new FormData();
          fd.append('screenshot', file);
          const result = await uploadScreenshot(fd).unwrap();
          if (!finalUrls[task._id]) finalUrls[task._id] = [];
          finalUrls[task._id].push(result.url);
        } catch {
          toast.error(`Failed to upload a screenshot for "${task.title}". Please try again.`);
          setUploadingTaskId(null);
          return;
        }
      }
    }
    setUploadingTaskId(null);
    setTaskScreenshotUrls(finalUrls);

    const taskUpdates = tasksToSubmit.map(task => ({
      taskId: task._id,
      completion: task.progress || 0,
      note: taskNotes[task._id] || '',
      timeSpent: Number(taskTimeSpent[task._id]),
      ...(taskLinks[task._id]?.trim() ? { link: taskLinks[task._id].trim() } : {}),
      ...(finalUrls[task._id]?.length ? { screenshotUrls: finalUrls[task._id] } : {}),
    }));

    if (taskUpdates.length === 0 && !reportNote.trim()) {
      toast.info('Submitting attendance for today.', { icon: '👍' });
    }

    try {
      await updateTodaysReport({
        employeeId: employeeId,
        content: JSON.stringify({ taskUpdates, reportNote: reportNote.trim() }),
        status: 'Submitted',
      }).unwrap();
      toast.success('Progress submitted successfully!');
    } catch (err) {
      toast.error(err.data?.message || "Error in submitting today's report");
    }
  };

  const tasksToDisplay = useMemo(() => {
    const now = new Date();
    // Use UTC for consistent date comparison with the server.
    const todayUTCStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    return assignedTasks.filter(task => {
      const dueDate = task.dueDate ? new Date(task.dueDate) : null;
      const isNotFinalized = !['Completed', 'Not Completed', 'Pending Verification'].includes(task.status);
      const isNotPastDue = !dueDate || dueDate >= todayUTCStart;
      return isNotFinalized && isNotPastDue;
    });
  }, [assignedTasks]);

  if (isLoadingTasks || isLoadingReport) {
    return <div className="p-8 text-center text-slate-500">Loading Report...</div>;
  }

  return (
    <>
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>

      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 data-tour="daily-report-intro" className="text-2xl font-extrabold text-slate-800 uppercase tracking-wide">Today's Progress Report</h1>
          <p className="text-sm text-slate-500 mt-1">
            Select the tasks you worked on today and describe your progress
          </p>
          {!isReadOnly && tasksToDisplay.length > 0 && (
            <p className="text-xs font-semibold mt-1.5" style={{ color: selectedTasks.size > 0 ? '#8E5FD0' : '#94a3b8' }}>
              {selectedTasks.size} of {tasksToDisplay.length} task{tasksToDisplay.length !== 1 ? 's' : ''} selected
            </p>
          )}
        </div>
        {tasksToDisplay.length > 0 && (
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Submit Progress — top right */}
            {!isReadOnly && (
              <button data-tour="daily-report-submit" onClick={handleSubmit} disabled={isUpdating}
                className="flex items-center gap-2 font-bold py-2.5 px-6 rounded-xl text-white shadow-sm transition text-sm disabled:opacity-60 whitespace-nowrap"
                style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                {isUpdating ? <ArrowPathIcon className="animate-spin h-4 w-4" /> : <PaperAirplaneIcon className="h-4 w-4" />}
                Submit Progress
              </button>
            )}
            {/* Request Completion — top right */}
            <button onClick={() => {
              const selected = tasksToDisplay.filter(t => selectedTasks.has(t._id));
              setCompletionConfirmTasks(selected.length > 0 ? selected : tasksToDisplay);
            }}
              data-tour="daily-report-request-completion"
              disabled={requestingTaskId !== null}
              className="flex items-center gap-2 font-bold py-2.5 px-6 rounded-xl text-white shadow-sm transition text-sm disabled:opacity-60 whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}>
              {requestingTaskId !== null ? <ArrowPathIcon className="animate-spin h-4 w-4" /> : <FlagIcon className="h-4 w-4" />}
              Request Completion
            </button>
          </div>
        )}
      </div>

      {/* Read-only warning */}
      {isReadOnly && (
        <div className="mb-6 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
          <ExclamationTriangleIcon className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-800 text-sm">Reporting Closed For Today</p>
            <p className="text-xs text-amber-700 mt-0.5">You can submit progress once daily before 9:00 PM. Today's report may have already been submitted or the deadline has passed.</p>
          </div>
        </div>
      )}

      {/* Tasks awaiting admin approval */}
      {(() => {
        const pendingVerificationTasks = assignedTasks.filter(t => t.status === 'Pending Verification');
        if (pendingVerificationTasks.length === 0) return null;
        return (
          <div className="space-y-3 mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Awaiting Approval</p>
            {pendingVerificationTasks.map(task => (
              <div key={task._id} className="bg-amber-50 rounded-2xl border border-amber-200 shadow-sm p-5 flex items-center gap-4">
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircleIconSolid className="h-5 w-5 text-amber-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-slate-800 truncate">{task.title}</p>
                  <p className="text-xs text-amber-600 font-semibold mt-0.5">Completion request sent — pending admin review</p>
                </div>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2.5 py-1 flex-shrink-0 whitespace-nowrap">
                  Pending Review
                </span>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Task Cards */}
      <div data-tour="daily-report-task-list" className="space-y-4">
        {tasksToDisplay.map((task, index) => {
          const isSelected = selectedTasks.has(task._id);
          const isReadOnlyTask = isTaskReadOnly(task);
          const wc = (taskNotes[task._id] || '').trim().split(/\s+/).filter(Boolean).length;
          return (
          <div key={task._id}
            className={`bg-white rounded-2xl border shadow-sm p-6 transition ${isSelected ? 'border-purple-400 shadow-purple-100' : 'border-purple-100 hover:shadow-md'}`}>

            {/* Task header with checkbox */}
            <div className="flex items-start gap-3 mb-2">
              {/* Checkbox */}
              {!isReadOnlyTask && (
                <button
                  data-tour="daily-report-select-task"
                  onClick={() => toggleTaskSelection(task._id)}
                  className={`mt-0.5 flex-shrink-0 h-5 w-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'border-purple-600 bg-purple-600'
                      : 'border-slate-300 bg-white hover:border-purple-400'
                  }`}
                  aria-label={isSelected ? 'Deselect task' : 'Select task'}
                >
                  {isSelected && (
                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                    </svg>
                  )}
                </button>
              )}
              <div className="flex-1 min-w-0">
                <h3 className={`font-bold text-base truncate ${isSelected ? 'text-slate-800' : 'text-slate-400'}`}>{task.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</p>
              </div>
              {!isReadOnlyTask && !isSelected && (
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 rounded-full px-2.5 py-1 flex-shrink-0">
                  Not reporting
                </span>
              )}
              {isSelected && (
                <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 rounded-full px-2.5 py-1 flex-shrink-0">
                  Reporting today
                </span>
              )}
            </div>

            {/* Expandable content — only when selected */}
            {isSelected && (
              <div className="mt-4 space-y-3">
                {/* Description */}
                {task.description && (
                  <div className="bg-purple-50 rounded-xl px-4 py-3 border border-purple-100">
                    <p className="text-[10px] font-bold text-purple-400 uppercase tracking-wider mb-1">Task Description</p>
                    <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-wrap">{task.description}</p>
                  </div>
                )}

                {/* Task note — required, min 10 words */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-600">
                      Today's Task Description <span className="text-red-500">*</span>
                    </label>
                    {!isReadOnlyTask && (
                      <span className={`text-xs font-semibold ${wc >= 10 ? 'text-emerald-500' : 'text-red-400'}`}>
                        {wc}/10 words {wc >= 10 ? '✓' : 'required'}
                      </span>
                    )}
                  </div>
                  <textarea
                    data-tour="daily-report-task-description"
                    placeholder="Describe what you worked on today, progress made, and next steps... (minimum 10 words)"
                    value={taskNotes[task._id] || ''}
                    onChange={(e) => setTaskNotes(prev => ({ ...prev, [task._id]: e.target.value }))}
                    disabled={isReadOnlyTask}
                    rows={4}
                    className="w-full text-sm border border-purple-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 transition resize-none disabled:opacity-60 disabled:bg-slate-50 disabled:cursor-not-allowed bg-white text-slate-700 placeholder:text-slate-300 leading-relaxed"
                  />
                  {!isReadOnlyTask && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (taskLinkFields.has(task._id)) {
                            setTaskLinkFields(prev => {
                              const next = new Set(prev);
                              next.delete(task._id);
                              return next;
                            });
                            setTaskLinks(prev => ({ ...prev, [task._id]: '' }));
                          } else {
                            setTaskLinkFields(prev => new Set(prev).add(task._id));
                          }
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-purple-800 transition"
                      >
                        {taskLinkFields.has(task._id) ? <XMarkIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
                        {taskLinkFields.has(task._id) ? 'Remove link' : 'Add link'}
                        <span className="font-normal text-slate-400">(optional)</span>
                      </button>
                      {taskLinkFields.has(task._id) && (
                        <input
                          type="url"
                          value={taskLinks[task._id] || ''}
                          onChange={e => setTaskLinks(prev => ({ ...prev, [task._id]: e.target.value }))}
                          placeholder="https://"
                          aria-label={`Optional reference link for ${task.title}`}
                          className="mt-2 w-full text-sm border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 bg-white text-slate-700 placeholder:text-slate-300"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1.5">
                    Time Spent (hours) <span className="text-red-500">*</span>
                  </label>
                  <input
                    data-tour="daily-report-time-spent"
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={taskTimeSpent[task._id] ?? ''}
                    onChange={e => setTaskTimeSpent(prev => ({ ...prev, [task._id]: e.target.value }))}
                    disabled={isReadOnlyTask}
                    placeholder="e.g. 1.5"
                    aria-label={`Time spent on ${task.title} in hours`}
                    className="w-full sm:max-w-xs text-sm border border-purple-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 disabled:opacity-60 disabled:bg-slate-50 bg-white text-slate-700 placeholder:text-slate-300"
                  />
                </div>

                {isReadOnlyTask && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                    {taskTimeSpent[task._id] !== '' && taskTimeSpent[task._id] !== undefined && (
                      <span><strong className="text-slate-600">Time spent:</strong> {taskTimeSpent[task._id]} {Number(taskTimeSpent[task._id]) === 1 ? 'hour' : 'hours'}</span>
                    )}
                    {taskLinks[task._id] && (
                      <a href={taskLinks[task._id]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-purple-600 hover:text-purple-800 underline">
                        <LinkIcon className="h-3.5 w-3.5" /> Open submitted link
                      </a>
                    )}
                  </div>
                )}

                {/* Screenshot upload — shown only when requiresScreenshot is true */}
                {requiresScreenshot && !isReadOnlyTask && (
                  <div className="border border-dashed border-purple-200 rounded-xl p-4 bg-purple-50/40">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                        <CameraIcon className="h-3.5 w-3.5 text-purple-500" />
                        Screenshots <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      {(taskScreenshotUrls[task._id]?.length || taskScreenshots[task._id]?.length) ? (
                        <span className="text-[10px] font-bold text-purple-600 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full">
                          {(taskScreenshotUrls[task._id]?.length || 0) + (taskScreenshots[task._id]?.length || 0)} file(s)
                        </span>
                      ) : null}
                    </div>

                    {/* Uploaded URL thumbnails */}
                    {taskScreenshotUrls[task._id]?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {taskScreenshotUrls[task._id].map((url, idx) => (
                          <div key={idx} className="relative w-16 h-16 flex-shrink-0">
                            <img src={url} alt={`screenshot-${idx+1}`} className="w-full h-full object-cover rounded-lg border border-purple-100"/>
                            <button onClick={() => setTaskScreenshotUrls(prev => {
                              const arr = [...(prev[task._id] || [])]; arr.splice(idx,1);
                              return { ...prev, [task._id]: arr };
                            })} className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-500 flex items-center justify-center">
                              <XCircleIcon className="h-3.5 w-3.5 text-white"/>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Pending file names */}
                    {taskScreenshots[task._id]?.length > 0 && (
                      <div className="space-y-1 mb-2">
                        {taskScreenshots[task._id].map((file, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-white rounded-xl border border-purple-100 px-3 py-1.5">
                            <CameraIcon className="h-3.5 w-3.5 text-purple-400 flex-shrink-0"/>
                            <span className="text-xs text-slate-600 truncate flex-1">{file.name}</span>
                            {uploadingTaskId === task._id && <ArrowPathIcon className="animate-spin h-3.5 w-3.5 text-purple-400 flex-shrink-0"/>}
                            <button onClick={() => setTaskScreenshots(prev => {
                              const arr = [...(prev[task._id] || [])]; arr.splice(idx,1);
                              return { ...prev, [task._id]: arr.length ? arr : undefined };
                            })} className="text-red-400 hover:text-red-600 flex-shrink-0">
                              <XCircleIcon className="h-3.5 w-3.5"/>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add more button */}
                    <label className="flex items-center justify-center gap-2 w-full py-2 cursor-pointer hover:bg-purple-100/60 rounded-lg transition border border-dashed border-purple-200 mt-1">
                      <CameraIcon className="h-4 w-4 text-purple-400"/>
                      <span className="text-xs font-semibold text-purple-600">
                        {(taskScreenshotUrls[task._id]?.length || 0) + (taskScreenshots[task._id]?.length || 0) === 0
                          ? 'Click to attach screenshots'
                          : 'Add more screenshots'}
                      </span>
                      <input type="file" accept="image/*" multiple className="hidden"
                        onChange={(e) => {
                          const files = Array.from(e.target.files);
                          if (files.length) setTaskScreenshots(prev => ({
                            ...prev,
                            [task._id]: [...(prev[task._id] || []), ...files]
                          }));
                          e.target.value = '';
                        }}/>
                    </label>
                  </div>
                )}

                {/* Show submitted screenshots in read-only mode */}
                {isReadOnlyTask && (taskScreenshotUrls[task._id]?.length > 0) && (
                  <div>
                    <p className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1"><CameraIcon className="h-3.5 w-3.5"/>Screenshots</p>
                    <div className="flex flex-wrap gap-2">
                      {taskScreenshotUrls[task._id].map((url, idx) => (
                        <a key={idx} href={url} target="_blank" rel="noreferrer">
                          <img src={url} alt={`screenshot-${idx+1}`} className="h-20 w-20 object-cover rounded-xl border border-purple-100 hover:opacity-90 transition cursor-pointer"/>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          );
        })}

        {tasksToDisplay.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-purple-100 shadow-sm text-slate-400">
            <CheckCircleIcon className="h-12 w-12 text-emerald-400 mb-3" />
            <p className="font-bold text-slate-600 text-base">All tasks are completed!</p>
            <p className="text-sm mt-1">No pending tasks to report on.</p>
          </div>
        )}

        {/* Additional Notes */}
        {(!isReadOnly || reportNote) && (
          <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
            <h3 className="font-bold text-base text-slate-800 mb-3">Additional Notes / Comments</h3>
            <textarea
              data-tour="daily-report-additional-notes"
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              disabled={isReadOnly}
              placeholder="Add any notes, blockers, or comments regarding today's progress for your manager..."
              className="w-full text-sm border border-purple-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 transition resize-none min-h-[120px] disabled:opacity-60 disabled:bg-slate-50 disabled:cursor-not-allowed bg-white text-slate-700 placeholder:text-slate-300"
            />
          </div>
        )}

      </div>
    </div>

    {/* Request Completion confirmation modal */}
    {completionConfirmTasks && (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center items-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 overflow-hidden">

          {/* Icon + title */}
          <div className="flex flex-col items-center pt-8 pb-4 px-6">
            <div className="h-14 w-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}>
              <FlagIcon className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-800 text-center">Request Completion?</h3>
            <p className="text-sm text-slate-400 mt-1 text-center">
              {completionConfirmTasks.length === 1
                ? 'Confirm you have fully completed this task.'
                : `Confirm you have fully completed all ${completionConfirmTasks.length} selected tasks.`}
            </p>
          </div>

          {/* Task list */}
          <div className="px-6 pb-4 space-y-2">
            {completionConfirmTasks.map((task, i) => (
              <div key={task._id} className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                <div className="h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black text-white"
                  style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                  {i + 1}
                </div>
                <p className="text-sm font-semibold text-slate-700 leading-tight">{task.title}</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-400 text-center px-6 pb-4">
            This will notify your admin/manager for approval.
          </p>

          {/* Actions */}
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setCompletionConfirmTasks(null)}
              className="flex-1 py-2.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition">
              Cancel
            </button>
            <button
              onClick={async () => {
                const tasks = completionConfirmTasks;
                setCompletionConfirmTasks(null);
                for (const task of tasks) {
                  await handleRequestCompletion(task);
                }
              }}
              disabled={requestingTaskId !== null}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-white rounded-xl disabled:opacity-50 transition"
              style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}>
              {requestingTaskId !== null
                ? <ArrowPathIcon className="animate-spin h-4 w-4" />
                : <CheckCircleIconSolid className="h-4 w-4" />
              }
              Confirm
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export const MyAttendance = ({ employeeId }) => {
  const { data: holidays = [], isLoading: isLoadingHolidays } = useGetHolidaysQuery();

  const legendItems = [
    { label: 'Present',  color: 'bg-emerald-500' },
    { label: 'Absent',   color: 'bg-red-500' },
    { label: 'Holiday',  color: 'bg-amber-500' },
    { label: 'Leave',    color: 'bg-sky-500' },
    { label: 'Before Joining', color: 'bg-slate-400' },
    { label: 'Future',   color: 'bg-slate-200' },
  ];

  const upcomingHolidays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return holidays
      .filter(h => new Date(h.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [holidays]);

  return (
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>

      {/* Header */}
      <div className="mb-8">
        <h1 data-tour="attendance-intro" className="text-2xl font-extrabold text-slate-800 uppercase tracking-wide">My Attendance</h1>
        <p className="text-sm text-slate-500 mt-1">Review your monthly attendance record</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar */}
        <div data-tour="attendance-calendar" className="lg:col-span-3 bg-white rounded-2xl border border-purple-100 shadow-sm p-6">
          <AttendanceCalendar employeeId={employeeId} />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Legend */}
          <div data-tour="attendance-legend" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-3">Legend</h3>
            <div className="space-y-2.5">
              {legendItems.map(item => (
                <div key={item.label} className="flex items-center gap-2.5">
                  <span className={`h-3.5 w-3.5 rounded-full flex-shrink-0 ${item.color}`} />
                  <span className="text-sm font-medium text-slate-600">{item.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-4 italic leading-relaxed">
              Click on a date to apply for leave. Sundays are default holidays.
            </p>
          </div>

          {/* Upcoming Holidays */}
          <div data-tour="attendance-holidays" className="bg-white rounded-2xl border border-purple-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-3">Upcoming Holidays</h3>
            <div className="space-y-2">
              {isLoadingHolidays ? (
                <p className="text-sm text-slate-400">Loading...</p>
              ) : upcomingHolidays.length > 0 ? (
                upcomingHolidays.slice(0, 5).map(holiday => (
                  <div key={holiday._id} className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                    <p className="font-bold text-sm text-amber-800">{holiday.name}</p>
                    <p className="text-[11px] text-amber-600 mt-0.5">
                      {new Date(holiday.date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No upcoming holidays found.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmployeeProfileContent = ({ user }) => {
  const dispatch = useDispatch();
  const [isEditMode, setIsEditMode] = useState(false);
  const [updateProfile, { isLoading: isUpdating }] = useUpdateEmployeeMutation();
  const token = useSelector(selectCurrentToken); // Use the memoized selector for token
  const { data: eomHistory = [] } = useGetEmployeeEOMHistoryQuery(user._id, {
    skip: !user,
  });
  const monthNames = useMemo(() => ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], []);

  const [formData, setFormData] = useState({
    name: '', email: '', profilePicture: null, address: '', gender: '', country: '', city: '', qualification: '',
  });

  // Populate form data when the user loads or changes, but do not reset while editing.
  useEffect(() => {
    if (!user || isEditMode) return;

    setFormData({
      name: user.name || '',
      email: user.email || '',
      profilePicture: null,
      address: user.address || '',
      gender: user.gender || '',
      country: user.country || '',
      city: user.city || '',
      qualification: user.qualification || '',
    });
  }, [user, isEditMode]);

  const handleChange = useCallback((e) => {
    if (e.target.type === 'file') {
      setFormData(prev => ({ ...prev, profilePicture: e.target.files[0] }));
      return;
    }

    setIsEditMode(true);
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }, []); // setFormData and setIsEditMode are stable, so no need to list them as dependencies

  const handleSave = async () => {
    // Validate required fields
    if (!formData.name || !formData.name.trim()) {
      toast.error('Name is required.');
      return;
    }
    if (!formData.email || !formData.email.trim()) {
      toast.error('Email is required.');
      return;
    }

    const profileData = new FormData();
    profileData.append('name', formData.name.trim());
    profileData.append('email', formData.email.trim());
    
    if (formData.profilePicture) {
      profileData.append('profilePicture', formData.profilePicture);
    }
    
    // Only append optional fields if they have values
    if (formData.address) profileData.append('address', formData.address.trim());
    if (formData.gender) profileData.append('gender', formData.gender);
    if (formData.country) profileData.append('country', formData.country.trim());
    if (formData.city) profileData.append('city', formData.city.trim());
    if (formData.qualification) profileData.append('qualification', formData.qualification.trim());

    try {
      const toastId = toast.loading('Updating profile...');
      const updatedData = await updateProfile({ id: user._id, formData: profileData }).unwrap();
      toast.success('Profile updated successfully!', { id: toastId, icon: <CheckCircleIcon className="h-6 w-6 text-green-500" /> });
      if (updatedData.employee) {
        dispatch(setCredentials({ user: updatedData.employee, token: updatedData.token || user.token })); // Pass token from updatedData or existing user
      }
      setIsEditMode(false);
    } catch (err) {
      console.error('Failed to update profile:', err);
      const errorMessage = err.data?.message || err.message || 'Failed to update profile. Please try again.';
      toast.error(errorMessage);
    }
  };

  const fileInputRef = React.useRef(null);
  const [previewUrl, setPreviewUrl] = React.useState(null);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, profilePicture: file }));
      setPreviewUrl(URL.createObjectURL(file));
    }
  }, []);

  const handleDeletePhoto = () => {
    setPreviewUrl(null);
    setFormData(prev => ({ ...prev, profilePicture: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const avatarSrc = previewUrl || user.profilePicture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}&background=8E5FD0&color=fff`;

  return (
    <div className="min-h-full" style={{ backgroundColor: '#DFCDFE' }}>
      {/* Hero Banner */}
      <div className="relative h-44 flex flex-col items-center justify-end pb-0"
        style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 80" preserveAspectRatio="none" style={{ height: 60 }}>
          <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="#DFCDFE" />
        </svg>
        <div className="relative z-10 mb-[-88px]">
          <div className="h-56 w-56 rounded-full border-4 border-dashed border-white/70 p-1 bg-white/10">
            <img src={avatarSrc}
              onError={e => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}&background=8E5FD0&color=fff`; }}
              alt="Profile" className="h-full w-full rounded-full object-cover" />
          </div>
        </div>
      </div>

      {/* Name + role */}
      <div className="flex flex-col items-center pt-28 pb-4" style={{ backgroundColor: '#DFCDFE' }}>
        <h2 className="text-xl font-extrabold text-slate-800">{user.name}</h2>
        <p className="text-sm text-slate-500 mt-0.5">{user.role}</p>

        {/* EOM badges */}
        {eomHistory.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 mt-3">
            {eomHistory.map(win => (
              <div key={win._id}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full"
                style={{ boxShadow: '0 0 8px 1px rgba(251,191,36,0.3)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-amber-400">
                  <path fillRule="evenodd" d="M8 1.75a.75.75 0 0 1 .692.462l1.41 3.393 3.663.293a.75.75 0 0 1 .428 1.317l-2.79 2.39.853 3.575a.75.75 0 0 1-1.12.814L8 11.97l-3.126 1.92a.75.75 0 0 1-1.12-.814l.852-3.574-2.79-2.39a.75.75 0 0 1 .427-1.318l3.663-.293L7.308 2.212A.75.75 0 0 1 8 1.75Z" clipRule="evenodd" />
                </svg>
                EOM: {monthNames[win.month - 1]} {win.year}
              </div>
            ))}
          </div>
        )}

        {/* Upload/Delete photo */}
        {user.canEditProfile && (
          <div className="flex items-center gap-3 mt-4">
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" id="avatar-upload-profile" />
            <label htmlFor="avatar-upload-profile"
              className="flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold text-white cursor-pointer transition"
              style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
              <CameraIcon className="h-4 w-4" /> Upload
            </label>
            <button onClick={handleDeletePhoto}
              className="flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition">
              <TrashIcon className="h-4 w-4" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Form Card */}
      <div className="px-4 pb-10 max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-8">

          {/* Personal Information */}
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-slate-800">Personal Information</h3>
            <p className="text-sm text-slate-400 mt-1">Manage Your Personal Information To Keep Your Account Accurate And Up To Date</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-8">
            <ProfileInputField label="Full Name"     name="name"          value={formData.name}          icon={UserIcon} onChange={handleChange} />
            <ProfileInputField label="E-Mail Address" name="email"        value={formData.email}         icon={EnvelopeIcon} type="email" onChange={handleChange} />
            <ProfileInputField label="Gender"        name="gender"        value={formData.gender}        icon={UserIcon} onChange={handleChange} />
            <ProfileInputField label="Qualification" name="qualification" value={formData.qualification} icon={AcademicCapIcon} onChange={handleChange} />
            <ProfileInputField label="Country"       name="country"       value={formData.country}       icon={GlobeAltIcon} onChange={handleChange} />
            <ProfileInputField label="City"          name="city"          value={formData.city}          icon={BuildingOfficeIcon} onChange={handleChange} />
            <ProfileInputField label="Address"       name="address"       value={formData.address}       icon={MapPinIcon} onChange={handleChange} />
          </div>

          {/* Divider */}
          <div className="border-t border-dashed border-slate-200 mb-6" />

          {/* Actions */}
          <div className="flex justify-center gap-4">
            <button onClick={() => {
                setFormData({ name: user.name||'', email: user.email||'', profilePicture: null, address: user.address||'', gender: user.gender||'', country: user.country||'', city: user.city||'', qualification: user.qualification||'' });
                setIsEditMode(false);
              }}
              className="px-8 py-2.5 rounded-full border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
              Cancel
            </button>
            {user.canEditProfile && (
              <button onClick={handleSave} disabled={isUpdating}
                className="px-8 py-2.5 rounded-full text-sm font-semibold text-white transition disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                {isUpdating ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Export the component without complex memoization
// The skip conditions in parent queries prevent re-renders
export const EmployeeProfile = EmployeeProfileContent;

// ── Employee Assign Task (only to other employees, not managers/admins) ──────
export const EmployeeAssignTask = () => {
  const { data: allEmployees = [], isLoading } = useGetEmployeesQuery();
  const user = useSelector(selectCurrentUser);
  const [createMultipleTasks, { isLoading: isAssigning }] = useCreateMultipleTasksMutation();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedEmployee, setSelectedEmployee] = React.useState(null);
  const [tasks, setTasks] = React.useState([{ id: Date.now(), title: '', description: '', startDate: '', dueDate: '', priority: 'Medium' }]);

  // Only show employees (not admins, not managers, not self)
  const eligibleEmployees = React.useMemo(() =>
    allEmployees.filter(e =>
      e.dashboardAccess === 'Employee Dashboard' &&
      String(e._id) !== String(user?._id)
    ),
  [allEmployees, user]);

  const filteredEmployees = React.useMemo(() =>
    eligibleEmployees.filter(e =>
      e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.employeeId && e.employeeId.toLowerCase().includes(searchTerm.toLowerCase()))
    ),
  [eligibleEmployees, searchTerm]);

  const inputCls = "w-full text-sm border border-purple-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-purple-300 focus:border-purple-400 outline-none bg-slate-50";

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedEmployee) { toast.error('Please select an employee.'); return; }
    if (tasks.some(t => !t.title.trim())) { toast.error('Each task must have a title.'); return; }
    try {
      await createMultipleTasks({ tasks: tasks.map(t => ({ ...t, assignedTo: selectedEmployee._id })) }).unwrap();
      toast.success(`${tasks.length} task(s) assigned to ${selectedEmployee.name}!`);
      setSelectedEmployee(null);
      setTasks([{ id: Date.now(), title: '', description: '', startDate: '', dueDate: '', priority: 'Medium' }]);
    } catch (err) {
      toast.error(err.data?.message || 'Failed to assign task.');
    }
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="min-h-screen p-6 lg:p-8 font-manrope" style={{ backgroundColor: '#DFCDFE' }}>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-800 uppercase tracking-wide">Assign Task</h1>
        <p className="text-sm text-slate-500 mt-1">Assign tasks to your colleagues</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Employee list */}
        <div className="bg-white rounded-2xl border border-purple-100 shadow-sm p-5">
          <h3 className="text-sm font-bold text-slate-700 mb-3">Select Employee</h3>
          <div className="relative mb-3">
            <ClipboardDocumentListIcon className="h-4 w-4 text-slate-400 absolute top-1/2 left-3 -translate-y-1/2" />
            <input type="text" placeholder="Search by name or ID..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-purple-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300" />
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredEmployees.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No employees found.</p>
            ) : filteredEmployees.map(emp => (
              <button key={emp._id} onClick={() => setSelectedEmployee(emp)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${String(selectedEmployee?._id) === String(emp._id) ? 'text-white' : 'hover:bg-purple-50 text-slate-700'}`}
                style={String(selectedEmployee?._id) === String(emp._id) ? { background: 'linear-gradient(135deg,#48306A,#8E5FD0)' } : {}}>
                <img src={emp.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=8E5FD0&color=fff`}
                  alt={emp.name} className="h-9 w-9 rounded-full object-cover flex-shrink-0 border-2 border-purple-100" />
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{emp.name}</p>
                  <p className={`text-[11px] truncate ${String(selectedEmployee?._id) === String(emp._id) ? 'text-purple-200' : 'text-slate-400'}`}>{emp.employeeId}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Task form */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-purple-100 shadow-sm p-5">
          {!selectedEmployee ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-slate-400">
              <ClipboardDocumentListIcon className="h-12 w-12 text-purple-200 mb-3" />
              <p className="font-bold text-slate-500">Select an employee to assign tasks</p>
            </div>
          ) : (
            <form onSubmit={handleAssign}>
              {/* Selected employee header */}
              <div className="flex items-center gap-3 mb-5 p-3 rounded-xl bg-purple-50 border border-purple-100">
                <img src={selectedEmployee.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedEmployee.name)}&background=8E5FD0&color=fff`}
                  alt={selectedEmployee.name} className="h-10 w-10 rounded-full object-cover border-2 border-purple-200" />
                <div>
                  <p className="font-bold text-slate-800">{selectedEmployee.name}</p>
                  <p className="text-xs text-purple-500 font-semibold">{selectedEmployee.role} · {selectedEmployee.department || 'N/A'}</p>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                {tasks.map((task, i) => (
                  <div key={task.id} className="relative rounded-2xl bg-purple-50 border border-purple-100 p-4 space-y-3">
                    {tasks.length > 1 && (
                      <button type="button" onClick={() => setTasks(p => p.filter((_, idx) => idx !== i))}
                        className="absolute -top-2 -right-2 p-1.5 bg-white rounded-full text-slate-400 hover:text-red-500 border border-purple-100 shadow-sm transition">
                        <XMarkIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <input type="text" name="title" required value={task.title}
                      onChange={e => { const n = [...tasks]; n[i].title = e.target.value; setTasks(n); }}
                      placeholder="Task Title *" className={inputCls} />
                    <textarea name="description" value={task.description}
                      onChange={e => { const n = [...tasks]; n[i].description = e.target.value; setTasks(n); }}
                      placeholder="Description (optional)" rows={2} className={inputCls} />
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date</label>
                        <input type="date" value={task.startDate}
                          onChange={e => { const n = [...tasks]; n[i].startDate = e.target.value; setTasks(n); }}
                          className={`${inputCls} mt-1`} />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</label>
                        <input type="date" value={task.dueDate}
                          onChange={e => { const n = [...tasks]; n[i].dueDate = e.target.value; setTasks(n); }}
                          className={`${inputCls} mt-1`} />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                        <select value={task.priority}
                          onChange={e => { const n = [...tasks]; n[i].priority = e.target.value; setTasks(n); }}
                          className={`${inputCls} mt-1`}>
                          <option>Low</option><option>Medium</option><option>High</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button type="button" onClick={() => setTasks(p => [...p, { id: Date.now(), title: '', description: '', startDate: '', dueDate: '', priority: 'Medium' }])}
                className="w-full mt-3 flex items-center justify-center gap-2 text-sm font-bold border-2 border-dashed border-purple-300 hover:border-purple-400 text-purple-500 rounded-2xl py-2.5 transition">
                <PlusIcon className="h-4 w-4" /> Add Another Task
              </button>

              <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-purple-50">
                <button type="button" onClick={() => setSelectedEmployee(null)}
                  className="px-5 py-2 text-sm font-semibold text-slate-600 border border-purple-200 rounded-xl hover:bg-purple-50 transition">
                  Cancel
                </button>
                <button type="submit" disabled={isAssigning}
                  className="inline-flex items-center gap-2 px-6 py-2 text-sm font-bold text-white rounded-xl disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#48306A,#8E5FD0)' }}>
                  {isAssigning && <ArrowPathIcon className="animate-spin h-4 w-4" />}
                  Assign Tasks
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const DailyReportMascot = ({
  className = '',
  isTalking = false,
  isUrgent = false,
  isHappy = false,
  logoSrc = starPublicityLogo,
}) => (
  <svg
    className={`${className} daily-report-character-${isHappy ? 'happy' : isUrgent ? 'urgent' : 'gentle'}${isTalking ? ' daily-report-character-speaking' : ''}`}
    viewBox="0 0 200 262"
    role="img"
    aria-label="Star, the daily report guide"
  >
    <defs>
      <linearGradient id="daily-report-character-skin" x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#f4cca8" />
        <stop offset="1" stopColor="#d99c74" />
      </linearGradient>
      <linearGradient id="daily-report-character-hair" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5a3c32" />
        <stop offset=".5" stopColor="#2d1c17" />
        <stop offset="1" stopColor="#190f0c" />
      </linearGradient>
      <linearGradient id="daily-report-character-jacket" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4d3a9a" />
        <stop offset="1" stopColor="#291d5e" />
      </linearGradient>
      <linearGradient id="daily-report-character-eye" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#e9e3f1" />
      </linearGradient>
      <radialGradient id="daily-report-character-iris" cx=".4" cy=".4" r=".7">
        <stop offset="0" stopColor="#b07a40" />
        <stop offset=".6" stopColor="#6b4220" />
        <stop offset="1" stopColor="#2e1a0d" />
      </radialGradient>
      <clipPath id="daily-report-character-left-eye">
        <path d="M67 99Q80 86 93 99Q80 109 67 99Z" />
      </clipPath>
      <clipPath id="daily-report-character-right-eye">
        <path d="M107 99Q120 86 133 99Q120 109 107 99Z" />
      </clipPath>
    </defs>

    <g transform="translate(0 5)">
      <g className="daily-report-character-head-back">
        <path d="M34 112C26 46 66 10 102 10c40 0 72 36 64 102-2 24 4 46 14 64-26 8-48 2-62-8H84c-14 10-36 16-62 8 10-18 16-40 12-64Z" fill="url(#daily-report-character-hair)" />
      </g>
    </g>

    <g className="daily-report-character-body">
      <rect x="90" y="136" width="20" height="30" rx="10" fill="url(#daily-report-character-skin)" />
      <path d="M88 157C70 160 52 166 40 176 28 186 24 206 22 262H178c-2-56-6-76-18-86-12-10-30-16-48-19Z" fill="url(#daily-report-character-jacket)" />
      <path d="M40 176c-12 10-16 30-18 86h30c0-26 2-54 12-72-8-8-16-14-24-14Zm120 0c12 10 16 30 18 86h-30c0-26-2-54-12-72 8-8 16-14 24-14Z" fill="#46349a" />
      <path d="M64 190c-10 20-12 48-12 72m84-72c10 20 12 48 12 72" fill="none" stroke="#1d1450" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 174c12-8 30-14 44-17m68 17c-12-8-30-14-44-17" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="3" strokeLinecap="round" />
      <path d="M91 156 100 176 109 156Z" fill="#f7f5ff" />
      <path d="M86 157 64 182 76 200 100 214Z" fill="#3a2b84" stroke="#6a58c0" strokeWidth="1" strokeLinejoin="round" />
      <path d="M114 157 136 182 124 200 100 214Z" fill="#3a2b84" stroke="#6a58c0" strokeWidth="1" strokeLinejoin="round" />
      <path d="M84 156 100 198 116 156 108 154 100 174 92 154Z" fill="#f4f1fd" />
      <g className="daily-report-character-card">
        <path d="M91 157 97 217M109 157 103 217" stroke="#ec008c" strokeWidth="5" strokeLinecap="round" fill="none" />
        <rect x="76" y="217" width="48" height="34" rx="6" fill="#fff" stroke="#d9d2ea" strokeWidth="1.5" />
        <path d="M76 223a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v3H76Z" fill="#00aeef" />
        <image href={logoSrc} x="78" y="232" width="18" height="14" preserveAspectRatio="xMidYMid meet" />
        <text x="99" y="237" textAnchor="start" fontSize="3.2" fontWeight="800" fontFamily="Arial, sans-serif" fill="#3b2a7a">EMPLOYEE</text>
        <text x="99" y="244" textAnchor="start" fontSize="2.8" fontFamily="Arial, sans-serif" fill="#6a5f85">WORK RADAR</text>
      </g>
    </g>

    <g transform="translate(0 5)">
      <g className="daily-report-character-head">
      <circle cx="59" cy="106" r="7" fill="#e4a981" />
      <circle cx="141" cy="106" r="7" fill="#e4a981" />
      <path d="M58 92C56 62 76 44 100 44s44 18 42 48c-1 20-8 36-20 46-6 5-13 9-22 9s-16-4-22-9C66 128 59 112 58 92Z" fill="url(#daily-report-character-skin)" />
      <path d="M142 88c0 38-14 60-40 62 14-14 22-36 22-62Z" fill="#b7795a" opacity=".14" />
      <ellipse cx="94" cy="64" rx="22" ry="10" fill="#fff" opacity=".15" />
      <circle cx="71" cy="120" r="9" fill="#e8847a" opacity=".25" />
      <circle cx="129" cy="120" r="9" fill="#e8847a" opacity=".25" />
      <g className="daily-report-character-eyes">
        <path d="M67 99Q80 86 93 99Q80 109 67 99Z" fill="url(#daily-report-character-eye)" />
        <g clipPath="url(#daily-report-character-left-eye)" className="daily-report-character-look">
          <circle cx="80.5" cy="98.6" r="7" fill="url(#daily-report-character-iris)" />
          <circle cx="80.5" cy="98.6" r="3.1" fill="#120a08" />
          <circle cx="83.2" cy="95.8" r="2.1" fill="#fff" />
          <circle cx="78" cy="101.4" r="1" fill="#fff" opacity=".6" />
        </g>
        <path d="M107 99Q120 86 133 99Q120 109 107 99Z" fill="url(#daily-report-character-eye)" />
        <g clipPath="url(#daily-report-character-right-eye)" className="daily-report-character-look">
          <circle cx="119.5" cy="98.6" r="7" fill="url(#daily-report-character-iris)" />
          <circle cx="119.5" cy="98.6" r="3.1" fill="#120a08" />
          <circle cx="122.2" cy="95.8" r="2.1" fill="#fff" />
          <circle cx="117" cy="101.4" r="1" fill="#fff" opacity=".6" />
        </g>
        <path d="M65.5 99.6Q80 84.4 94.5 99Q80 89.4 65.5 99.6ZM105.5 99Q120 84.4 134.5 99.6Q120 89.4 105.5 99Z" fill="#1e120f" />
      </g>
      <path
        d={isHappy
          ? 'M69 82Q80 73 93 79M107 79Q120 73 131 82'
          : isUrgent
            ? 'M69 86Q80 82 93 76M107 76Q120 82 131 86'
            : 'M69 84Q79 77 93 80M107 80Q121 77 131 84'}
        fill="none"
        stroke="#2e1c16"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M103 100c3 7 3 12 1 15" fill="none" stroke="#c98e6e" strokeWidth="2" opacity=".55" />
      <path
        className="daily-report-mouth-closed"
        d={isHappy
          ? 'M87 125Q100 132 113 125Q110 140 100 140Q90 140 87 125Z'
          : isUrgent
            ? 'M91 130Q100 121 109 130Q105 134 100 134Q95 134 91 130Z'
            : 'M89 126Q100 135 111 126Q106 134 100 134Q94 134 89 126Z'}
        fill="#c56779"
        stroke="#9e4455"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path className="daily-report-mouth-open" d="M91 126Q100 123 109 126Q108 137 100 138Q92 137 91 126Z" fill="#8a2b3d" />
      <path d="M90 31C64 34 46 62 52 112 54 90 62 76 74 66 84 58 90 46 90 31Z" fill="url(#daily-report-character-hair)" />
      <path d="M90 31c28-5 62 15 58 81-2-20-10-36-24-46-16-8-30-18-34-35Z" fill="url(#daily-report-character-hair)" />
      <path d="M86 36C66 42 56 62 56 92M96 36c20-2 40 12 46 44M70 64Q84 50 88 38m34 24Q108 54 98 42" fill="none" stroke="#9a6e5c" strokeOpacity=".5" strokeWidth="1.6" strokeLinecap="round" />
      <g className="daily-report-character-lock-left">
        <path d="M54 106c-8 24-4 50-14 74 18-4 28-18 30-48Z" fill="url(#daily-report-character-hair)" />
        <path d="M53 114c-5 20-3 42-9 58" fill="none" stroke="#9a6e5c" strokeOpacity=".4" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g className="daily-report-character-lock-right">
        <path d="M146 106c8 24 4 50 14 74-18-4-28-18-30-48Z" fill="url(#daily-report-character-hair)" />
        <path d="M147 114c5 20 3 42 9 58" fill="none" stroke="#9a6e5c" strokeOpacity=".4" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      </g>
    </g>
  </svg>
);

const DailyReportReminder = ({ user, onNavigate }) => {
  const isNormalEmployee = user?.dashboardAccess === 'Employee Dashboard'
    && !['Admin', 'Super Admin'].includes(user?.role);
  const {
    data: todaysReport,
    isSuccess: isTodaysReportLoaded,
    isError: isTodaysReportError,
  } = useGetTodaysReportQuery(user?._id, {
    pollingInterval: 60000,
    refetchOnMountOrArgChange: true,
    skip: !user?._id || !isNormalEmployee,
  });
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [hasReminderToday, setHasReminderToday] = useState(false);
  const [isThankYouOpen, setIsThankYouOpen] = useState(false);
  const lastReminderHour = useRef(null);
  const hasSubmittedTodaysReport = todaysReport?.status === 'Submitted';
  const companyLogo = user?.company === 'Volga Infosys' ? volgaInfosysLogo : starPublicityLogo;
  const firstName = user?.name?.split(' ')[0] || 'there';
  const isGentleReminder = currentTime.getHours() < 17;
  const timeGreeting = currentTime.getHours() < 12 ? 'Good morning' : 'Good afternoon';
  const reminderHeading = isGentleReminder
    ? `Oh, ${timeGreeting}, ${firstName}!`
    : `Hey ${firstName}! Your daily report isn’t in yet.`;
  const reminderIntro = isGentleReminder ? 'I just came to remind you that:' : '';
  const reminderMessage = isGentleReminder
    ? 'Before you leave today, please remember to submit your daily report.'
    : 'Please submit it before checkout so you don’t get marked Absent. I’ll remind you every hour until it’s done!';
  const thankYouHeading = `Thank you, ${firstName}!`;
  const thankYouMessage = 'Your daily report has been received. Have a great rest of your day!';
  const [typedHeading, setTypedHeading] = useState('');
  const [typedIntro, setTypedIntro] = useState('');
  const [typedMessage, setTypedMessage] = useState('');

  useEffect(() => {
    setTypedHeading('');
    setTypedIntro('');
    setTypedMessage('');
    if (!isGuideOpen) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedHeading(reminderHeading);
      setTypedIntro(reminderIntro);
      setTypedMessage(reminderMessage);
      return undefined;
    }

    let typedCharacterCount = 0;
    const intervalId = setInterval(() => {
      typedCharacterCount += 1;
      setTypedHeading(reminderHeading.slice(0, typedCharacterCount));
      const introCharacterCount = Math.max(0, typedCharacterCount - reminderHeading.length);
      setTypedIntro(reminderIntro.slice(0, introCharacterCount));
      setTypedMessage(reminderMessage.slice(
        0,
        Math.max(0, introCharacterCount - reminderIntro.length),
      ));

      if (typedCharacterCount >= reminderHeading.length + reminderIntro.length + reminderMessage.length) {
        clearInterval(intervalId);
      }
    }, 24);

    return () => clearInterval(intervalId);
  }, [isGuideOpen, reminderHeading, reminderIntro, reminderMessage]);

  useEffect(() => {
    const checkReminderTime = () => {
      const now = new Date();
      setCurrentTime(now);

      if (!isNormalEmployee) {
        setIsGuideOpen(false);
        setHasReminderToday(false);
        setIsThankYouOpen(false);
        return;
      }

      if (hasSubmittedTodaysReport) {
        if (hasReminderToday) setIsThankYouOpen(true);
        setIsGuideOpen(false);
        setHasReminderToday(false);
        return;
      }

      if (!isTodaysReportLoaded || isTodaysReportError) return;

      if (now.getHours() < 10 || now.getHours() >= 21) {
        setIsGuideOpen(false);
        setHasReminderToday(false);
        return;
      }

      const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      const reminderHour = `${user._id}-${dateKey}-${now.getHours()}`;
      if (lastReminderHour.current !== reminderHour) {
        lastReminderHour.current = reminderHour;
        setHasReminderToday(true);
        setIsGuideOpen(true);
      }
    };

    checkReminderTime();
    const intervalId = setInterval(checkReminderTime, 15000);
    return () => clearInterval(intervalId);
  }, [
    hasSubmittedTodaysReport,
    hasReminderToday,
    isNormalEmployee,
    isTodaysReportError,
    isTodaysReportLoaded,
    user?._id,
  ]);

  const shouldShowReminder = isNormalEmployee
    && isTodaysReportLoaded
    && !isTodaysReportError
    && !hasSubmittedTodaysReport
    && currentTime.getHours() >= 10
    && currentTime.getHours() < 21
    && hasReminderToday;
  const shouldShowThankYou = isNormalEmployee
    && isTodaysReportLoaded
    && !isTodaysReportError
    && hasSubmittedTodaysReport
    && isThankYouOpen;
  const absentWordIndex = typedMessage.indexOf('Absent');

  if (!shouldShowReminder && !shouldShowThankYou) return null;

  return (
    <>
      {((isGuideOpen && shouldShowReminder) || shouldShowThankYou) && (
        <div className="daily-report-guide-overlay">
          <div
            className={`daily-report-guide-backdrop absolute inset-0${!shouldShowThankYou && !isGentleReminder ? ' daily-report-guide-backdrop-urgent' : ''}`}
            aria-hidden="true"
          />
          <div className="daily-report-guide-stage relative z-10 w-full max-w-5xl">
            <div className="daily-report-guide-character" aria-hidden="true">
              <DailyReportMascot
                className="w-full"
                isTalking={isGuideOpen && shouldShowReminder}
                isUrgent={!shouldShowThankYou && !isGentleReminder}
                isHappy={shouldShowThankYou}
                logoSrc={companyLogo}
              />
            </div>
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="daily-report-guide-title"
              className={`daily-report-guide-panel relative pb-4 pl-28 pr-5 pt-6 text-white sm:pl-44 sm:pr-12${shouldShowThankYou ? ' daily-report-guide-panel-success' : isGentleReminder ? '' : ' daily-report-guide-panel-urgent'}`}
            >
              <button
                type="button"
                onClick={() => {
                  if (shouldShowThankYou) setIsThankYouOpen(false);
                  else setIsGuideOpen(false);
                }}
                className="absolute right-5 top-4 z-20 rounded-full p-2 text-violet-100 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                aria-label="Close daily report reminder"
                title="Close reminder"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
              <div className="relative z-10">
                <h2 id="daily-report-guide-title" className="text-xl font-extrabold leading-snug sm:text-2xl">
                  {shouldShowThankYou ? (
                    thankYouHeading
                  ) : (
                    <>
                      <span aria-label={reminderHeading}>{typedHeading}</span>
                      {typedHeading.length < reminderHeading.length && (
                        <span className="daily-report-typing-cursor" aria-hidden="true" />
                      )}
                    </>
                  )}
                </h2>
                {shouldShowThankYou ? (
                  <p className="mt-2 text-base leading-relaxed text-emerald-100 sm:text-lg">
                    {thankYouMessage}
                  </p>
                ) : reminderIntro && (
                  <p
                    className="mt-2 text-base font-semibold leading-relaxed text-violet-100 sm:text-lg"
                    aria-label={reminderIntro}
                  >
                    {typedIntro}
                    {typedHeading.length === reminderHeading.length && typedIntro.length < reminderIntro.length && (
                      <span className="daily-report-typing-cursor" aria-hidden="true" />
                    )}
                  </p>
                )}
                <p
                  className={`${reminderIntro ? 'mt-1' : 'mt-2'} text-base leading-relaxed text-violet-100 sm:text-lg`}
                  aria-label={reminderMessage}
                >
                  {absentWordIndex === -1 ? typedMessage : (
                    <>
                      {typedMessage.slice(0, absentWordIndex)}
                      <strong className="daily-report-absent-highlight">
                        {typedMessage.slice(absentWordIndex, absentWordIndex + 'Absent'.length)}
                      </strong>
                      {typedMessage.slice(absentWordIndex + 'Absent'.length)}
                    </>
                  )}
                  {typedHeading.length === reminderHeading.length
                    && typedIntro.length === reminderIntro.length
                    && typedMessage.length < reminderMessage.length && (
                    <span className="daily-report-typing-cursor" aria-hidden="true" />
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (shouldShowThankYou) {
                      setIsThankYouOpen(false);
                    } else {
                      setIsGuideOpen(false);
                      onNavigate('my-report');
                    }
                  }}
                  className="daily-report-guide-submit mt-4"
                >
                  <span className="daily-report-guide-submit-play" aria-hidden="true">
                    {shouldShowThankYou ? '✓' : '▶'}
                  </span>
                  <span>{shouldShowThankYou ? 'Done' : 'Submit Report'}</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
      {!isGuideOpen && !shouldShowThankYou && (
        <button
          type="button"
          onClick={() => setIsGuideOpen(true)}
          className="daily-report-guide-mascot fixed bottom-5 right-5 z-40 flex h-32 w-28 items-end justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300"
          aria-label="Open daily report reminder"
          title="Open daily report reminder"
        >
          <span className="absolute right-0 top-0 flex h-7 min-w-7 items-center justify-center rounded-full bg-rose-600 px-2 text-xs font-extrabold text-white shadow-lg">!</span>
          <DailyReportMascot className="w-full" isUrgent={!isGentleReminder} logoSrc={companyLogo} />
        </button>
      )}
    </>
  );
};

const EmployeeDashboard = () => {
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const [activeComponent, setActiveComponent] = useState('dashboard');
  const [pendingGuideComponent, setPendingGuideComponent] = useState(null);
  const [isUserGuideOpen, setIsUserGuideOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [processPastDueTasks] = useProcessPastDueTasksMutation();
  const [logout] = useLogoutMutation();

  // Skip queries if user is not authenticated
  const isAuthenticated = !!user?._id;

  useEffect(() => {
    // When the employee's dashboard loads, trigger the backend to process any past-due tasks.
    // This automatically moves tasks to 'Pending Verification' after their due date has passed.
    if (isAuthenticated) {
      processPastDueTasks();
    }
  }, [processPastDueTasks, isAuthenticated]);


  const { data: allEmployees = [] } = useGetEmployeesQuery(undefined, { skip: !isAuthenticated });
  const pageTitles = {
    dashboard: 'Dashboard',
    'my-report': "Today's Progress Report",
    attendance: 'My Attendance',
    'my-tasks': 'My Tasks',
    'my-history': 'My Report History',
    analytics: 'My Performance Analytics',
    'hall-of-fame': 'Hall of Fame',
    profile: 'My Profile',
    'assign-task': 'Assign Task',
  };

  const handleDashboardNavigate = useCallback(component => {
    if (isUserGuideOpen && (component === 'my-tasks' || component === 'my-history')) {
      setPendingGuideComponent(component);
    }
    setIsUserGuideOpen(false);
    setActiveComponent(component);
  }, [isUserGuideOpen]);

  const clearPendingGuide = useCallback(() => setPendingGuideComponent(null), []);
  const handleSidebarNavigate = useCallback(component => {
    setIsUserGuideOpen(false);
    setActiveComponent(component);
  }, []);

  const handleRefresh = () => {
    // Invalidate specific tags to refetch data without a full state reset
    dispatch(apiSlice.util.invalidateTags([
      'Task',
      'Notification',
      'Report',
      'Leave',
      'Holiday',
      'Announcement',
      'EOMHistory',
      'Employee'
    ]));
    toast.success("Dashboard data refreshed!");
  };

  const renderContent = () => {
    switch (activeComponent) {
      case 'dashboard':
        return <Dashboard user={user} onNavigate={handleDashboardNavigate} />;
      case 'my-report':
        return <MyDailyReport employeeId={user._id} />;
      case 'my-history':
        return <MyReportHistory employeeId={user._id} />;
      case 'analytics':
        return <Analytics user={user} />;
      case 'profile':
        return <EmployeeProfile user={user} />;
      case 'attendance':
        return <MyAttendance employeeId={user._id} />;
      case 'my-tasks':
        return <MyTasks />;
      case 'hall-of-fame':
        return <HallOfFame />;
      case 'assign-task':
        return <EmployeeAssignTask />;
      default:
        return <Dashboard user={user} onNavigate={handleDashboardNavigate} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#DFCDFE] font-manrope text-slate-800 transition-colors p-3 gap-3">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
          .font-manrope {
            font-family: 'Manrope', sans-serif;
          }
          .slider-thumb::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 20px; height: 20px; background: #ffffff; border: 3px solid #4f46e5; border-radius: 50%; cursor: pointer; box-shadow: 0 0 5px rgba(0,0,0,0.1); }
          .slider-thumb::-moz-range-thumb { width: 20px; height: 20px; background: #ffffff; border: 3px solid #4f46e5; border-radius: 50%; cursor: pointer; box-shadow: 0 0 5px rgba(0,0,0,0.1); }
        `}
      </style>
      <Sidebar 
        activeComponent={activeComponent} 
        setActiveComponent={handleSidebarNavigate}
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
        isCollapsed={isSidebarCollapsed} 
        setIsCollapsed={setIsSidebarCollapsed} 
      />
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)}></div>}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
        <AppHeader
          pageTitle={pageTitles[activeComponent]}
          onMenuClick={() => setSidebarOpen(true)}
          setActiveComponent={setActiveComponent}
          autoOpenGuide={pendingGuideComponent === activeComponent}
          onAutoGuideOpened={clearPendingGuide}
          onUserGuideOpenChange={setIsUserGuideOpen}
        />
        <main className="flex-1 overflow-y-auto">
          {renderContent()}
        </main>
      </div>
      <DailyReportReminder user={user} onNavigate={handleDashboardNavigate} />
    </div>
   );
};

export default EmployeeDashboard;
 