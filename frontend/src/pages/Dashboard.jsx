import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
  Users,
  FolderOpen,
  Music,
  AlertTriangle,
  FileText,
  DollarSign,
  Plus,
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/dashboard/metrics`);
      setMetrics(response.data);
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
      toast.error('Error al cargar métricas');
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    {
      title: t('dashboard.totalPartners'),
      value: metrics?.total_partners || 0,
      icon: Users,
      color: 'bg-blue-500',
      lightColor: 'bg-blue-50',
      path: '/partners'
    },
    {
      title: t('dashboard.totalCatalogs'),
      value: metrics?.total_catalogs || 0,
      icon: FolderOpen,
      color: 'bg-emerald-500',
      lightColor: 'bg-emerald-50',
      path: '/catalogs'
    },
    {
      title: t('dashboard.totalPhonograms'),
      value: metrics?.total_phonograms || 0,
      icon: Music,
      color: 'bg-violet-500',
      lightColor: 'bg-violet-50',
      path: '/phonograms'
    },
    {
      title: t('dashboard.phonogramsWithoutIsrc'),
      value: metrics?.phonograms_without_isrc || 0,
      icon: AlertTriangle,
      color: 'bg-amber-500',
      lightColor: 'bg-amber-50',
      path: '/validation',
      highlight: (metrics?.phonograms_without_isrc || 0) > 0
    },
    {
      title: t('dashboard.pendingSettlements'),
      value: metrics?.pending_settlements || 0,
      icon: FileText,
      color: 'bg-rose-500',
      lightColor: 'bg-rose-50',
      path: '/settlements'
    },
    {
      title: t('dashboard.pendingAmount'),
      value: `$${(metrics?.pending_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'bg-cyan-500',
      lightColor: 'bg-cyan-50',
      path: '/settlements'
    }
  ];

  const quickActions = [
    { label: t('partners.addNew'), icon: Users, path: '/partners', action: 'create' },
    { label: t('catalogs.addNew'), icon: FolderOpen, path: '/catalogs', action: 'create' },
    { label: t('phonograms.addNew'), icon: Music, path: '/phonograms', action: 'create' },
    { label: t('settlements.generateNew'), icon: FileText, path: '/settlements', action: 'generate' }
  ];

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="spinner w-10 h-10" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Header title={t('dashboard.title')} />
      
      <div className="p-6" data-testid="dashboard-content">
        {/* Welcome Banner */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-[hsl(213,50%,20%)] to-[hsl(217,91%,40%)] text-white">
          <h2 className="text-2xl font-bold font-['Outfit'] mb-2">
            {t('dashboard.welcome')}, {user?.name?.split(' ')[0] || 'Usuario'}
          </h2>
          <p className="text-blue-100 text-sm">
            Sistema de Gestión Interna - PRODUCE Panamá
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="dashboard-grid mb-8" data-testid="metrics-grid">
          {metricCards.map((card, index) => (
            <Card
              key={index}
              className={`metric-card card-hover cursor-pointer border-0 shadow-sm ${
                card.highlight ? 'ring-2 ring-amber-400' : ''
              }`}
              onClick={() => navigate(card.path)}
              data-testid={`metric-card-${index}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">
                      {card.title}
                    </p>
                    <p className="text-3xl font-bold text-[hsl(213,50%,15%)] font-['Outfit']">
                      {card.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-xl ${card.lightColor}`}>
                    <card.icon className={`w-6 h-6 ${card.color.replace('bg-', 'text-')}`} />
                  </div>
                </div>
                {card.highlight && (
                  <div className="mt-3 flex items-center gap-1 text-amber-600 text-xs font-medium">
                    <AlertTriangle className="w-3 h-3" />
                    Requiere atención
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-[hsl(213,50%,15%)] mb-4 font-['Outfit']">
            {t('dashboard.quickActions')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => navigate(action.path, { state: { action: action.action } })}
                className="quick-action-card text-left"
                data-testid={`quick-action-${index}`}
              >
                <div className="quick-action-icon">
                  <action.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[hsl(213,50%,15%)]">{action.label}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    {t('common.create')} <ArrowRight className="w-3 h-3" />
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                Resumen del Sistema
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">Socios Activos</span>
                  <span className="font-semibold">{metrics?.total_partners || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">Catálogos Registrados</span>
                  <span className="font-semibold">{metrics?.total_catalogs || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">Fonogramas Totales</span>
                  <span className="font-semibold">{metrics?.total_phonograms || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Alertas del Sistema
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(metrics?.phonograms_without_isrc || 0) > 0 && (
                  <div 
                    className="p-3 rounded-lg bg-amber-50 border border-amber-200 cursor-pointer hover:bg-amber-100 transition-colors"
                    onClick={() => navigate('/validation')}
                  >
                    <p className="text-sm font-medium text-amber-800">
                      {metrics?.phonograms_without_isrc} fonogramas sin ISRC
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                      Haga clic para revisar y corregir
                    </p>
                  </div>
                )}
                {(metrics?.pending_settlements || 0) > 0 && (
                  <div 
                    className="p-3 rounded-lg bg-blue-50 border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors"
                    onClick={() => navigate('/settlements')}
                  >
                    <p className="text-sm font-medium text-blue-800">
                      {metrics?.pending_settlements} liquidaciones pendientes
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Monto total: ${(metrics?.pending_amount || 0).toLocaleString()}
                    </p>
                  </div>
                )}
                {(metrics?.phonograms_without_isrc || 0) === 0 && (metrics?.pending_settlements || 0) === 0 && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                    <p className="text-sm font-medium text-emerald-800">
                      Todo en orden
                    </p>
                    <p className="text-xs text-emerald-600 mt-1">
                      No hay alertas pendientes
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
