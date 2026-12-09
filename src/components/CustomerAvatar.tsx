import { useState } from 'react';
import { getInitials } from '../utils/formatters';

interface CustomerAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASS: Record<NonNullable<CustomerAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

const PALETTES = [
  'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200',
  'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200',
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200',
];

function paletteForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function CustomerAvatar({ name, avatarUrl, size = 'sm' }: CustomerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASS[size]} rounded-lg object-cover shrink-0 border border-slate-200/80 dark:border-slate-700`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASS[size]} ${paletteForName(name)} rounded-lg font-display font-semibold flex items-center justify-center shrink-0 border border-black/5 dark:border-white/10`}
    >
      {getInitials(name)}
    </div>
  );
}
