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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '../components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import {
  Plus, Search, Edit, Trash2, FolderOpen, Users, Music, CheckCircle, AlertCircle, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Catalogs = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [catalogs, setCatalogs] = useState([]);
  const [partners, setPartners] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [formData, setFormData] = useState({
    name: '', partner_id: '', description: '', status: 'active'
  });

  useEffect(() => {
    fetchData();
    if (location.state?.action === 'create') setShowModal(true);
  }, [location.state]);

  const fetchData = async () => {
    try {
      const [catRes, partRes, confRes] = await Promise.all([
        axios.get(`${API_URL}/api/catalogs`),
        axios.get(`${API_URL}/api/partners`),
        axios.get(`${API_URL}/api/conflicts`)
      ]);
      setCatalogs(catRes.data);
      setPartners(partRes.data);
      setConflicts(confRes.data);
    } catch { toast.error('Error al cargar datos'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCatalog) {
        await axios.put(`${API_URL}/api/catalogs/${editingCatalog.id}`, formData);
        toast.success('Catálogo actualizado exitosamente');
      } else {
        await axios.post(`${API_URL}/api/catalogs`, formData);
        toast.success('Catálogo creado exitosamente');
      }
      setShowModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar catálogo');
    }
  };

  const handleEdit = (catalog) => {
    setEditingCatalog(catalog);
    setFormData({ name: catalog.name, partner_id: catalog.partner_id, description: catalog.description || '', status: catalog.status });
    setShowModal(true);
  };

  const handleDelete = async (catalogId) => {
    try {
      await axios.delete(`${API_URL}/api/catalogs/${catalogId}`);
      toast.success('Catálogo eliminado exitosamente');
      setDeleteConfirm(null);
      fetchData();
    } catch { toast.error('Error al eliminar catálogo'); }
  };

  const resetForm = () => {
    setEditingCatalog(null);
    setFormData({ name: '', partner_id: '', description: '', status: 'active' });
  };

  const filteredCatalogs = catalogs.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.partner_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Aggregate metrics
  const totalPhonograms = catalogs.reduce((sum, c) => sum + (c.phonograms_count || 0), 0);
  const totalWithIsrc = catalogs.reduce((sum, c) => sum + (c.phonograms_with_isrc || 0), 0);
  const totalWithoutIsrc = catalogs.reduce((sum, c) => sum + (c.phonograms_without_isrc || 0), 0);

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
      <Header title={t('catalogs.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar catálogo o socio..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="catalog-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="catalogs-page">
        {/* Metrics Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6" data-testid="catalog-metrics">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-100">
                  <FolderOpen className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{catalogs.length}</p>
                  <p className="text-xs text-muted-foreground">Total Catálogos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-violet-100">
                  <Music className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalPhonograms}</p>
                  <p className="text-xs text-muted-foreground">Total Temas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalWithIsrc}</p>
                  <p className="text-xs text-muted-foreground">Con ISRC</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className={`border-0 shadow-sm ${totalWithoutIsrc > 0 ? 'bg-amber-50' : ''}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalWithoutIsrc}</p>
                  <p className="text-xs text-muted-foreground">Sin ISRC</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Conflicts Section */}
        {conflicts.length > 0 && (
          <Card className="mb-6 border border-red-200 bg-red-50/50 shadow-sm" data-testid="conflicts-section">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2 text-red-700">
                <AlertTriangle className="w-5 h-5" />
                Conflictos Detectados ({conflicts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {conflicts.slice(0, 10).map((c, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-2 bg-white rounded-lg border border-red-100" data-testid={`conflict-item-${idx}`}>
                    <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-red-700">
                        {c.type === 'isrc_duplicate' ? `ISRC Duplicado: ${c.isrc}` : `Título Duplicado: ${c.title}`}
                      </p>
                      <p className="text-muted-foreground text-xs">{c.message}</p>
                      <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                        <span>{c.phonogram1?.partner} / {c.phonogram1?.catalog}</span>
                        <span>vs</span>
                        <span>{c.phonogram2?.partner} / {c.phonogram2?.catalog}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Table controls */}
        <div className="flex justify-between items-center mb-4">
          <p className="text-muted-foreground text-sm">
            {filteredCatalogs.length} de {catalogs.length} catálogos
          </p>
          <Button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
            data-testid="add-catalog-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('catalogs.addNew')}
          </Button>
        </div>

        {filteredCatalogs.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Socio</TableHead>
                  <TableHead>Temas</TableHead>
                  <TableHead>Con ISRC</TableHead>
                  <TableHead>Sin ISRC</TableHead>
                  <TableHead>Artistas</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCatalogs.map((catalog) => (
                  <TableRow key={catalog.id} data-testid={`catalog-row-${catalog.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <FolderOpen className="w-4 h-4 text-emerald-500" />
                        {catalog.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-500" />
                        {catalog.partner_name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                        {catalog.phonograms_count}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                        {catalog.phonograms_with_isrc}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {catalog.phonograms_without_isrc > 0 ? (
                        <Badge variant="secondary" className="bg-amber-100 text-amber-700">
                          {catalog.phonograms_without_isrc}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-slate-100 text-slate-500">0</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {catalog.artists?.length || 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`status-badge ${catalog.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                        {catalog.status === 'active' ? 'Activo' : 'Inactivo'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(catalog)} data-testid={`edit-catalog-${catalog.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(catalog)} className="text-destructive" data-testid={`delete-catalog-${catalog.id}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon"><FolderOpen className="w-8 h-8" /></div>
            <h3 className="text-lg font-semibold mb-2">{t('catalogs.noCatalogs')}</h3>
            <p className="text-muted-foreground text-sm mb-4">Comienza agregando tu primer catálogo</p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" /> {t('catalogs.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCatalog ? t('catalogs.edit') : t('catalogs.addNew')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Nombre *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="catalog-name-input" />
              </div>
              <div className="space-y-2">
                <Label>Socio *</Label>
                <Select value={formData.partner_id} onValueChange={(v) => setFormData({ ...formData, partner_id: v })}>
                  <SelectTrigger data-testid="catalog-partner-select"><SelectValue placeholder="Seleccionar socio" /></SelectTrigger>
                  <SelectContent>
                    {partners.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name} ({p.ruc})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Descripción</Label>
                <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} data-testid="catalog-description-input" />
              </div>
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                  <SelectTrigger data-testid="catalog-status-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Activo</SelectItem>
                    <SelectItem value="inactive">Inactivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" disabled={!formData.partner_id} data-testid="save-catalog-btn">
                {editingCatalog ? 'Actualizar' : 'Crear'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar</DialogTitle>
            <DialogDescription>{t('catalogs.deleteConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)} data-testid="confirm-delete-catalog-btn">Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Catalogs;
