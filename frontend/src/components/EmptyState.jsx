export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="glass-card p-10 text-center flex flex-col items-center justify-center">
    {Icon && (
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-white/10 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-violet-300" />
      </div>
    )}
    <h3 className="text-base font-semibold text-white">{title}</h3>
    {description && <p className="text-sm text-slate-400 mt-1.5 max-w-sm">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
