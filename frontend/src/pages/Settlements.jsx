import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import {
  Plus,
  FileText,
  Download,
  CheckCircle,
  Clock,
  DollarSign,
  FileSpreadsheet,
  FilePdf
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Settlements = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  
  const [generateForm, setGenerateForm] = useState({
    year: new Date().getFullYear(),
    quarter: Math.ceil((new Date().getMonth() + 1) / 4),
    notes: ''
  });

  useEffect(() => {
    fetchSettlements();
    if (location.state?.action === 'generate') {
      setShowGenerateModal(true);
    }
  }, [location.state]);

  const fetchSettlements = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/settlements`);
      setSettlements(response.data);
    } catch (error) {
      console.error('Failed to fetch settlements:', error);
      toast.error('Error al cargar liquidaciones');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_URL}/api/settlements/generate`, generateForm);
      toast.success('Liquidación generada exitosamente');
      setShowGenerateModal(false);
      setGenerateForm({
        year: new Date().getFullYear(),
        quarter: Math.ceil((new Date().getMonth() + 1) / 4),
        notes: ''
      });
      fetchSettlements();
      // Show details of generated settlement
      setSelectedSettlement(response.data);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al generar liquidación');
    }
  };

  const handleStatusChange = async (settlementId, newStatus) => {
    try {
      await axios.put(`${API_URL}/api/settlements/${settlementId}/status?new_status=${newStatus}`);
      toast.success('Estado actualizado');
      fetchSettlements();
      if (selectedSettlement?.id === settlementId) {
        setSelectedSettlement({ ...selectedSettlement, status: newStatus });
      }
    } catch (error) {
      toast.error('Error al actualizar estado');
    }
  };

  const handleExport = async (settlement, format) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/export/settlement/${settlement.id}?format=${format}`
      );
      
      if (format === 'csv') {
        // Download CSV
        const blob = new Blob([response.data.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = response.data.filename;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('Archivo exportado exitosamente');
      } else {
        // For JSON/PDF, create a formatted export
        const dataStr = JSON.stringify(response.data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `settlement_${settlement.period}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('Archivo exportado exitosamente');
      }
    } catch (error) {
      toast.error('Error al exportar');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'status-pending',
      approved: 'status-approved',
      paid: 'status-paid'
    };
    const labels = {
      pending: t('settlements.pending'),
      approved: t('settlements.approved'),
      paid: t('settlements.paid')
    };
    return (
      <span className={`status-badge ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const getQuarterLabel = (quarter) => {
    const labels = {
      1: t('settlements.q1'),
      2: t('settlements.q2'),
      3: t('settlements.q3')
    };
    return labels[quarter] || `Q${quarter}`;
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
      <Header title={t('settlements.title')} />

      <div className="p-6" data-testid="settlements-page">
        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            {settlements.length} {t('common.results')}
          </p>
          <Button
            onClick={() => setShowGenerateModal(true)}
            className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
            data-testid="generate-settlement-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('settlements.generateNew')}
          </Button>
        </div>

        {settlements.length > 0 ? (
          <div className="grid gap-4">
            {settlements.map((settlement) => (
              <Card key={settlement.id} className="border-0 shadow-sm" data-testid={`settlement-card-${settlement.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-blue-50">
                        <FileText className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{settlement.period}</h3>
                        <p className="text-sm text-muted-foreground">
                          {getQuarterLabel(settlement.quarter)} - {settlement.year}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Monto Total</p>
                        <p className="text-xl font-bold text-[hsl(213,50%,15%)]">
                          ${settlement.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      
                      <div className="text-center">
                        {getStatusBadge(settlement.status)}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setSelectedSettlement(settlement); setShowDetailsModal(true); }}
                          data-testid={`view-settlement-${settlement.id}`}
                        >
                          {t('settlements.viewDetails')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleExport(settlement, 'csv')}
                          className="text-emerald-600 hover:text-emerald-700"
                          data-testid={`export-csv-${settlement.id}`}
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('settlements.noSettlements')}</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Genera tu primera liquidación cuatrimestral
            </p>
            <Button onClick={() => setShowGenerateModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              {t('settlements.generateNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Generate Settlement Modal */}
      <Dialog open={showGenerateModal} onOpenChange={setShowGenerateModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('settlements.generateNew')}</DialogTitle>
            <DialogDescription>
              Genera un reporte de liquidación cuatrimestral
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate}>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="year">{t('settlements.year')}</Label>
                  <Select
                    value={String(generateForm.year)}
                    onValueChange={(value) => setGenerateForm({ ...generateForm, year: parseInt(value) })}
                  >
                    <SelectTrigger data-testid="settlement-year-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[2023, 2024, 2025, 2026].map((year) => (
                        <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quarter">{t('settlements.quarter')}</Label>
                  <Select
                    value={String(generateForm.quarter)}
                    onValueChange={(value) => setGenerateForm({ ...generateForm, quarter: parseInt(value) })}
                  >
                    <SelectTrigger data-testid="settlement-quarter-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">{t('settlements.q1')}</SelectItem>
                      <SelectItem value="2">{t('settlements.q2')}</SelectItem>
                      <SelectItem value="3">{t('settlements.q3')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">{t('settlements.notes')}</Label>
                <Textarea
                  id="notes"
                  value={generateForm.notes}
                  onChange={(e) => setGenerateForm({ ...generateForm, notes: e.target.value })}
                  rows={3}
                  placeholder="Notas adicionales..."
                  data-testid="settlement-notes-input"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowGenerateModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="confirm-generate-btn">
                {t('settlements.generate')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Settlement Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Liquidación {selectedSettlement?.period}</span>
              {selectedSettlement && getStatusBadge(selectedSettlement.status)}
            </DialogTitle>
          </DialogHeader>
          
          {selectedSettlement && (
            <div className="space-y-6 py-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="border-0 bg-muted/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground">Período</p>
                    <p className="text-lg font-semibold">{selectedSettlement.period}</p>
                  </CardContent>
                </Card>
                <Card className="border-0 bg-muted/50">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground">Partidas</p>
                    <p className="text-lg font-semibold">{selectedSettlement.items?.length || 0}</p>
                  </CardContent>
                </Card>
                <Card className="border-0 bg-blue-50">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-blue-600">Monto Total</p>
                    <p className="text-xl font-bold text-blue-700">
                      ${selectedSettlement.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Status Actions */}
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">Cambiar estado:</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={selectedSettlement.status === 'pending' ? 'default' : 'outline'}
                    onClick={() => handleStatusChange(selectedSettlement.id, 'pending')}
                    className={selectedSettlement.status === 'pending' ? 'bg-amber-500 hover:bg-amber-600' : ''}
                  >
                    <Clock className="w-4 h-4 mr-1" />
                    Pendiente
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedSettlement.status === 'approved' ? 'default' : 'outline'}
                    onClick={() => handleStatusChange(selectedSettlement.id, 'approved')}
                    className={selectedSettlement.status === 'approved' ? 'bg-blue-500 hover:bg-blue-600' : ''}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Aprobado
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedSettlement.status === 'paid' ? 'default' : 'outline'}
                    onClick={() => handleStatusChange(selectedSettlement.id, 'paid')}
                    className={selectedSettlement.status === 'paid' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}
                  >
                    <DollarSign className="w-4 h-4 mr-1" />
                    Pagado
                  </Button>
                </div>
              </div>

              {/* Items Table */}
              {selectedSettlement.items && selectedSettlement.items.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3">Detalle de Pagos</h4>
                  <Card className="border-0 shadow-sm overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Socio</TableHead>
                          <TableHead>RUC</TableHead>
                          <TableHead>Banco</TableHead>
                          <TableHead>Cuenta</TableHead>
                          <TableHead>Fonogramas</TableHead>
                          <TableHead className="text-right">Monto</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedSettlement.items.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{item.partner_name}</TableCell>
                            <TableCell>{item.ruc}</TableCell>
                            <TableCell>{item.bank_details?.bank_name || '-'}</TableCell>
                            <TableCell>{item.bank_details?.account_number || '-'}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">{item.phonograms_count}</Badge>
                            </TableCell>
                            <TableCell className="text-right font-semibold">
                              ${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                </div>
              )}

              {/* Export Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => handleExport(selectedSettlement, 'csv')}
                  className="text-emerald-600 hover:text-emerald-700"
                  data-testid="export-details-csv"
                >
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  {t('settlements.exportExcel')}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport(selectedSettlement, 'json')}
                  className="text-blue-600 hover:text-blue-700"
                  data-testid="export-details-json"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Exportar JSON
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Settlements;
