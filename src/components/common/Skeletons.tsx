import React from 'react';

/**
 * Lightweight skeleton loaders shown while lazy screens load.
 * Uses only the app's semantic colour tokens (bg-app-surface, bg-app-card,
 * border-app-line) so they follow the active grade theme.
 * Pulse animation is disabled for users who prefer reduced motion.
 */

const Block: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-2xl bg-app-surface animate-pulse motion-reduce:animate-none ${className}`} />
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`rounded-3xl border border-app-line bg-app-card p-4 space-y-3 ${className}`}>{children}</div>
);

const Shell: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div
    className="min-h-screen bg-app-bg p-4 space-y-4 max-w-md mx-auto"
    role="status"
    aria-busy="true"
    aria-label={label}
  >
    {children}
    <span className="sr-only">{label}</span>
  </div>
);

export const HomeSkeleton: React.FC = () => (
  <Shell label="Loading home">
    <div className="flex items-center gap-3">
      <Block className="h-12 w-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <Block className="h-4 w-1/2" />
        <Block className="h-3 w-1/3" />
      </div>
    </div>
    <Card>
      <Block className="h-5 w-2/3" />
      <Block className="h-24 w-full" />
    </Card>
    <div className="grid grid-cols-2 gap-3">
      {[0, 1, 2, 3].map(i => (
        <Card key={i}>
          <Block className="h-10 w-10 rounded-xl" />
          <Block className="h-4 w-3/4" />
        </Card>
      ))}
    </div>
  </Shell>
);

export const QuizSkeleton: React.FC = () => (
  <Shell label="Loading lesson">
    <Block className="h-3 w-full rounded-full" />
    <Card>
      <Block className="h-5 w-5/6" />
      <Block className="h-5 w-2/3" />
    </Card>
    {[0, 1, 2, 3].map(i => (
      <Block key={i} className="h-14 w-full" />
    ))}
    <Block className="h-14 w-full rounded-full" />
  </Shell>
);

export const ParentDashboardSkeleton: React.FC = () => (
  <Shell label="Loading parent dashboard">
    <Block className="h-6 w-1/2" />
    <div className="grid grid-cols-3 gap-3">
      {[0, 1, 2].map(i => (
        <Card key={i}>
          <Block className="h-6 w-1/2" />
          <Block className="h-3 w-3/4" />
        </Card>
      ))}
    </div>
    <Card>
      <Block className="h-4 w-1/3" />
      <Block className="h-32 w-full" />
    </Card>
    <Card>
      {[0, 1, 2].map(i => (
        <Block key={i} className="h-4 w-full" />
      ))}
    </Card>
  </Shell>
);

export const AdminDashboardSkeleton: React.FC = () => (
  <Shell label="Loading admin dashboard">
    <Block className="h-6 w-1/3" />
    <div className="grid grid-cols-2 gap-3">
      {[0, 1, 2, 3].map(i => (
        <Card key={i}>
          <Block className="h-3 w-1/2" />
          <Block className="h-6 w-2/3" />
        </Card>
      ))}
    </div>
    <Card>
      {[0, 1, 2, 3, 4].map(i => (
        <Block key={i} className="h-8 w-full" />
      ))}
    </Card>
  </Shell>
);
