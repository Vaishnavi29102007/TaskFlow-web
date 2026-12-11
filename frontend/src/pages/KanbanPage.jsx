import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Search } from 'lucide-react';
import { taskService } from '../services/taskService';
import { userService } from '../services/userService';
import { Avatar } from '../components/Avatar';
import { DeadlineBadge, PriorityBadge } from '../components/Badge';
import { ConfirmModal } from '../components/ConfirmModal';
import { ErrorState, LoadingState } from '../components/LoadingState';
import { TaskDetailsModal } from '../components/TaskDetailsModal';
import { TaskFormModal } from '../components/TaskFormModal';
import { useToast } from '../hooks/useToast';

const COLUMNS = [
  {
    id: 'To Do',
    title: 'To Do',
    dot: 'bg-slate-400',
    accent: 'border-slate-500/25',
  },
  {
    id: 'In Progress',
    title: 'In Progress',
    dot: 'bg-violet-400',
    accent: 'border-violet-500/30',
  },
  {
    id: 'Completed',
    title: 'Completed',
    dot: 'bg-emerald-400',
    accent: 'border-emerald-500/30',
  },
];

const KanbanCard = ({ task, onOpenDetails, isOverlay = false }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task._id,
    data: { type: 'Task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl bg-[#101633]/95 border p-3.5 transition-all select-none ${
        isDragging
          ? 'opacity-40 border-violet-400/50 scale-[0.98]'
          : isOverlay
          ? 'border-violet-400/70 shadow-2xl shadow-violet-600/30 rotate-1 cursor-grabbing'
          : 'border-white/[0.08] hover:border-violet-400/35 hover:bg-[#141b3d]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-1 rounded-md text-slate-500 hover:text-slate-200 hover:bg-white/10 cursor-grab active:cursor-grabbing"
          aria-label="Drag task"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </div>

      <h4
        onClick={() => onOpenDetails?.(task)}
        className="mt-2.5 text-sm font-semibold text-white hover:text-violet-200 cursor-pointer leading-snug"
      >
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1 text-xs text-slate-400 line-clamp-2">{task.description}</p>
      )}

      <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <DeadlineBadge dueDate={task.dueDate} status={task.status} />

        {task.assignedTo ? (
          <div className="flex items-center gap-1.5 min-w-0">
            <Avatar name={task.assignedTo.name} size="xs" />
            <span className="text-[11px] text-slate-300 truncate max-w-[85px]">
              {task.assignedTo.name.split(' ')[0]}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-slate-500">Unassigned</span>
        )}
      </div>
    </div>
  );
};

const KanbanColumn = ({ column, tasks, onOpenDetails }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'Column', status: column.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`glass-card flex flex-col min-h-[520px] p-4 border transition-colors ${
        isOver ? 'border-violet-400/60 bg-violet-500/[0.06]' : column.accent
      }`}
    >
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          <span className={`w-2.5 h-2.5 rounded-full ${column.dot}`} />
          <h3 className="font-display text-sm font-bold text-white">{column.title}</h3>
        </div>
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.06] text-slate-300">
          {tasks.length}
        </span>
      </div>

      <SortableContext
        items={tasks.map((t) => t._id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 space-y-3">
          {tasks.length === 0 ? (
            <div className="h-32 rounded-xl border border-dashed border-white/10 flex items-center justify-center text-xs text-slate-500">
              Drop tasks into {column.title}
            </div>
          ) : (
            tasks.map((task) => (
              <KanbanCard
                key={task._id}
                task={task}
                onOpenDetails={onOpenDetails}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
};

export const KanbanPage = () => {
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [activeTask, setActiveTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchBoardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, usersRes] = await Promise.all([
        taskService.getTasks(),
        userService.getUsers(),
      ]);
      setTasks(tasksRes.tasks || []);
      setMembers(usersRes.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoardData();
  }, [fetchBoardData]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        !search.trim() ||
        t.title.toLowerCase().includes(search.trim().toLowerCase());
      const matchesPriority =
        priorityFilter === 'all' || t.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  const tasksByColumn = useMemo(() => {
    const grouped = { 'To Do': [], 'In Progress': [], Completed: [] };
    for (const task of filteredTasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [filteredTasks]);

  const handleDragStart = (event) => {
    const task = tasks.find((t) => t._id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    // Determine target column status
    let targetStatus = null;
    if (['To Do', 'In Progress', 'Completed'].includes(over.id)) {
      targetStatus = over.id;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (overTask) targetStatus = overTask.status;
    }

    if (!targetStatus || targetStatus === draggedTask.status) {
      return;
    }

    const previousTasks = tasks;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        t._id === draggedTask._id ? { ...t, status: targetStatus } : t
      )
    );

    try {
      const res = await taskService.updateTaskStatus(draggedTask._id, targetStatus);
      setTasks((prev) =>
        prev.map((t) => (t._id === draggedTask._id ? res.task : t))
      );
      toast.success(`Moved "${draggedTask.title}" to ${targetStatus}`);
    } catch (err) {
      setTasks(previousTasks);
      toast.error(err.message || 'Failed to update task status.');
    }
  };

  const handleSaveTask = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTask) {
        const res = await taskService.updateTask(editingTask._id, payload);
        setTasks((prev) => prev.map((t) => (t._id === editingTask._id ? res.task : t)));
        toast.success('Task updated.');
      } else {
        const res = await taskService.createTask(payload);
        setTasks((prev) => [res.task, ...prev]);
        toast.success('Task created.');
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
      if (detailsTask?._id === taskId) setDetailsTask(res.task);
      toast.success(`Moved to ${nextStatus}`);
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
      toast.success('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading Kanban board..." />;
  if (error) return <ErrorState message={error} onRetry={fetchBoardData} />;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="glass-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter board by title..."
              className="input-dark pl-10"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input-dark w-auto"
          >
            <option value="all">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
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
          Add Task
        </button>
      </div>

      {/* Kanban Columns */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={tasksByColumn[col.id]}
              onOpenDetails={(task) => setDetailsTask(task)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <KanbanCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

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
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        loading={deleting}
      />
    </div>
  );
};
