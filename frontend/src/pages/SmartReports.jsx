import React, { useState } from 'react';
import axios from 'axios';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '../components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import { ScrollArea } from '../components/ui/scroll-area';
import {
  BarChart3, TrendingUp, Users, Music, AlertCircle, Calendar, FileText, ArrowUpRight
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const SmartReports = () => {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const months = [
    { value: '1', label: 'Enero' }, { value: '2', label: 'Febrero' },
    { value: '3', label: 'Marzo' }, { value: '4', label: 'Abril' },
    { value: '5', label: 'Mayo' }, { value: '6', label: 'Junio' },
    { value: '7', label: 'Julio' }, { value: '8', label: 'Agosto' },
    { value: '9', label: 'Septiembre' }, { value: '10', label: 'Octubre' },
    { value: '11', label: 'Noviembre' }, { value: '12', label: 'Diciembre' }
  ];

  const generateReport = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/reports/monthly?month=${month}&year=${year}`);
      setReport(res.data);
    } catch (err) {
      toast.error('Error al generar reporte mensual');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <Header title="Reportes Inteligentes" />
      <div className="p-6" data-testid="smart-reports-page">
        {/* Controls */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Periodo:</span>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-[150px]" data-testid="month-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map(m => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-[110px]" data-testid="year-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2023, 2024, 2025, 2026].map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={generateReport}
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                data-testid="generate-monthly-report-btn"
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Generar Reporte
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="spinner w-8 h-8" />
          </div>
        )}

        {!loading && report && (
          <>
            {/* Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6" data-testid="monthly-metrics">
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-violet-100">
                      <Music className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{report.new_phonograms}</p>
                      <p className="text-xs text-muted-foreground">Nuevos Temas</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{report.new_partners}</p>
                      <p className="text-xs text-muted-foreground">Nuevos Socios</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100">
                      <FileText className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{report.new_declarations}</p>
                      <p className="text-xs text-muted-foreground">Declaraciones</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-amber-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-100">
                      <AlertCircle className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{report.phonograms_without_isrc}</p>
                      <p className="text-xs text-muted-foreground">Sin ISRC</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Rankings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Partners */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                    Top Socios por Fonogramas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {report.top_partners?.length > 0 ? (
                    <div className="space-y-2">
                      {report.top_partners.map((p, i) => (
                        <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors" data-testid={`top-partner-${i}`}>
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            i === 0 ? 'bg-yellow-100 text-yellow-700' :
                            i === 1 ? 'bg-slate-100 text-slate-700' :
                            i === 2 ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground'
                          }`}>
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{p.name}</p>
                          </div>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                            {p.phonograms_count} temas
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">Sin datos para este periodo</p>
                  )}
                </CardContent>
              </Card>

              {/* Top Artists */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ArrowUpRight className="w-5 h-5 text-violet-500" />
                    Top Artistas por Fonogramas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {report.top_artists?.length > 0 ? (
                    <div className="space-y-2">
                      {report.top_artists.map((a, i) => (
                        <div key={a.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors" data-testid={`top-artist-${i}`}>
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            i === 0 ? 'bg-yellow-100 text-yellow-700' :
                            i === 1 ? 'bg-slate-100 text-slate-700' :
                            i === 2 ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground'
                          }`}>
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{a.name}</p>
                          </div>
                          <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                            {a.phonograms_count} temas
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">Sin datos para este periodo</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {!loading && !report && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center">
              <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Reportes Inteligentes</h3>
              <p className="text-muted-foreground text-sm">
                Selecciona un periodo y genera el reporte para ver metricas, rankings y estadisticas
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default SmartReports;
