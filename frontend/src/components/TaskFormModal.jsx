import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { useAuth } from '../hooks/useAuth';

const toDateInputValue = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export const TaskFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  members = [],
  submitting = false,
}) => {
  const { user, isAdmin } = useAuth();
  const isEditing = Boolean(initialTask);

  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'To Do',
    assignedTo: '',
    dueDate: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialTask) {
        setForm({
          title: initialTask.title || '',
          description: initialTask.description || '',
          priority: initialTask.priority || 'Medium',
          status: initialTask.status || 'To Do',
          assignedTo: initialTask.assignedTo?._id || initialTask.assignedTo || '',
          dueDate: toDateInputValue(initialTask.dueDate),
        });
      } else {
        setForm({
          title: '',
          description: '',
          priority: 'Medium',
          status: 'To Do',
          assignedTo: isAdmin ? '' : user?._id || '',
          dueDate: '',
        });
      }
      setErrors({});
    }
  }, [isOpen, initialTask, isAdmin, user]);

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate ? `${form.dueDate}T12:00:00.000Z` : null,
    };

    if (isAdmin) {
      payload.assignedTo = form.assignedTo || null;
    } else if (!isEditing) {
      payload.assignedTo = user?._id;
    }

    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'Create New Task'}
      subtitle={
        isEditing
          ? 'Update task details, deadline, or status.'
          : 'Add a new task to your TaskFlow workspace.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Task Title <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Finalize Q4 API documentation"
            className="input-dark"
            maxLength={150}
          />
          {errors.title && <p className="text-xs text-rose-400 mt-1">{errors.title}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Description
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Add context, acceptance criteria, or links..."
            className="input-dark resize-none"
            maxLength={2000}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="input-dark"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-dark"
            >
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="input-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Assigned Member
            </label>
            {isAdmin ? (
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className="input-dark"
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name} ({member.role === 'admin' ? 'Admin' : 'Member'})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                disabled
                value={`${user?.name || 'You'} (Self-assigned)`}
                className="input-dark opacity-70 cursor-not-allowed"
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
          <button type="button" onClick={onClose} disabled={submitting} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEditing ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
