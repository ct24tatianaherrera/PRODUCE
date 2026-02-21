import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { ScrollArea } from '../components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle, XCircle, Users, Music, FolderOpen, User,
  CreditCard, AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const IntegrityCheck = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [issuesRes, metricsRes] = await Promise.all([
        axios.get(`${API_URL}/api/integrity/check`),
        axios.get(`${API_URL}/api/dashboard/metrics`)
      ]);
      setIssues(issuesRes.data);
      setMetrics(metricsRes.data);
    } catch (error) {
      toast.error('Error al cargar validación');
    } finally {
      setLoading(false);
    }
  };

  const getEntityIcon = (type) => {
    switch (type) {
      case 'partner': return <Users className="w-4 h-4" />;
      case 'artist': return <User className="w-4 h-4" />;
      case 'catalog': return <FolderOpen className="w-4 h-4" />;
      case 'phonogram': return <Music className="w-4 h-4" />;
      default: return null;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'red': return 'bg-red-100 text-red-700 border-red-200';
      case 'yellow': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'green': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'red': return <XCircle className="w-5 h-5 text-red-500" />;
      case 'yellow': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'green': return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      default: return null;
    }
  };

  const handleIssueClick = (issue) => {
    switch (issue.entity_type) {
      case 'partner':
        navigate(`/partners/${issue.entity_id}`);
        break;
      case 'artist':
        navigate(`/artists/${issue.entity_id}`);
        break;
      case 'catalog':
        navigate(`/catalogs/${issue.entity_id}`);
        break;
      case 'phonogram':
        navigate(`/phonograms/${issue.entity_id}`);
        break;
      default:
        break;
    }
  };

  const redIssues = issues.filter(i => i.severity === 'red');
  const yellowIssues = issues.filter(i => i.severity === 'yellow');
  const totalRecords = metrics ? 
    metrics.total_partners + metrics.total_artists + metrics.total_catalogs + metrics.total_phonograms : 0;
  const healthScore = totalRecords > 0 ? 
    Math.round(((totalRecords - issues.length) / totalRecords) * 100) : 100;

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
      <Header title="Validación de Integridad" />

      <div className="p-6" data-testid="integrity-page">
        {/* Health Score */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold">Índice de Salud del Sistema</h2>
                <p className="text-muted-foreground text-sm">
                  {totalRecords} registros analizados
                </p>
              </div>
              <div className="text-right">
                <p className={`text-4xl font-bold ${
                  healthScore >= 90 ? 'text-emerald-500' :
                  healthScore >= 70 ? 'text-amber-500' : 'text-red-500'
                }`}>
                  {healthScore}%
                </p>
              </div>
            </div>
            <Progress 
              value={healthScore} 
              className={`h-3 ${
                healthScore >= 90 ? '[&>div]:bg-emerald-500' :
                healthScore >= 70 ? '[&>div]:bg-amber-500' : '[&>div]:bg-red-500'
              }`}
            />
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className={`border-0 shadow-sm ${redIssues.length > 0 ? 'ring-2 ring-red-400' : ''}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-red-100">
                  <XCircle className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-600">{redIssues.length}</p>
                  <p className="text-sm text-muted-foreground">Críticos</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={`border-0 shadow-sm ${yellowIssues.length > 0 ? 'ring-2 ring-amber-400' : ''}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-amber-100">
                  <AlertTriangle className="w-6 h-6 text-amber-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-600">{yellowIssues.length}</p>
                  <p className="text-sm text-muted-foreground">Advertencias</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-emerald-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-emerald-100">
                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-emerald-600">{totalRecords - issues.length}</p>
                  <p className="text-sm text-muted-foreground">Sin Problemas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Issues List */}
        {issues.length > 0 ? (
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Problemas Detectados ({issues.length})
              </CardTitle>
            </CardHeader>
            <ScrollArea className="h-[500px]">
              <div className="p-4 space-y-3">
                {/* Critical Issues First */}
                {redIssues.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-red-600 mb-2 flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      Críticos ({redIssues.length})
                    </h3>
                    {redIssues.map((issue, index) => (
                      <div
                        key={`${issue.entity_type}-${issue.entity_id}-${index}`}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors hover:bg-red-50 ${getSeverityColor(issue.severity)} mb-2`}
                        onClick={() => handleIssueClick(issue)}
                        data-testid={`issue-${index}`}
                      >
                        <div className="flex items-center gap-3">
                          {getSeverityIcon(issue.severity)}
                          <div className="p-2 rounded bg-white/50">
                            {getEntityIcon(issue.entity_type)}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{issue.entity_name}</p>
                            <p className="text-sm opacity-80">{issue.message}</p>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {issue.entity_type}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Warnings */}
                {yellowIssues.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-amber-600 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Advertencias ({yellowIssues.length})
                    </h3>
                    {yellowIssues.map((issue, index) => (
                      <div
                        key={`${issue.entity_type}-${issue.entity_id}-${index}`}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors hover:bg-amber-50 ${getSeverityColor(issue.severity)} mb-2`}
                        onClick={() => handleIssueClick(issue)}
                        data-testid={`warning-${index}`}
                      >
                        <div className="flex items-center gap-3">
                          {getSeverityIcon(issue.severity)}
                          <div className="p-2 rounded bg-white/50">
                            {getEntityIcon(issue.entity_type)}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{issue.entity_name}</p>
                            <p className="text-sm opacity-80">{issue.message}</p>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {issue.entity_type}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </ScrollArea>
          </Card>
        ) : (
          <Card className="border-0 shadow-sm bg-emerald-50">
            <CardContent className="p-12 text-center">
              <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-emerald-700 mb-2">
                ¡Sistema en Perfecto Estado!
              </h3>
              <p className="text-emerald-600">
                No se detectaron problemas de integridad en los datos
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default IntegrityCheck;
