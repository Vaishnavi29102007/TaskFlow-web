import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListChecks,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { Avatar } from '../components/Avatar';
import {
  DeadlineBadge,
  PriorityBadge,
  StatusBadge,
  getDeadlineMeta,
} from '../components/Badge';
import { EmptyState } from '../components/EmptyState';
import { ErrorState, LoadingState } from '../components/LoadingState';
import { TaskDetailsModal } from '../components/TaskDetailsModal';
import { useToast } from '../hooks/useToast';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toDateKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const DeadlinesPage = () => {
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline' | 'calendar'
  const [selectedTask, setSelectedTask] = useState(null);

  const [calendarDate, setCalendarDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const loadDeadlines = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskService.getTasks({ sort: 'dueDate_asc' });
      setTasks(res.tasks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeadlines();
  }, [loadDeadlines]);

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      const res = await taskService.updateTaskStatus(taskId, nextStatus);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.task : t)));
      if (selectedTask?._id === taskId) setSelectedTask(res.task);
      toast.success(`Task marked ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const { overdueTasks, urgentTasks, upcomingTasks, completedDatedTasks } = useMemo(() => {
    const overdue = [];
    const urgent = [];
    const upcoming = [];
    const completed = [];

    const withDates = tasks
      .filter((t) => Boolean(t.dueDate))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    for (const task of withDates) {
      if (task.status === 'Completed') {
        completed.push(task);
        continue;
      }
      const meta = getDeadlineMeta(task.dueDate, task.status);
      if (meta.isOverdue) {
        overdue.push(task);
      } else if (meta.isUrgent) {
        urgent.push(task);
      } else {
        upcoming.push(task);
      }
    }

    return {
      overdueTasks: overdue,
      urgentTasks: urgent,
      upcomingTasks: upcoming,
      completedDatedTasks: completed,
    };
  }, [tasks]);

  // Calendar Grid Computation
  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const tasksByDay = new Map();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const key = toDateKey(task.dueDate);
      if (!tasksByDay.has(key)) tasksByDay.set(key, []);
      tasksByDay.get(key).push(task);
    }

    const cells = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      const key = toDateKey(dateObj);
      cells.push({
        empty: false,
        day,
        key,
        isToday: key === toDateKey(new Date()),
        dayTasks: tasksByDay.get(key) || [],
      });
    }
    return cells;
  }, [calendarDate, tasks]);

  if (loading) return <LoadingState label="Loading task deadlines..." />;
  if (error) return <ErrorState message={error} onRetry={loadDeadlines} />;

  const renderSection = (title, items, accentBorder, icon) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-display text-base font-bold text-white">
            {title} ({items.length})
          </h3>
        </div>
        <div className="space-y-2.5">
          {items.map((task) => (
            <div
              key={task._id}
              onClick={() => setSelectedTask(task)}
              className={`glass-card p-4 border-l-4 ${accentBorder} hover:bg-white/[0.06] cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-white">{task.title}</p>
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                </div>
                {task.description && (
                  <p className="text-xs text-slate-400 line-clamp-1">{task.description}</p>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {task.assignedTo && (
                  <div className="flex items-center gap-1.5">
                    <Avatar name={task.assignedTo.name} size="xs" />
                    <span className="text-xs text-slate-300 hidden md:inline">
                      {task.assignedTo.name}
                    </span>
                  </div>
                )}
                <DeadlineBadge dueDate={task.dueDate} status={task.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Deadlines &amp; Schedule
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {overdueTasks.length} overdue &bull; {urgentTasks.length} urgent &bull;{' '}
            {upcomingTasks.length} upcoming
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white/[0.04] border border-white/10 p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === 'timeline'
                ? 'bg-violet-500/25 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === 'calendar'
                ? 'bg-violet-500/25 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            Calendar
          </button>
        </div>
      </div>

      {tasks.filter((t) => t.dueDate).length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="No scheduled deadlines"
          description="Tasks with due dates will appear here sorted chronologically and on the monthly calendar."
        />
      ) : viewMode === 'timeline' ? (
        <div className="space-y-8">
          {renderSection(
            'Overdue Tasks',
            overdueTasks,
            'border-l-rose-500',
            <AlertTriangle className="w-5 h-5 text-rose-400" />
          )}
          {renderSection(
            'Urgent (Due Today or Within 48h)',
            urgentTasks,
            'border-l-amber-400',
            <Clock className="w-5 h-5 text-amber-400" />
          )}
          {renderSection(
            'Upcoming Deadlines',
            upcomingTasks,
            'border-l-cyan-400',
            <CalendarIcon className="w-5 h-5 text-cyan-400" />
          )}
          {renderSection(
            'Completed With Deadlines',
            completedDatedTasks,
            'border-l-emerald-500',
            <ListChecks className="w-5 h-5 text-emerald-400" />
          )}
        </div>
      ) : (
        <div className="glass-card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display text-lg font-bold text-white">
              {calendarDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCalendarDate(
                    new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1)
                  )
                }
                className="btn-secondary p-2"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarDate(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarDate(
                    new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1)
                  )
                }
                className="btn-secondary p-2"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400 mb-2">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell) =>
              cell.empty ? (
                <div
                  key={cell.key}
                  className="min-h-[92px] rounded-xl bg-white/[0.015] border border-white/[0.03]"
                />
              ) : (
                <div
                  key={cell.key}
                  className={`min-h-[92px] rounded-xl p-2 border transition-colors ${
                    cell.isToday
                      ? 'bg-violet-500/10 border-violet-400/50'
                      : 'bg-white/[0.025] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-semibold ${
                        cell.isToday ? 'text-violet-300' : 'text-slate-300'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {cell.dayTasks.slice(0, 3).map((t) => {
                      const meta = getDeadlineMeta(t.dueDate, t.status);
                      const pillStyle =
                        t.status === 'Completed'
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/30'
                          : meta.isOverdue
                          ? 'bg-rose-500/25 text-rose-200 border-rose-500/40'
                          : 'bg-violet-500/20 text-violet-100 border-violet-500/30';
                      return (
                        <button
                          key={t._id}
                          type="button"
                          onClick={() => setSelectedTask(t)}
                          className={`w-full text-left truncate text-[10px] font-medium px-1.5 py-0.5 rounded border ${pillStyle} hover:brightness-125`}
                          title={t.title}
                        >
                          {t.title}
                        </button>
                      );
                    })}
                    {cell.dayTasks.length > 3 && (
                      <p className="text-[10px] text-slate-400 pl-1">
                        +{cell.dayTasks.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      <TaskDetailsModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
};
