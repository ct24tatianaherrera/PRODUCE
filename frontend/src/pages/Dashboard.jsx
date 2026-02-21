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
  Users, User, FolderOpen, Music, AlertTriangle, Plus, ArrowRight,
  TrendingUp, Upload, Shield, FileText, Command, Search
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
      title: 'Total Socios',
      value: metrics?.total_partners || 0,
      icon: Users,
      color: 'bg-blue-500',
      lightColor: 'bg-blue-50',
      path: '/partners'
    },
    {
      title: 'Total Artistas',
      value: metrics?.total_artists || 0,
      icon: User,
      color: 'bg-purple-500',
      lightColor: 'bg-purple-50',
      path: '/artists'
    },
    {
      title: 'Total Catálogos',
      value: metrics?.total_catalogs || 0,
      icon: FolderOpen,
      color: 'bg-emerald-500',
      lightColor: 'bg-emerald-50',
      path: '/catalogs'
    },
    {
      title: 'Total Fonogramas',
      value: metrics?.total_phonograms || 0,
      icon: Music,
      color: 'bg-violet-500',
      lightColor: 'bg-violet-50',
      path: '/phonograms'
    }
  ];

  const alertCards = [
    {
      title: 'Fonogramas sin ISRC',
      value: metrics?.phonograms_without_isrc || 0,
      icon: AlertTriangle,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      path: '/integrity',
      show: (metrics?.phonograms_without_isrc || 0) > 0
    },
    {
      title: 'Socios sin Banco',
      value: metrics?.partners_without_bank || 0,
      icon: Users,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      path: '/integrity',
      show: (metrics?.partners_without_bank || 0) > 0
    },
    {
      title: 'Artistas sin Fonogramas',
      value: metrics?.artists_without_phonograms || 0,
      icon: User,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      path: '/integrity',
      show: (metrics?.artists_without_phonograms || 0) > 0
    }
  ];

  const quickActions = [
    { label: 'Importar Excel', icon: Upload, path: '/import', description: 'Carga masiva de datos' },
    { label: 'Validar Datos', icon: Shield, path: '/integrity', description: 'Verificar integridad' },
    { label: 'Generar Reporte', icon: FileText, path: '/reports', description: 'Reporte cuatrimestral' }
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
      <Header title="Panel Principal" />
      
      <div className="p-6" data-testid="dashboard-content">
        {/* Welcome Banner */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-[hsl(213,50%,20%)] to-[hsl(217,91%,40%)] text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold font-['Outfit'] mb-2">
                Bienvenido, {user?.name?.split(' ')[0] || 'Usuario'}
              </h2>
              <p className="text-blue-100 text-sm">
                Sistema de Gestión 360° - PRODUCE Panamá
              </p>
            </div>
            <Button
              variant="secondary"
              className="bg-white/20 text-white hover:bg-white/30 border-0"
              onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            >
              <Search className="w-4 h-4 mr-2" />
              Buscar
              <kbd className="ml-2 px-1.5 py-0.5 bg-white/20 rounded text-xs">⌘K</kbd>
            </Button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8" data-testid="metrics-grid">
          {metricCards.map((card, index) => (
            <Card
              key={index}
              className="metric-card card-hover cursor-pointer border-0 shadow-sm"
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
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-[hsl(213,50%,15%)] mb-4 font-['Outfit']">
            Acciones Rápidas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => navigate(action.path)}
                className="quick-action-card text-left"
                data-testid={`quick-action-${index}`}
              >
                <div className="quick-action-icon">
                  <action.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[hsl(213,50%,15%)]">{action.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {action.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>

        {/* Alerts & Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alerts */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Alertas del Sistema
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {alertCards.filter(a => a.show).length > 0 ? (
                  alertCards.filter(a => a.show).map((alert, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg ${alert.bgColor} cursor-pointer hover:opacity-80 transition-opacity`}
                      onClick={() => navigate(alert.path)}
                    >
                      <div className="flex items-center gap-3">
                        <alert.icon className={`w-5 h-5 ${alert.color}`} />
                        <div className="flex-1">
                          <p className={`text-sm font-medium ${alert.color}`}>
                            {alert.value} {alert.title.toLowerCase()}
                          </p>
                          <p className={`text-xs ${alert.color} opacity-75`}>
                            Haga clic para revisar
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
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

          {/* Summary */}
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
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Users className="w-4 h-4" /> Socios Activos
                  </span>
                  <span className="font-semibold">{metrics?.total_partners || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <User className="w-4 h-4" /> Artistas Registrados
                  </span>
                  <span className="font-semibold">{metrics?.total_artists || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <FolderOpen className="w-4 h-4" /> Catálogos
                  </span>
                  <span className="font-semibold">{metrics?.total_catalogs || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Music className="w-4 h-4" /> Fonogramas Totales
                  </span>
                  <span className="font-semibold">{metrics?.total_phonograms || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
