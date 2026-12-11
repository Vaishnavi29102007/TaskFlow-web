import { AlertTriangle, CheckCircle2, Clock, Flag, Shield, User } from 'lucide-react';

export const PriorityBadge = ({ priority }) => {
  const styles = {
    High: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Low: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[priority] || styles.Medium
      }`}
    >
      <Flag className="w-3 h-3" />
      {priority}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const styles = {
    'To Do': 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    'In Progress': 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    Completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] || styles['To Do']
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'Completed'
            ? 'bg-emerald-400'
            : status === 'In Progress'
            ? 'bg-violet-400 animate-pulse'
            : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        isAdmin
          ? 'bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 text-violet-200 border-violet-400/35'
          : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25'
      }`}
    >
      {isAdmin ? <Shield className="w-3 h-3 text-violet-300" /> : <User className="w-3 h-3" />}
      {isAdmin ? 'Admin' : 'Member'}
    </span>
  );
};

export const getDeadlineMeta = (dueDate, status) => {
  if (!dueDate) {
    return { label: 'No deadline', tone: 'neutral', isOverdue: false, isUrgent: false };
  }

  const due = new Date(dueDate);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diffDays = Math.round((startDue - startToday) / (1000 * 60 * 60 * 24));

  const formatted = due.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: due.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });

  if (status === 'Completed') {
    return { label: formatted, tone: 'completed', isOverdue: false, isUrgent: false };
  }
  if (diffDays < 0) {
    return {
      label: `Overdue (${formatted})`,
      tone: 'overdue',
      isOverdue: true,
      isUrgent: true,
    };
  }
  if (diffDays === 0) {
    return { label: 'Due Today', tone: 'urgent', isOverdue: false, isUrgent: true };
  }
  if (diffDays <= 2) {
    return { label: `Due in ${diffDays}d (${formatted})`, tone: 'soon', isOverdue: false, isUrgent: true };
  }
  return { label: formatted, tone: 'normal', isOverdue: false, isUrgent: false };
};

export const DeadlineBadge = ({ dueDate, status }) => {
  const meta = getDeadlineMeta(dueDate, status);

  const toneStyles = {
    overdue: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    urgent: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    soon: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
    completed: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    normal: 'bg-white/[0.05] text-slate-300 border-white/10',
    neutral: 'bg-white/[0.03] text-slate-500 border-white/[0.06]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        toneStyles[meta.tone]
      }`}
    >
      {meta.isOverdue ? (
        <AlertTriangle className="w-3 h-3" />
      ) : status === 'Completed' ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : (
        <Clock className="w-3 h-3" />
      )}
      {meta.label}
    </span>
  );
};
