import { Calendar, Clock, Edit3, Trash2, UserCheck } from 'lucide-react';
import { Modal } from './Modal';
import { Avatar } from './Avatar';
import { DeadlineBadge, PriorityBadge, StatusBadge } from './Badge';
import { useAuth } from '../hooks/useAuth';

export const TaskDetailsModal = ({
  task,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}) => {
  const { isAdmin } = useAuth();

  if (!task) return null;

  const formatDateTime = (val) => {
    if (!val) return '—';
    return new Date(val).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task.title}
      subtitle={`Task ID: ${task._id}`}
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          <DeadlineBadge dueDate={task.dueDate} status={task.status} />
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Description
          </p>
          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
            {task.description || 'No description provided for this task.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
            <p className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
              Assigned To
            </p>
            {task.assignedTo ? (
              <div className="flex items-center gap-2.5">
                <Avatar name={task.assignedTo.name} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{task.assignedTo.name}</p>
                  <p className="text-xs text-slate-400 truncate">{task.assignedTo.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-xs">Unassigned</p>
            )}
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
            <p className="text-xs text-slate-400 mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              Timeline
            </p>
            <div className="space-y-1 text-xs text-slate-300">
              <p>
                <span className="text-slate-400">Created:</span> {formatDateTime(task.createdAt)}
              </p>
              <p>
                <span className="text-slate-400">Updated:</span> {formatDateTime(task.updatedAt)}
              </p>
            </div>
          </div>
        </div>

        {onStatusChange && (
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-violet-400" />
              Quick Status Update
            </span>
            <div className="flex items-center gap-2">
              {['To Do', 'In Progress', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusChange(task._id, st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    task.status === st
                      ? 'bg-violet-500/25 border-violet-400/50 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.09]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
          <div>
            {isAdmin && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(task);
                }}
                className="btn-danger text-xs py-2 px-3"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Task
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(task);
                }}
                className="btn-primary text-xs py-2 px-3.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Task
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
