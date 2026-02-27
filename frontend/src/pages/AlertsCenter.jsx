import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
  Bell, AlertTriangle, AlertCircle, Info, CheckCircle2, Clock, Music, Users, Filter
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const severityConfig = {
  error: { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', badge: 'bg-red-100 text-red-700' },
  warning: { icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-700' },
  info: { icon: Info, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700' }
};

const typeLabels = {
  missing_info: 'Info Faltante',
  declaration_ready: 'Listo para Declarar',
  monthly_reminder: 'Recordatorio',
  isrc_duplicate: 'ISRC Duplicado'
};

const AlertsCenter = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [notifRes, conflictsRes] = await Promise.all([
        axios.get(`${API_URL}/api/notifications`),
        axios.get(`${API_URL}/api/conflicts`)
      ]);
      setNotifications(notifRes.data);
      setConflicts(conflictsRes.data);
    } catch (err) {
      toast.error('Error al cargar alertas');
    } finally {
      setLoading(false);
    }
  };

  const allAlerts = [
    ...notifications.map(n => ({ ...n, source: 'notification' })),
    ...conflicts.map((c, i) => ({
      id: `conflict_${i}`,
      type: 'isrc_duplicate',
      title: c.type === 'isrc_duplicate' ? `ISRC Duplicado: ${c.isrc}` : `Titulo Duplicado: ${c.title}`,
      message: c.message,
      entity_type: 'phonogram',
      entity_id: c.phonogram1?.id || '',
      severity: 'error',
      created_at: c.phonogram1?.date || new Date().toISOString(),
      source: 'conflict',
      conflict_data: c
    }))
  ];

  const filteredAlerts = activeFilter === 'all'
    ? allAlerts
    : allAlerts.filter(a => a.severity === activeFilter || a.type === activeFilter);

  const counts = {
    all: allAlerts.length,
    error: allAlerts.filter(a => a.severity === 'error').length,
    warning: allAlerts.filter(a => a.severity === 'warning').length,
    info: allAlerts.filter(a => a.severity === 'info').length,
  };

  const handleNavigate = (alert) => {
    if (alert.entity_type === 'phonogram') navigate('/phonograms');
    else if (alert.entity_type === 'partner') navigate('/partners');
    else if (alert.entity_type === 'system') navigate('/dashboard');
  };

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
      <Header title="Centro de Alertas" />
      <div className="p-6" data-testid="alerts-center-page">
        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6" data-testid="alerts-summary">
          {[
            { key: 'all', label: 'Total', count: counts.all, icon: Bell, color: 'bg-slate-100 text-slate-700' },
            { key: 'error', label: 'Criticas', count: counts.error, icon: AlertTriangle, color: 'bg-red-100 text-red-700' },
            { key: 'warning', label: 'Advertencias', count: counts.warning, icon: AlertCircle, color: 'bg-amber-100 text-amber-700' },
            { key: 'info', label: 'Informativas', count: counts.info, icon: Info, color: 'bg-blue-100 text-blue-700' },
          ].map(item => (
            <button
              key={item.key}
              onClick={() => setActiveFilter(item.key)}
              className={`p-4 rounded-xl border-2 transition-all text-left ${
                activeFilter === item.key ? 'border-[hsl(217,91%,60%)] shadow-md' : 'border-transparent shadow-sm'
              } bg-white`}
              data-testid={`filter-${item.key}`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${item.color}`}>
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{item.count}</p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Alert List */}
        {filteredAlerts.length > 0 ? (
          <div className="space-y-3" data-testid="alerts-list">
            {filteredAlerts.map((alert, idx) => {
              const config = severityConfig[alert.severity] || severityConfig.info;
              const Icon = config.icon;
              return (
                <Card
                  key={alert.id || idx}
                  className={`border ${config.border} ${config.bg} cursor-pointer hover:shadow-md transition-shadow`}
                  onClick={() => handleNavigate(alert)}
                  data-testid={`alert-item-${idx}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Icon className={`w-5 h-5 mt-0.5 ${config.color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className={`text-sm font-semibold ${config.color}`}>{alert.title}</p>
                          <Badge variant="secondary" className={`text-[10px] ${config.badge}`}>
                            {typeLabels[alert.type] || alert.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{alert.message}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {new Date(alert.created_at).toLocaleDateString('es-PA')}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Todo en orden</h3>
              <p className="text-muted-foreground text-sm">No hay alertas pendientes</p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default AlertsCenter;
