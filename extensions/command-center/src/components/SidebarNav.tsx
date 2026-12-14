import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  CheckSquare,
  Cpu,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { NavSectionId, OpsSessionUser } from '../types/ops';
import { RoleBadge } from './StatusPrimitives';

export const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'control-plane', label: 'Control Plane', icon: Cpu },
  { id: 'health', label: 'System Health', icon: Activity },
  { id: 'learners', label: 'Learners', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'content', label: 'Content', icon: BookOpen },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'incidents', label: 'Incidents', icon: AlertTriangle },
  { id: 'approvals', label: 'Approvals', icon: CheckSquare },
  { id: 'audit-logs', label: 'Audit Logs', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarNavProps {
  active: NavSectionId;
  user: OpsSessionUser;
  pendingApprovalsCount?: number;
  criticalAlertsCount?: number;
  onSelect: (id: NavSectionId) => void;
  onSignOut: () => void;
}

export function SidebarNav({
  active,
  user,
  pendingApprovalsCount = 0,
  criticalAlertsCount = 0,
  onSelect,
  onSignOut,
}: SidebarNavProps) {
  return (
    <aside className="w-44 shrink-0 bg-[#0D1527] border-r border-slate-800/90 flex flex-col justify-between select-none">
      <div>
        {/* Compact Brand */}
        <div className="px-3 py-3.5 border-b border-slate-800/80 flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-700/90 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-yellow-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-50 truncate">Jifuno Ops</div>
            <div className="text-[10px] text-emerald-400 font-medium">Command Center</div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Command Center Navigation" className="p-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            const badge =
              item.id === 'approvals' && pendingApprovalsCount > 0
                ? { count: pendingApprovalsCount, cls: 'bg-yellow-400/20 text-yellow-300 border-yellow-400/30' }
                : item.id === 'alerts' && criticalAlertsCount > 0
                  ? { count: criticalAlertsCount, cls: 'bg-rose-500/20 text-rose-300 border-rose-500/30' }
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-700/25 text-emerald-200 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold border tabular-nums ${badge.cls}`}
                  >
                    {badge.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Operator Footer */}
      <div className="p-2.5 border-t border-slate-800/80 space-y-2">
        <div className="px-1 space-y-1">
          <div className="text-[11px] font-medium text-slate-200 truncate" title={user.email}>
            {user.displayName}
          </div>
          <RoleBadge role={user.role} />
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 hover:text-slate-100 transition-colors cursor-pointer"
        >
          <LogOut className="w-3 h-3" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
