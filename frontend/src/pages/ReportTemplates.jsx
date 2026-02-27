import React, { useState, useEffect } from 'react';
import axios from 'axios';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import { Textarea } from '../components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '../components/ui/select';
import {
  FileText, Plus, Edit, Trash2, Download, Eye, Settings2, FilePenLine, Copy
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const defaultSections = [
  { key: 'header', label: 'Encabezado', enabled: true, config: { title: 'PRODUCE - Reporte', subtitle: 'Sociedad Panameña de Productores Fonográficos' } },
  { key: 'summary', label: 'Resumen General', enabled: true, config: {} },
  { key: 'partner_table', label: 'Tabla de Socios', enabled: true, config: { columns: ['name', 'ruc', 'bank', 'phonograms', 'amount'] } },
  { key: 'rankings', label: 'Rankings', enabled: true, config: { show_top: 10 } },
  { key: 'footer', label: 'Pie de Página', enabled: true, config: { text: 'Generado por PRODUCE Panamá' } }
];

const ReportTemplates = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [generating, setGenerating] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'quarterly',
    page_orientation: 'P',
    sections: JSON.parse(JSON.stringify(defaultSections))
  });

  // PDF generation controls
  const [pdfYear, setPdfYear] = useState(String(new Date().getFullYear()));
  const [pdfQuarter, setPdfQuarter] = useState(String(Math.ceil((new Date().getMonth() + 1) / 4)));

  useEffect(() => { fetchTemplates(); }, []);

  const fetchTemplates = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/report-templates`);
      setTemplates(res.data);
    } catch { toast.error('Error al cargar plantillas'); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return; }
    try {
      if (editingTemplate) {
        await axios.put(`${API_URL}/api/report-templates/${editingTemplate.id}`, form);
        toast.success('Plantilla actualizada');
      } else {
        await axios.post(`${API_URL}/api/report-templates`, form);
        toast.success('Plantilla creada');
      }
      setShowEditor(false);
      resetForm();
      fetchTemplates();
    } catch { toast.error('Error al guardar plantilla'); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/report-templates/${id}`);
      toast.success('Plantilla eliminada');
      setDeleteConfirm(null);
      fetchTemplates();
    } catch { toast.error('Error al eliminar'); }
  };

  const handleEdit = (tpl) => {
    setEditingTemplate(tpl);
    setForm({
      name: tpl.name,
      description: tpl.description || '',
      type: tpl.type || 'quarterly',
      page_orientation: tpl.page_orientation || 'P',
      sections: tpl.sections?.length ? JSON.parse(JSON.stringify(tpl.sections)) : JSON.parse(JSON.stringify(defaultSections))
    });
    setShowEditor(true);
  };

  const handleDuplicate = (tpl) => {
    setEditingTemplate(null);
    setForm({
      name: `${tpl.name} (copia)`,
      description: tpl.description || '',
      type: tpl.type || 'quarterly',
      page_orientation: tpl.page_orientation || 'P',
      sections: tpl.sections?.length ? JSON.parse(JSON.stringify(tpl.sections)) : JSON.parse(JSON.stringify(defaultSections))
    });
    setShowEditor(true);
  };

  const resetForm = () => {
    setEditingTemplate(null);
    setForm({
      name: '', description: '', type: 'quarterly', page_orientation: 'P',
      sections: JSON.parse(JSON.stringify(defaultSections))
    });
  };

  const toggleSection = (idx) => {
    const updated = [...form.sections];
    updated[idx].enabled = !updated[idx].enabled;
    setForm({ ...form, sections: updated });
  };

  const updateSectionConfig = (idx, key, value) => {
    const updated = [...form.sections];
    updated[idx].config = { ...updated[idx].config, [key]: value };
    setForm({ ...form, sections: updated });
  };

  const generatePdf = async (templateId) => {
    setGenerating(templateId);
    try {
      const url = `${API_URL}/api/reports/export-pdf?year=${pdfYear}&quarter=${pdfQuarter}${templateId ? `&template_id=${templateId}` : ''}`;
      const res = await axios.get(url, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `reporte_Q${pdfQuarter}_${pdfYear}.pdf`;
      link.click();
      window.URL.revokeObjectURL(link.href);
      toast.success('PDF generado exitosamente');
    } catch { toast.error('Error al generar PDF'); }
    finally { setGenerating(null); }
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
      <Header title="Plantillas de Reportes" />
      <div className="p-6" data-testid="report-templates-page">
        {/* PDF Generation Controls */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium">Generar PDF para:</span>
              <Select value={pdfYear} onValueChange={setPdfYear}>
                <SelectTrigger className="w-[110px]" data-testid="pdf-year-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2023, 2024, 2025, 2026].map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={pdfQuarter} onValueChange={setPdfQuarter}>
                <SelectTrigger className="w-[150px]" data-testid="pdf-quarter-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Q1 (Ene-Abr)</SelectItem>
                  <SelectItem value="2">Q2 (May-Ago)</SelectItem>
                  <SelectItem value="3">Q3 (Sep-Dic)</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() => generatePdf(null)}
                disabled={generating !== null}
                data-testid="generate-default-pdf-btn"
              >
                <Download className="w-4 h-4 mr-2" />
                PDF por Defecto
              </Button>
              <div className="flex-1" />
              <Button
                onClick={() => { resetForm(); setShowEditor(true); }}
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                data-testid="create-template-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Nueva Plantilla
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Templates List */}
        {templates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="templates-grid">
            {templates.map(tpl => (
              <Card key={tpl.id} className="border-0 shadow-sm hover:shadow-md transition-shadow" data-testid={`template-card-${tpl.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <FilePenLine className="w-5 h-5 text-[hsl(217,91%,60%)]" />
                      <CardTitle className="text-base">{tpl.name}</CardTitle>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      {tpl.page_orientation === 'L' ? 'Horizontal' : 'Vertical'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {tpl.description || 'Sin descripción'}
                  </p>
                  <div className="flex flex-wrap gap-1 mb-4">
                    {tpl.sections?.filter(s => s.enabled).map(s => (
                      <Badge key={s.key} variant="outline" className="text-[10px]">{s.label}</Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => generatePdf(tpl.id)}
                      disabled={generating === tpl.id}
                      className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)] flex-1"
                      data-testid={`generate-pdf-${tpl.id}`}
                    >
                      <Download className="w-3 h-3 mr-1" />
                      {generating === tpl.id ? 'Generando...' : 'Generar PDF'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleEdit(tpl)} data-testid={`edit-template-${tpl.id}`}>
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDuplicate(tpl)}>
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleteConfirm(tpl)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Sin Plantillas</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Crea tu primera plantilla para personalizar la generación de reportes PDF
              </p>
              <Button onClick={() => { resetForm(); setShowEditor(true); }}>
                <Plus className="w-4 h-4 mr-2" />
                Crear Plantilla
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Template Editor */}
      <Dialog open={showEditor} onOpenChange={(open) => { setShowEditor(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="w-5 h-5" />
              {editingTemplate ? 'Editar Plantilla' : 'Nueva Plantilla'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nombre *</Label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Reporte Mensual PRODUCE"
                  data-testid="template-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Orientación</Label>
                <Select value={form.page_orientation} onValueChange={v => setForm({ ...form, page_orientation: v })}>
                  <SelectTrigger data-testid="template-orientation-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="P">Vertical (Portrait)</SelectItem>
                    <SelectItem value="L">Horizontal (Landscape)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Descripción</Label>
              <Textarea
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Descripción de la plantilla..."
                data-testid="template-description-input"
              />
            </div>

            {/* Sections Editor */}
            <div>
              <Label className="text-base font-semibold mb-3 block">Secciones del Reporte</Label>
              <div className="space-y-3">
                {form.sections.map((section, idx) => (
                  <Card key={section.key} className={`border ${section.enabled ? 'border-[hsl(217,91%,60%)]/30 bg-blue-50/30' : 'border-muted bg-muted/20'}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={section.enabled}
                            onCheckedChange={() => toggleSection(idx)}
                            data-testid={`section-toggle-${section.key}`}
                          />
                          <span className={`font-medium text-sm ${section.enabled ? '' : 'text-muted-foreground'}`}>
                            {section.label}
                          </span>
                        </div>
                      </div>
                      {section.enabled && (
                        <div className="pl-10 space-y-2">
                          {section.key === 'header' && (
                            <>
                              <Input
                                placeholder="Título del reporte"
                                value={section.config.title || ''}
                                onChange={e => updateSectionConfig(idx, 'title', e.target.value)}
                                className="text-sm"
                                data-testid="header-title-input"
                              />
                              <Input
                                placeholder="Subtítulo"
                                value={section.config.subtitle || ''}
                                onChange={e => updateSectionConfig(idx, 'subtitle', e.target.value)}
                                className="text-sm"
                                data-testid="header-subtitle-input"
                              />
                            </>
                          )}
                          {section.key === 'rankings' && (
                            <div className="flex items-center gap-2">
                              <Label className="text-xs">Mostrar top:</Label>
                              <Input
                                type="number"
                                min={1}
                                max={50}
                                value={section.config.show_top || 10}
                                onChange={e => updateSectionConfig(idx, 'show_top', parseInt(e.target.value) || 10)}
                                className="w-20 text-sm"
                                data-testid="rankings-top-input"
                              />
                            </div>
                          )}
                          {section.key === 'footer' && (
                            <Input
                              placeholder="Texto del pie de página"
                              value={section.config.text || ''}
                              onChange={e => updateSectionConfig(idx, 'text', e.target.value)}
                              className="text-sm"
                              data-testid="footer-text-input"
                            />
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditor(false)}>Cancelar</Button>
            <Button
              onClick={handleSave}
              className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
              data-testid="save-template-btn"
            >
              {editingTemplate ? 'Actualizar' : 'Crear Plantilla'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Plantilla</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            ¿Estás seguro de eliminar la plantilla "{deleteConfirm?.name}"?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)} data-testid="confirm-delete-template-btn">
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default ReportTemplates;
