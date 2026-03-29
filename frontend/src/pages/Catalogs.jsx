import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import Pagination from '../components/Pagination';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Plus, Search, Edit, Trash2, FolderOpen, Users, Music, CheckCircle, AlertCircle, AlertTriangle, Eye, Download } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Catalogs = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [catalogs, setCatalogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [partners, setPartners] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [skip, setSkip] = useState(0);
  const limit = 50;
  const [showModal, setShowModal] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [formData, setFormData] = useState({ name: '', partner_id: '', description: '', status: 'active' });

  useEffect(() => { fetchCatalogs(); }, [skip, searchQuery]);
  useEffect(() => { fetchMeta(); if (location.state?.action === 'create') setShowModal(true); }, [location.state]);

  const fetchCatalogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
      if (searchQuery) params.set('search', searchQuery);
      const res = await axios.get(`${API_URL}/api/catalogs?${params}`);
      setCatalogs(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {} finally { setLoading(false); }
  };

  const fetchMeta = async () => {
    try {
      const [partRes, confRes] = await Promise.all([
        axios.get(`${API_URL}/api/partners?limit=500`),
        axios.get(`${API_URL}/api/conflicts`)
      ]);
      setPartners(partRes.data.items || []);
      setConflicts(confRes.data);
    } catch {}
  };

  const handleSearch = (val) => { setSearchQuery(val); setSkip(0); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCatalog) { await axios.put(`${API_URL}/api/catalogs/${editingCatalog.id}`, formData); toast.success('Actualizado'); }
      else { await axios.post(`${API_URL}/api/catalogs`, formData); toast.success('Creado'); }
      setShowModal(false); resetForm(); fetchCatalogs();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleEdit = (c) => {
    setEditingCatalog(c);
    setFormData({ name: c.name, partner_id: c.partner_id, description: c.description || '', status: c.status });
    setShowModal(true);
  };

  const handleDelete = async (id) => { try { await axios.delete(`${API_URL}/api/catalogs/${id}`); toast.success('Eliminado'); setDeleteConfirm(null); fetchCatalogs(); } catch { toast.error('Error'); } };
  const resetForm = () => { setEditingCatalog(null); setFormData({ name: '', partner_id: '', description: '', status: 'active' }); };

  const totalPhonograms = catalogs.reduce((s, c) => s + (c.phonograms_count || 0), 0);
  const totalWithIsrc = catalogs.reduce((s, c) => s + (c.phonograms_with_isrc || 0), 0);
  const totalWithoutIsrc = catalogs.reduce((s, c) => s + (c.phonograms_without_isrc || 0), 0);

  return (
    <MainLayout>
      <Header title={t('catalogs.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar catalogo..." className="pl-10" value={searchQuery} onChange={(e) => handleSearch(e.target.value)} data-testid="catalog-search" />
          </div>
        </div>
      </Header>
      <div className="p-6" data-testid="catalogs-page">
        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6" data-testid="catalog-metrics">
          <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="p-2 rounded-lg bg-emerald-100"><FolderOpen className="w-5 h-5 text-emerald-600" /></div><div><p className="text-2xl font-bold">{total}</p><p className="text-xs text-muted-foreground">Total Catalogos</p></div></div></CardContent></Card>
          <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="p-2 rounded-lg bg-violet-100"><Music className="w-5 h-5 text-violet-600" /></div><div><p className="text-2xl font-bold">{totalPhonograms}</p><p className="text-xs text-muted-foreground">Temas (pagina)</p></div></div></CardContent></Card>
          <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-3"><div className="p-2 rounded-lg bg-blue-100"><CheckCircle className="w-5 h-5 text-blue-600" /></div><div><p className="text-2xl font-bold">{totalWithIsrc}</p><p className="text-xs text-muted-foreground">Con ISRC</p></div></div></CardContent></Card>
          <Card className={`border-0 shadow-sm ${totalWithoutIsrc > 0 ? 'bg-amber-50' : ''}`}><CardContent className="p-4"><div className="flex items-center gap-3"><div className="p-2 rounded-lg bg-amber-100"><AlertCircle className="w-5 h-5 text-amber-600" /></div><div><p className="text-2xl font-bold">{totalWithoutIsrc}</p><p className="text-xs text-muted-foreground">Sin ISRC</p></div></div></CardContent></Card>
        </div>

        {/* Conflicts */}
        {conflicts.length > 0 && (
          <Card className="mb-6 border border-red-200 bg-red-50/50 shadow-sm" data-testid="conflicts-section">
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2 text-red-700"><AlertTriangle className="w-5 h-5" /> Conflictos ({conflicts.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[150px] overflow-y-auto">
                {conflicts.slice(0, 5).map((c, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-white rounded-lg border border-red-100">
                    <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <div className="text-sm"><p className="font-medium text-red-700">{c.type === 'isrc_duplicate' ? `ISRC: ${c.isrc}` : `Titulo: ${c.title}`}</p><p className="text-xs text-muted-foreground">{c.message}</p></div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Table controls */}
        <div className="flex justify-between items-center mb-4">
          <div />
          <Button onClick={() => { resetForm(); setShowModal(true); }} className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="add-catalog-btn">
            <Plus className="w-4 h-4 mr-2" /> {t('catalogs.addNew')}
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="spinner w-8 h-8" /></div>
        ) : catalogs.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader><TableRow>
                <TableHead>Nombre</TableHead><TableHead>Socio</TableHead><TableHead>Temas</TableHead><TableHead>Con ISRC</TableHead><TableHead>Sin ISRC</TableHead><TableHead>Artistas</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Acciones</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {catalogs.map((c) => (
                  <TableRow key={c.id} data-testid={`catalog-row-${c.id}`}>
                    <TableCell className="font-medium">
                      <button className="flex items-center gap-2 text-left hover:text-[hsl(217,91%,60%)] transition-colors" onClick={() => navigate(`/catalogs/${c.id}`)} data-testid={`catalog-link-${c.id}`}>
                        <FolderOpen className="w-4 h-4 text-emerald-500" />{c.name}
                      </button>
                    </TableCell>
                    <TableCell><div className="flex items-center gap-2"><Users className="w-4 h-4 text-blue-500" />{c.partner_name}</div></TableCell>
                    <TableCell><Badge variant="secondary" className="bg-violet-100 text-violet-700">{c.phonograms_count}</Badge></TableCell>
                    <TableCell><Badge variant="secondary" className="bg-emerald-100 text-emerald-700">{c.phonograms_with_isrc}</Badge></TableCell>
                    <TableCell>{c.phonograms_without_isrc > 0 ? <Badge variant="secondary" className="bg-amber-100 text-amber-700">{c.phonograms_without_isrc}</Badge> : <Badge variant="secondary" className="bg-slate-100 text-slate-500">0</Badge>}</TableCell>
                    <TableCell className="text-sm">{c.artists?.length || 0}</TableCell>
                    <TableCell><span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>{c.status === 'active' ? 'Activo' : 'Inactivo'}</span></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/catalogs/${c.id}`)} data-testid={`view-catalog-${c.id}`}><Eye className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(c)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(c)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination total={total} skip={skip} limit={limit} onPageChange={setSkip} />
          </Card>
        ) : (
          <div className="empty-state"><div className="empty-state-icon"><FolderOpen className="w-8 h-8" /></div><h3 className="text-lg font-semibold mb-2">Sin catalogos</h3></div>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={(o) => { setShowModal(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>{editingCatalog ? 'Editar' : 'Nuevo'} Catalogo</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2"><Label>Nombre *</Label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="catalog-name-input" /></div>
              <div className="space-y-2"><Label>Socio *</Label>
                <Select value={formData.partner_id} onValueChange={(v) => setFormData({ ...formData, partner_id: v })}>
                  <SelectTrigger data-testid="catalog-partner-select"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                  <SelectContent>{partners.slice(0, 200).map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Descripcion</Label><Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} /></div>
            </div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button><Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" disabled={!formData.partner_id} data-testid="save-catalog-btn">{editingCatalog ? 'Actualizar' : 'Crear'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent><DialogHeader><DialogTitle>Confirmar</DialogTitle><DialogDescription>Se eliminara permanentemente</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button><Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)}>Eliminar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Catalogs;
