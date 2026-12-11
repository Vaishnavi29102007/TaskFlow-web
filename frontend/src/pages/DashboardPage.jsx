import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Percent,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardService } from '../services/dashboardService';
import { Avatar } from '../components/Avatar';
import { DeadlineBadge, PriorityBadge } from '../components/Badge';
import { ErrorState, LoadingState } from '../components/LoadingState';
import { useAuth } from '../hooks/useAuth';

const PRIORITY_COLORS = {
  Low: '#22d3ee',
  Medium: '#f59e0b',
  High: '#f43f5e',
};

const formatRelativeTime = (iso) => {
  if (!iso) return '';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-[#0a0f24]/95 border border-white/15 px-3.5 py-2.5 shadow-xl text-xs">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2 text-slate-300">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="capitalize">{entry.name}:</span>
          <span className="font-bold text-white">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

export const DashboardPage = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [statsRes, actRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getActivities(),
      ]);
      setStats(statsRes.stats);
      setActivities(actRes.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) return <LoadingState label="Loading workspace analytics..." />;
  if (error) return <ErrorState message={error} onRetry={() => fetchDashboard()} />;

  const kpis = [
    {
      label: 'Total Tasks',
      value: stats.totalTasks,
      icon: Layers,
      accent: 'from-violet-500/20 to-indigo-500/10 text-violet-300 border-violet-500/25',
    },
    {
      label: 'Completed Tasks',
      value: stats.completedTasks,
      icon: CheckCircle2,
      accent: 'from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-500/25',
    },
    {
      label: 'Pending (To Do)',
      value: stats.pendingTasks,
      icon: Clock,
      accent: 'from-cyan-500/20 to-blue-500/10 text-cyan-300 border-cyan-500/25',
    },
    {
      label: 'In Progress',
      value: stats.inProgressTasks,
      icon: ActivityIcon,
      accent: 'from-indigo-500/20 to-violet-500/10 text-indigo-300 border-indigo-500/25',
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdueTasks,
      icon: AlertTriangle,
      accent: 'from-rose-500/20 to-pink-500/10 text-rose-300 border-rose-500/25',
    },
    {
      label: 'Completion Rate',
      value: `${stats.completionRate}%`,
      icon: Percent,
      accent: 'from-fuchsia-500/20 to-violet-500/10 text-pink-300 border-pink-500/25',
      progress: stats.completionRate,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {isAdmin
              ? 'Viewing live analytics across all team tasks and members.'
              : 'Viewing your personal task metrics, upcoming deadlines, and activity.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            className="btn-secondary text-xs py-2 px-3.5"
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Refresh
          </button>
          <Link to="/tasks" className="btn-primary text-xs py-2 px-4">
            Manage Tasks
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(({ label, value, icon: Icon, accent, progress }) => (
          <div
            key={label}
            className="glass-card p-4 hover:border-white/20 transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <div
                className={`w-8 h-8 rounded-xl bg-gradient-to-br border flex items-center justify-center ${accent}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="font-display text-2xl font-bold text-white">{value}</p>
              {progress !== undefined && (
                <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Productivity Chart */}
        <div className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Weekly Productivity
              </h3>
              <p className="text-xs text-slate-400">
                Tasks created vs. completed over the past 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-400" />
                Created
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                Completed
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.weeklyProductivity}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#createdGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#completedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="glass-card p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">
              Priority Distribution
            </h3>
            <p className="text-xs text-slate-400">Breakdown by urgency level</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.priorityDistribution}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {stats.priorityDistribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PRIORITY_COLORS[entry.name] || '#8b5cf6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Deadlines + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Deadlines */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-cyan-400" />
              <h3 className="font-display text-base font-bold text-white">
                Upcoming Deadlines
              </h3>
            </div>
            <Link
              to="/deadlines"
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {stats.upcomingDeadlines.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No pending deadlines found. Create a task with a due date to track it here.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.upcomingDeadlines.map((task) => (
                <div
                  key={task._id}
                  className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-white/15 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{task.title}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <PriorityBadge priority={task.priority} />
                      {task.assignedTo && (
                        <span className="text-xs text-slate-400">
                          Assigned to {task.assignedTo.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <DeadlineBadge dueDate={task.dueDate} status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ActivityIcon className="w-5 h-5 text-violet-400" />
              <h3 className="font-display text-base font-bold text-white">
                Recent Activities
              </h3>
            </div>
            <span className="text-xs text-slate-500">Live audit log</span>
          </div>

          {activities.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No recent activity recorded yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {activities.map((item) => (
                <div
                  key={item._id}
                  className="flex items-start gap-3 rounded-xl bg-white/[0.02] border border-white/[0.06] p-3"
                >
                  <Avatar name={item.user?.name || 'System'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-slate-200 leading-snug">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {formatRelativeTime(item.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
