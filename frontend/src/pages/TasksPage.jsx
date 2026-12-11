import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { userService } from '../services/userService';
import { Avatar } from '../components/Avatar';
import { DeadlineBadge, PriorityBadge, StatusBadge } from '../components/Badge';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorState, LoadingState } from '../components/LoadingState';
import { TaskDetailsModal } from '../components/TaskDetailsModal';
import { TaskFormModal } from '../components/TaskFormModal';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const TasksPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  // Filter & sort state
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    priority: 'all',
    assignedTo: 'all',
    deadline: 'all',
    sort: 'newest',
  });

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [detailsTask, setDetailsTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMembers = useCallback(async () => {
    try {
      const res = await userService.getUsers();
      setMembers(res.users || []);
    } catch {
      // Non-fatal if user directory fails
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskService.getTasks(filters);
      setTasks(res.tasks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const handleSaveTask = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTask) {
        const res = await taskService.updateTask(editingTask._id, payload);
        setTasks((prev) => prev.map((t) => (t._id === editingTask._id ? res.task : t)));
        toast.success('Task updated successfully.');
      } else {
        const res = await taskService.createTask(payload);
        setTasks((prev) => [res.task, ...prev]);
        toast.success('Task created successfully.');
      }
      setFormOpen(false);
      setEditingTask(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    try {
      const res = await taskService.updateTaskStatus(taskId, nextStatus);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.task : t)));
      if (detailsTask?._id === taskId) {
        setDetailsTask(res.task);
      }
      toast.success(`Status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(deleteTarget._id);
      setTasks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      toast.success('Task deleted permanently.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      priority: 'all',
      assignedTo: 'all',
      deadline: 'all',
      sort: 'newest',
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.assignedTo !== 'all' ||
    filters.deadline !== 'all' ||
    filters.sort !== 'newest';

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {isAdmin ? 'All Workspace Tasks' : 'My Assigned Tasks'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} matching current filters
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl bg-white/[0.04] border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-violet-500/25 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Card view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-violet-500/25 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search tasks by title..."
              className="input-dark pl-10"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="input-dark"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="input-dark"
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            value={filters.deadline}
            onChange={(e) => setFilters({ ...filters, deadline: e.target.value })}
            className="input-dark"
            aria-label="Filter by deadline"
          >
            <option value="all">Any Deadline</option>
            <option value="overdue">Overdue</option>
            <option value="today">Due Today</option>
            <option value="week">Due Within 7 Days</option>
            <option value="upcoming">All Upcoming</option>
          </select>

          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            className="input-dark"
            aria-label="Sort tasks"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="dueDate_asc">Sort: Due Date (Soonest)</option>
            <option value="dueDate_desc">Sort: Due Date (Latest)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {isAdmin ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Assignee:</span>
              <select
                value={filters.assignedTo}
                onChange={(e) => setFilters({ ...filters, assignedTo: e.target.value })}
                className="input-dark py-1.5 px-3 text-xs w-auto min-w-[180px]"
              >
                <option value="all">All Team Members</option>
                <option value="unassigned">Unassigned</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-xs text-slate-400">Showing tasks assigned to you</span>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Task List / Grid */}
      {loading ? (
        <LoadingState label="Fetching tasks from database..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTasks} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search and filter criteria.'
              : 'Get started by creating your first task.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" onClick={resetFilters} className="btn-secondary">
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setFormOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="w-4 h-4" />
                Create First Task
              </button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tasks.map((task) => (
            <div
              key={task._id}
              className="glass-card p-5 flex flex-col justify-between hover:border-violet-400/35 transition-all group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <StatusBadge status={task.status} />
                  <PriorityBadge priority={task.priority} />
                </div>

                <h3
                  onClick={() => setDetailsTask(task)}
                  className="mt-3 text-base font-semibold text-white group-hover:text-violet-200 cursor-pointer line-clamp-2 transition-colors"
                >
                  {task.title}
                </h3>

                <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 min-h-[2rem]">
                  {task.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <DeadlineBadge dueDate={task.dueDate} status={task.status} />
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(task.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {task.assignedTo ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={task.assignedTo.name} size="xs" />
                      <span className="text-xs text-slate-300 truncate">
                        {task.assignedTo.name}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Unassigned</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailsTask(task)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/10 transition-colors"
                      title="View details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-white/10 transition-colors"
                      title="Edit task"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5">Task</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Assignee</th>
                <th className="py-3.5 px-4">Deadline</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {tasks.map((task) => (
                <tr key={task._id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3.5 px-5 max-w-xs">
                    <button
                      type="button"
                      onClick={() => setDetailsTask(task)}
                      className="font-semibold text-white hover:text-violet-300 text-left truncate block w-full"
                    >
                      {task.title}
                    </button>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      Created {new Date(task.createdAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      className="rounded-lg bg-white/[0.05] border border-white/10 px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="py-3.5 px-4">
                    {task.assignedTo ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={task.assignedTo.name} size="xs" />
                        <span className="text-xs text-slate-200">{task.assignedTo.name}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <DeadlineBadge dueDate={task.dueDate} status={task.status} />
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailsTask(task)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/10"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setFormOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-white/10"
                        title="Edit task"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(task)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Delete task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <TaskFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        members={members}
        submitting={submitting}
      />

      <TaskDetailsModal
        task={detailsTask}
        isOpen={Boolean(detailsTask)}
        onClose={() => setDetailsTask(null)}
        onEdit={(task) => {
          setEditingTask(task);
          setFormOpen(true);
        }}
        onDelete={(task) => setDeleteTarget(task)}
        onStatusChange={handleStatusChange}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleting}
      />
    </div>
  );
};
