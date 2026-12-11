const PALETTE = [
  'from-violet-500 to-indigo-600',
  'from-cyan-500 to-blue-600',
  'from-fuchsia-500 to-pink-600',
  'from-indigo-500 to-cyan-500',
  'from-emerald-500 to-teal-600',
];

export const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const Avatar = ({ name, size = 'md' }) => {
  const index =
    String(name || '')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % PALETTE.length;

  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  return (
    <div
      className={`${sizeMap[size]} rounded-full bg-gradient-to-br ${PALETTE[index]} flex items-center justify-center font-bold text-white shadow-md ring-2 ring-white/10 shrink-0`}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
};
