import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  LayoutDashboard,
  Users,
  User,
  FolderOpen,
  Music,
  AlertTriangle,
  LogOut,
  Disc3,
  Search,
  Upload,
  Shield,
  FileText,
  Bell,
  BarChart3,
  FilePenLine
} from 'lucide-react';

const Sidebar = () => {
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Panel Principal' },
    { path: '/search', icon: Search, label: 'Búsqueda' },
    { divider: true, label: 'Entidades' },
    { path: '/partners', icon: Users, label: 'Socios' },
    { path: '/artists', icon: User, label: 'Artistas' },
    { path: '/catalogs', icon: FolderOpen, label: 'Catálogos' },
    { path: '/phonograms', icon: Music, label: 'Fonogramas' },
    { divider: true, label: 'Herramientas' },
    { path: '/import', icon: Upload, label: 'Importar Excel' },
    { path: '/integrity', icon: Shield, label: 'Validación' },
    { path: '/alerts', icon: Bell, label: 'Alertas' },
    { divider: true, label: 'Reportes' },
    { path: '/reports', icon: FileText, label: 'Cuatrimestral' },
    { path: '/smart-reports', icon: BarChart3, label: 'Inteligentes' },
    { path: '/templates', icon: FilePenLine, label: 'Plantillas PDF' },
  ];

  return (
    <div className="sidebar-wrapper sidebar" data-testid="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[hsl(217,91%,60%)] flex items-center justify-center">
            <Disc3 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg font-['Outfit']">PRODUCE</h1>
            <p className="text-xs text-blue-300/70">Panamá</p>
          </div>
        </div>
      </div>

      {/* Spotlight Shortcut */}
      <div className="px-4 py-2">
        <button
          onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-200/70 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
        >
          <Search className="w-4 h-4" />
          <span className="flex-1 text-left">Buscar...</span>
          <div className="flex items-center gap-0.5 text-xs">
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">⌘</kbd>
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">K</kbd>
          </div>
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav flex-1 overflow-y-auto">
        {navItems.map((item, index) => 
          item.divider ? (
            <div key={index} className="px-4 py-2 mt-2">
              <span className="text-xs font-semibold text-blue-300/50 uppercase tracking-wider">
                {item.label}
              </span>
            </div>
          ) : (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-nav-item ${isActive ? 'active' : ''}`
              }
              data-testid={`nav-${item.path.slice(1)}`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </NavLink>
          )
        )}
      </nav>

      {/* User Section */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-[hsl(217,91%,60%)] flex items-center justify-center">
            <span className="text-white font-semibold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-medium truncate">{user?.name || 'Usuario'}</p>
            <p className="text-blue-300/70 text-xs truncate">{user?.email}</p>
          </div>
        </div>
        
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-blue-200/80 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          data-testid="logout-btn"
        >
          <LogOut className="w-4 h-4" />
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
