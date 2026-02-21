import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  Music,
  FileText,
  AlertTriangle,
  LogOut,
  Disc3,
  Search,
  Settings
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
    { path: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { path: '/search', icon: Search, label: t('search.title') },
    { path: '/partners', icon: Users, label: t('nav.partners') },
    { path: '/catalogs', icon: FolderOpen, label: t('nav.catalogs') },
    { path: '/phonograms', icon: Music, label: t('nav.phonograms') },
    { path: '/settlements', icon: FileText, label: t('nav.settlements') },
    { path: '/validation', icon: AlertTriangle, label: t('nav.validation') },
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

      {/* Navigation */}
      <nav className="sidebar-nav flex-1">
        {navItems.map((item) => (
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
        ))}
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
          {t('nav.logout')}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
