import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, Loader2, Mail, Plus, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import { userService } from '../services/userService';
import { Avatar } from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorState, LoadingState } from '../components/LoadingState';
import { Modal } from '../components/Modal';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const TeamPage = () => {
  const { user: currentUser, isAdmin } = useAuth();
  const toast = useToast();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // Add Member modal
  const [addOpen, setAddOpen] = useState(false);
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
  });
  const [creating, setCreating] = useState(false);

  // Remove Member confirmation
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userService.getUsers();
      setMembers(res.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleRoleChange = async (memberId, nextRole) => {
    setUpdatingId(memberId);
    try {
      const res = await userService.updateUser(memberId, { role: nextRole });
      setMembers((prev) =>
        prev.map((m) => (m._id === memberId ? { ...m, role: res.user.role } : m))
      );
      toast.success(`Updated role for ${res.user.name} to ${nextRole}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateMember = async (e) => {
    e.preventDefault();
    if (!newMember.name.trim() || !newMember.email.trim() || newMember.password.length < 6) {
      toast.error('Please enter a valid name, email, and password (min 6 chars).');
      return;
    }
    setCreating(true);
    try {
      const res = await userService.createMember({
        name: newMember.name.trim(),
        email: newMember.email.trim(),
        password: newMember.password,
        role: newMember.role,
      });
      setMembers((prev) => [...prev, res.user]);
      toast.success(`Added ${res.user.name} to the team.`);
      setAddOpen(false);
      setNewMember({ name: '', email: '', password: '', role: 'user' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await userService.deleteUser(removeTarget._id);
      setMembers((prev) => prev.filter((m) => m._id !== removeTarget._id));
      toast.success(`${removeTarget.name} was removed from the team.`);
      setRemoveTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <LoadingState label="Loading team directory..." />;
  if (error) return <ErrorState message={error} onRetry={loadMembers} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Team Members</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {members.length} registered {members.length === 1 ? 'member' : 'members'} in your workspace
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-primary"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </button>
        )}
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members yet"
          description="Invite or add team members to start assigning tasks."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {members.map((member) => {
            const assigned = member.assignedTaskCount || 0;
            const completed = member.completedTaskCount || 0;
            const rate = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
            const isSelf = member._id === currentUser?._id;

            return (
              <div
                key={member._id}
                className="glass-card p-5 flex flex-col justify-between hover:border-violet-400/30 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={member.name} size="lg" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-white truncate">
                            {member.name}
                          </h3>
                          {isSelf && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                          <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{member.email}</span>
                        </p>
                      </div>
                    </div>
                    <RoleBadge role={member.role} />
                  </div>

                  {/* Stats */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
                        Assigned Tasks
                      </span>
                      <p className="font-display text-xl font-bold text-white mt-1">
                        {assigned}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Completed
                      </span>
                      <p className="font-display text-xl font-bold text-white mt-1">
                        {completed}
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-400">Completion Progress</span>
                      <span className="font-semibold text-slate-200">{rate}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Admin Management Footer */}
                {isAdmin && (
                  <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-violet-400" />
                      <select
                        value={member.role}
                        disabled={updatingId === member._id}
                        onChange={(e) => handleRoleChange(member._id, e.target.value)}
                        className="rounded-lg bg-[#090d1f] border border-white/10 px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                        aria-label={`Change role for ${member.name}`}
                      >
                        <option value="user">Member</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(member)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Member Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Team Member"
        subtitle="Create a new team member account in your workspace."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateMember} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
            <input
              type="text"
              value={newMember.name}
              onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
              placeholder="e.g., Jordan Lee"
              className="input-dark"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={newMember.email}
              onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
              placeholder="jordan@company.com"
              className="input-dark"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Initial Password
            </label>
            <input
              type="password"
              value={newMember.password}
              onChange={(e) => setNewMember({ ...newMember, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="input-dark"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Role</label>
            <select
              value={newMember.role}
              onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
              className="input-dark"
            >
              <option value="user">Team Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add Member
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Team Member"
        message={`Remove ${removeTarget?.name} from TaskFlow? Any tasks currently assigned to them will become unassigned.`}
        confirmLabel="Remove Member"
        loading={removing}
      />
    </div>
  );
};
