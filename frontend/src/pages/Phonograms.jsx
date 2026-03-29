import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import Pagination from '../components/Pagination';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Plus, Search, Edit, Trash2, Music, AlertCircle, CheckCircle, AlertTriangle, Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Phonograms = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [phonograms, setPhonograms] = useState([]);
  const [total, setTotal] = useState(0);
  const [catalogs, setCatalogs] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWithoutIsrc, setFilterWithoutIsrc] = useState(false);
  const [skip, setSkip] = useState(0);
  const limit = 50;
  const [showModal, setShowModal] = useState(false);
  const [editingPhonogram, setEditingPhonogram] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isrcValidating, setIsrcValidating] = useState(false);
  const [isrcError, setIsrcError] = useState(null);
  const [isrcValid, setIsrcValid] = useState(false);
  const [formData, setFormData] = useState({
    title: '', artist_id: '', artist_name: '', isrc: '', catalog_id: '',
    duration: '', release_date: '', genre: '', album: '', producer: '', status: 'active'
  });

  useEffect(() => { fetchPhonograms(); }, [skip, searchQuery, filterWithoutIsrc]);
  useEffect(() => { fetchMeta(); }, []);
  useEffect(() => { if (location.state?.action === 'create') setShowModal(true); }, [location.state]);

  const fetchPhonograms = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
      if (searchQuery) params.set('search', searchQuery);
      if (filterWithoutIsrc) params.set('without_isrc', 'true');
      const res = await axios.get(`${API_URL}/api/phonograms?${params}`);
      setPhonograms(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {} finally { setLoading(false); }
  };

  const fetchMeta = async () => {
    try {
      const [catRes, artRes] = await Promise.all([
        axios.get(`${API_URL}/api/catalogs?limit=500`),
        axios.get(`${API_URL}/api/artists?limit=500`)
      ]);
      setCatalogs(catRes.data.items || catRes.data || []);
      setArtists(artRes.data.items || artRes.data || []);
    } catch {}
  };

  const handleSearch = (val) => { setSearchQuery(val); setSkip(0); };

  const validateIsrc = useCallback(async (isrc, excludeId) => {
    if (!isrc || isrc.length < 5) { setIsrcError(null); setIsrcValid(false); return; }
    setIsrcValidating(true);
    try {
      const ep = excludeId ? `?exclude_id=${excludeId}` : '';
      const res = await axios.get(`${API_URL}/api/isrc/validate/${encodeURIComponent(isrc)}${ep}`);
      if (res.data.is_duplicate) { setIsrcError(res.data); setIsrcValid(false); }
      else { setIsrcError(null); setIsrcValid(true); }
    } catch { setIsrcError(null); setIsrcValid(false); }
    finally { setIsrcValidating(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { if (formData.isrc) validateIsrc(formData.isrc, editingPhonogram?.id); else { setIsrcError(null); setIsrcValid(false); } }, 500);
    return () => clearTimeout(t);
  }, [formData.isrc, editingPhonogram, validateIsrc]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isrcError) { toast.error('ISRC duplicado'); return; }
    try {
      if (editingPhonogram) { await axios.put(`${API_URL}/api/phonograms/${editingPhonogram.id}`, formData); toast.success('Actualizado'); }
      else { await axios.post(`${API_URL}/api/phonograms`, formData); toast.success('Creado'); }
      setShowModal(false); resetForm(); fetchPhonograms();
    } catch (err) {
      const d = err.response?.data?.detail;
      if (typeof d === 'object' && d?.error === 'ISRC_DUPLICATE') { setIsrcError({ is_duplicate: true, existing_record: d.existing_record, message: d.message }); toast.error(d.message); }
      else toast.error(typeof d === 'string' ? d : 'Error');
    }
  };

  const handleEdit = (p) => {
    setEditingPhonogram(p); setIsrcError(null); setIsrcValid(false);
    setFormData({ title: p.title, artist_id: p.artist_id || '', artist_name: p.artist_name || '', isrc: p.isrc || '', catalog_id: p.catalog_id, duration: p.duration || '', release_date: p.release_date || '', genre: p.genre || '', album: p.album || '', producer: p.producer || '', status: p.status });
    setShowModal(true);
  };

  const handleDelete = async (id) => { try { await axios.delete(`${API_URL}/api/phonograms/${id}`); toast.success('Eliminado'); setDeleteConfirm(null); fetchPhonograms(); } catch { toast.error('Error'); } };
  const resetForm = () => { setEditingPhonogram(null); setIsrcError(null); setIsrcValid(false); setFormData({ title: '', artist_id: '', artist_name: '', isrc: '', catalog_id: '', duration: '', release_date: '', genre: '', album: '', producer: '', status: 'active' }); };
  const handleArtistChange = (artistId) => { const a = artists.find(x => x.id === artistId); setFormData({ ...formData, artist_id: artistId, artist_name: a?.name || '' }); };

  const exportPhonograms = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/export/phonograms`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data); const a = document.createElement('a'); a.href = url; a.download = 'fonogramas_export.csv'; a.click();
      toast.success('Exportado');
    } catch { toast.error('Error'); }
  };

  return (
    <MainLayout>
      <Header title={t('phonograms.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar titulo, artista, ISRC..." className="pl-10" value={searchQuery} onChange={(e) => handleSearch(e.target.value)} data-testid="phonogram-search" />
          </div>
        </div>
      </Header>
      <div className="p-6" data-testid="phonograms-page">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Checkbox id="filterIsrc" checked={filterWithoutIsrc} onCheckedChange={(c) => { setFilterWithoutIsrc(c); setSkip(0); }} data-testid="filter-without-isrc" />
              <label htmlFor="filterIsrc" className="text-sm text-muted-foreground cursor-pointer">Solo sin ISRC</label>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportPhonograms}><Download className="w-4 h-4 mr-2" /> CSV</Button>
            <Button onClick={() => { resetForm(); setShowModal(true); }} className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="add-phonogram-btn">
              <Plus className="w-4 h-4 mr-2" /> {t('phonograms.addNew')}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="spinner w-8 h-8" /></div>
        ) : phonograms.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader><TableRow>
                <TableHead>Titulo</TableHead><TableHead>Artista</TableHead><TableHead>ISRC</TableHead><TableHead>Album</TableHead><TableHead>Catalogo</TableHead><TableHead>Socio</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Acciones</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {phonograms.map((p) => (
                  <TableRow key={p.id} data-testid={`phonogram-row-${p.id}`}>
                    <TableCell className="font-medium"><div className="flex items-center gap-2"><Music className="w-4 h-4 text-violet-500" />{p.title}</div></TableCell>
                    <TableCell>{p.artist_name || '-'}</TableCell>
                    <TableCell>
                      {p.has_valid_isrc ? (<div className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-500" /><span className="font-mono text-xs">{p.isrc}</span></div>)
                        : (<div className="flex items-center gap-1 text-amber-600"><AlertCircle className="w-3 h-3" /><span className="text-xs">Faltante</span></div>)}
                    </TableCell>
                    <TableCell className="text-sm">{p.album || '-'}</TableCell>
                    <TableCell className="text-sm">{p.catalog_name}</TableCell>
                    <TableCell className="text-sm">{p.partner_name}</TableCell>
                    <TableCell><span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>{p.status === 'active' ? 'Activo' : 'Inactivo'}</span></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(p)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(p)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination total={total} skip={skip} limit={limit} onPageChange={setSkip} />
          </Card>
        ) : (
          <div className="empty-state"><div className="empty-state-icon"><Music className="w-8 h-8" /></div><h3 className="text-lg font-semibold mb-2">Sin fonogramas</h3></div>
        )}
      </div>

      {/* Create/Edit */}
      <Dialog open={showModal} onOpenChange={(o) => { setShowModal(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingPhonogram ? 'Editar' : 'Nuevo'} Fonograma</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Titulo *</Label><Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required data-testid="phonogram-title-input" /></div>
                <div className="space-y-2"><Label>Artista</Label>
                  <Select value={formData.artist_id} onValueChange={handleArtistChange}>
                    <SelectTrigger data-testid="phonogram-artist-select"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                    <SelectContent>{artists.slice(0, 200).map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">ISRC {isrcValidating && <Loader2 className="w-3 h-3 animate-spin" />}{isrcValid && <CheckCircle className="w-3 h-3 text-emerald-500" />}{isrcError && <AlertTriangle className="w-3 h-3 text-red-500" />}</Label>
                  <Input value={formData.isrc} onChange={(e) => setFormData({ ...formData, isrc: e.target.value.toUpperCase() })} placeholder="USRC17607839" className={isrcError ? 'border-red-400' : isrcValid ? 'border-emerald-400' : ''} data-testid="phonogram-isrc-input" />
                </div>
                <div className="space-y-2"><Label>Catalogo *</Label>
                  <Select value={formData.catalog_id} onValueChange={(v) => setFormData({ ...formData, catalog_id: v })}>
                    <SelectTrigger data-testid="phonogram-catalog-select"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                    <SelectContent>{catalogs.slice(0, 200).map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              {isrcError && (
                <Alert variant="destructive" data-testid="isrc-duplicate-alert">
                  <AlertTriangle className="h-4 w-4" /><AlertDescription>
                    <p className="font-semibold mb-1">{isrcError.message}</p>
                    {isrcError.existing_record && (<div className="text-xs p-2 bg-red-50 rounded mt-1"><p>Tema: <strong>{isrcError.existing_record.title}</strong></p><p>Artista: {isrcError.existing_record.artist_name}</p></div>)}
                  </AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Album</Label><Input value={formData.album} onChange={(e) => setFormData({ ...formData, album: e.target.value })} /></div>
                <div className="space-y-2"><Label>Productor</Label><Input value={formData.producer} onChange={(e) => setFormData({ ...formData, producer: e.target.value })} /></div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" disabled={!formData.catalog_id || !!isrcError} data-testid="save-phonogram-btn">{editingPhonogram ? 'Actualizar' : 'Crear'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent><DialogHeader><DialogTitle>Confirmar</DialogTitle><DialogDescription>Se eliminara el fonograma permanentemente</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button><Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)}>Eliminar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Phonograms;
