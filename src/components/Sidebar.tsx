import React from 'react';
import { 
  LayoutDashboard, 
  Receipt, 
  BarChart3, 
  Building2, 
  Plus, 
  X,
  ClipboardCheck,
  LogOut
} from 'lucide-react';
import { Company, AppUser } from '../types';

export type NavTab = 'dashboard' | 'transactions' | 'reports' | 'prestacao_contas' | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  companies: Company[];
  selectedCompanyId: string;
  onSelectCompany: (id: string) => void;
  onNewTransaction: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  currentAppUser: AppUser | null;
  onSystemLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  companies,
  selectedCompanyId,
  onSelectCompany,
  onNewTransaction,
  isOpenMobile,
  onCloseMobile,
  currentAppUser,
  onSystemLogout,
}) => {
  const selectedCompany = companies.find((c) => c.id === selectedCompanyId);

  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Dashboard Geral', icon: LayoutDashboard },
    { id: 'transactions' as NavTab, label: 'Lançamentos & Contas', icon: Receipt },
    { id: 'prestacao_contas' as NavTab, label: 'Prestação de Contas', icon: ClipboardCheck },
    { id: 'reports' as NavTab, label: 'DRE & Relatórios', icon: BarChart3 },
    { id: 'settings' as NavTab, label: 'Configurações', icon: Building2 },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`no-print fixed top-0 bottom-0 left-0 z-50 w-72 bg-blue-900 dark:bg-blue-950 text-white border-r border-blue-800 dark:border-blue-900 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top: Brand Header */}
        <div className="p-5 border-b border-blue-800/80 dark:border-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {selectedCompany?.logoUrl ? (
              <img
                src={selectedCompany.logoUrl}
                alt={selectedCompany.nomeFantasia}
                className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shadow-sm border border-amber-400 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-white text-blue-900 flex items-center justify-center font-bold text-lg shadow-sm border border-amber-400 shrink-0">
                G
              </div>
            )}
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
                Gestão Financeira
              </h1>
              <p className="text-[10px] uppercase font-semibold tracking-wider text-amber-300">
                Multi-Empresas & CNPJs
              </p>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="p-1.5 text-blue-200 hover:text-white lg:hidden rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Company Environment Switcher */}
        <div className="p-4 border-b border-blue-800/80 dark:border-blue-900 bg-blue-950/40 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-blue-200">
            <span>AMBIENTE EMPRESARIAL</span>
            <span className="text-[10px] font-mono font-bold text-amber-300 bg-blue-900 px-1.5 py-0.5 rounded border border-blue-700">
              {companies.length} CNPJs
            </span>
          </div>

          <div className="relative">
            <select
              value={selectedCompanyId}
              onChange={(e) => {
                onSelectCompany(e.target.value);
                if (isOpenMobile) onCloseMobile();
              }}
              className="w-full text-xs font-semibold bg-blue-950 text-white border border-blue-700 rounded-lg p-2 shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              <option value="ALL" className="bg-blue-950 text-white">🏢 Visão Consolidada (Todas)</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id} className="bg-blue-950 text-white">
                  {c.nomeFantasia}
                </option>
              ))}
            </select>
          </div>

          {selectedCompany ? (
            <div className="text-[11px] font-mono text-blue-200 flex items-center gap-1.5 pt-0.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white shadow-xs"
                style={{ backgroundColor: selectedCompany.corTema }}
              />
              <span className="truncate">CNPJ: {selectedCompany.cnpj}</span>
            </div>
          ) : (
            <div className="text-[11px] text-blue-300 pt-0.5">
              Consolidando receitas e despesas
            </div>
          )}
        </div>

        {/* Quick Primary Action */}
        <div className="p-4">
          <button
            onClick={() => {
              onNewTransaction();
              if (isOpenMobile) onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-blue-950 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 rounded-lg shadow-sm hover:shadow transition-all group font-bold"
          >
            <Plus className="w-4 h-4 text-blue-950 group-hover:rotate-90 transition-transform duration-200" />
            <span>Novo Lançamento</span>
          </button>
        </div>

        {/* Navigation Items (Left Sidebar Menu) */}
        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-800 text-white font-semibold border-l-4 border-amber-400 pl-2.5 shadow-xs'
                    : 'text-blue-100 hover:bg-blue-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-blue-300'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Section: Logged-in User Card */}
        {currentAppUser && (
          <div className="p-4 border-t border-blue-800/80 bg-blue-950/60">
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-blue-900/70 border border-blue-800 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-amber-400 text-blue-950 flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                  {(currentAppUser.nomeCompleto || currentAppUser.username)[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white truncate block">
                    {currentAppUser.nomeCompleto}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 truncate block">
                    @{currentAppUser.username} · {currentAppUser.cargo}
                  </span>
                </div>
              </div>
              <button
                onClick={onSystemLogout}
                className="p-1.5 text-blue-200 hover:text-rose-300 hover:bg-blue-800/70 rounded-lg transition-colors shrink-0"
                title="Sair do sistema"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
