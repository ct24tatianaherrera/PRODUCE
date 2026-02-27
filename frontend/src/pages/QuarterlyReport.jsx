import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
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
  FileSpreadsheet, Download, DollarSign, Users, Music, Calendar, FileText
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const QuarterlyReport = () => {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();
  const currentQuarter = Math.ceil((new Date().getMonth() + 1) / 4);
  
  const [year, setYear] = useState(String(currentYear));
  const [quarter, setQuarter] = useState(String(currentQuarter));
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    generateReport();
  }, []);

  const generateReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API_URL}/api/reports/quarterly?year=${year}&quarter=${quarter}`
      );
      setReports(response.data);
    } catch (error) {
      toast.error('Error al generar reporte');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format) => {
    try {
      if (format === 'pdf') {
        const res = await axios.get(
          `${API_URL}/api/reports/export-pdf?year=${year}&quarter=${quarter}`,
          { responseType: 'blob' }
        );
        const blob = new Blob([res.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_Q${quarter}_${year}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('PDF exportado exitosamente');
        return;
      }
      const response = await axios.get(
        `${API_URL}/api/reports/export?year=${year}&quarter=${quarter}&format=${format}`
      );
      
      if (format === 'csv') {
        const blob = new Blob([response.data.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = response.data.filename;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(response.data.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = response.data.filename;
        a.click();
        window.URL.revokeObjectURL(url);
      }
      
      toast.success('Reporte exportado exitosamente');
    } catch (error) {
      toast.error('Error al exportar reporte');
    }
  };

  const totalAmount = reports.reduce((sum, r) => sum + r.total_amount, 0);
  const totalPhonograms = reports.reduce((sum, r) => sum + r.phonograms_count, 0);

  const getQuarterLabel = (q) => {
    const labels = {
      '1': 'Q1 (Ene-Abr)',
      '2': 'Q2 (May-Ago)',
      '3': 'Q3 (Sep-Dic)'
    };
    return labels[q] || `Q${q}`;
  };

  return (
    <MainLayout>
      <Header title="Reporte Cuatrimestral" />

      <div className="p-6" data-testid="quarterly-report-page">
        {/* Filters */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Período:</span>
              </div>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-[120px]" data-testid="year-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2023, 2024, 2025, 2026].map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={quarter} onValueChange={setQuarter}>
                <SelectTrigger className="w-[150px]" data-testid="quarter-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Q1 (Ene-Abr)</SelectItem>
                  <SelectItem value="2">Q2 (May-Ago)</SelectItem>
                  <SelectItem value="3">Q3 (Sep-Dic)</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={generateReport}
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                data-testid="generate-report-btn"
              >
                Generar Reporte
              </Button>
              <div className="flex-1" />
              <Button
                variant="outline"
                onClick={() => exportReport('csv')}
                className="text-emerald-600"
                data-testid="export-csv-btn"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Exportar CSV
              </Button>
              <Button
                variant="outline"
                onClick={() => exportReport('pdf')}
                className="text-red-600"
                data-testid="export-pdf-btn"
              >
                <FileText className="w-4 h-4 mr-2" />
                Exportar PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-blue-100">
                  <Users className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{reports.length}</p>
                  <p className="text-sm text-muted-foreground">Socios a Pagar</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-violet-100">
                  <Music className="w-6 h-6 text-violet-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalPhonograms.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Fonogramas con ISRC</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-emerald-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-emerald-100">
                  <DollarSign className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-emerald-600">
                    ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-sm text-emerald-600">Monto Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="spinner w-8 h-8" />
          </div>
        ) : reports.length > 0 ? (
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5" />
                Detalle de Pagos - {getQuarterLabel(quarter)} {year}
              </CardTitle>
            </CardHeader>
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Socio</TableHead>
                    <TableHead>RUC</TableHead>
                    <TableHead>Banco</TableHead>
                    <TableHead>Cuenta</TableHead>
                    <TableHead className="text-center">Fonogramas</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report, index) => (
                    <TableRow key={report.partner_id} data-testid={`report-row-${index}`}>
                      <TableCell className="font-medium">{report.partner_name}</TableCell>
                      <TableCell>{report.ruc}</TableCell>
                      <TableCell>
                        {report.bank_details?.bank_name || (
                          <span className="text-amber-600 text-sm">Sin datos</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {report.bank_details?.account_number || '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{report.phonograms_count}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${report.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center">
              <FileSpreadsheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No hay datos para este período</h3>
              <p className="text-muted-foreground text-sm">
                No se encontraron fonogramas con ISRC válido para generar el reporte
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default QuarterlyReport;
