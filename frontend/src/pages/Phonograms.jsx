import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '../components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '../components/ui/select';
import {
  Alert, AlertDescription
} from '../components/ui/alert';
import {
  Plus, Search, Edit, Trash2, Music, AlertCircle, CheckCircle, AlertTriangle, Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Phonograms = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [phonograms, setPhonograms] = useState([]);
  const [catalogs, setCatalogs] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWithoutIsrc, setFilterWithoutIsrc] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingPhonogram, setEditingPhonogram] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // ISRC validation state
  const [isrcValidating, setIsrcValidating] = useState(false);
  const [isrcError, setIsrcError] = useState(null);
  const [isrcValid, setIsrcValid] = useState(false);

  const [formData, setFormData] = useState({
    title: '', artist_id: '', artist_name: '', isrc: '', catalog_id: '',
    duration: '', release_date: '', genre: '', status: 'active'
  });

  useEffect(() => {
    fetchData();
    if (location.state?.action === 'create') setShowModal(true);
  }, [location.state]);

  useEffect(() => { fetchPhonograms(); }, [filterWithoutIsrc]);

  const fetchData = async () => {
    try {
      const [phonRes, catRes, artRes] = await Promise.all([
        axios.get(`${API_URL}/api/phonograms`),
        axios.get(`${API_URL}/api/catalogs`),
        axios.get(`${API_URL}/api/artists`)
      ]);
      setPhonograms(phonRes.data);
      setCatalogs(catRes.data);
      setArtists(artRes.data);
    } catch { toast.error('Error al cargar datos'); }
    finally { setLoading(false); }
  };

  const fetchPhonograms = async () => {
    try {
      const params = filterWithoutIsrc ? '?without_isrc=true' : '';
      const res = await axios.get(`${API_URL}/api/phonograms${params}`);
      setPhonograms(res.data);
    } catch {}
  };

  // Debounced ISRC validation
  const validateIsrc = useCallback(async (isrc, excludeId) => {
    if (!isrc || isrc.length < 5) {
      setIsrcError(null);
      setIsrcValid(false);
      return;
    }
    setIsrcValidating(true);
    try {
      const excludeParam = excludeId ? `?exclude_id=${excludeId}` : '';
      const res = await axios.get(`${API_URL}/api/isrc/validate/${encodeURIComponent(isrc)}${excludeParam}`);
      if (res.data.is_duplicate) {
        setIsrcError(res.data);
        setIsrcValid(false);
      } else {
        setIsrcError(null);
        setIsrcValid(true);
      }
    } catch {
      setIsrcError(null);
      setIsrcValid(false);
    } finally {
      setIsrcValidating(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.isrc) {
        validateIsrc(formData.isrc, editingPhonogram?.id);
      } else {
        setIsrcError(null);
        setIsrcValid(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [formData.isrc, editingPhonogram, validateIsrc]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isrcError) {
      toast.error('No se puede guardar: el ISRC ya está registrado');
      return;
    }
    try {
      const payload = { ...formData };
      if (editingPhonogram) {
        await axios.put(`${API_URL}/api/phonograms/${editingPhonogram.id}`, payload);
        toast.success('Fonograma actualizado exitosamente');
      } else {
        await axios.post(`${API_URL}/api/phonograms`, payload);
        toast.success('Fonograma creado exitosamente');
      }
      setShowModal(false);
      resetForm();
      fetchPhonograms();
    } catch (error) {
      const detail = error.response?.data?.detail;
      if (typeof detail === 'object' && detail?.error === 'ISRC_DUPLICATE') {
        setIsrcError({
          is_duplicate: true,
          existing_record: detail.existing_record,
          message: detail.message
        });
        toast.error(detail.message);
      } else {
        toast.error(typeof detail === 'string' ? detail : 'Error al guardar fonograma');
      }
    }
  };

  const handleEdit = (phonogram) => {
    setEditingPhonogram(phonogram);
    setIsrcError(null);
    setIsrcValid(false);
    setFormData({
      title: phonogram.title,
      artist_id: phonogram.artist_id || '',
      artist_name: phonogram.artist_name || '',
      isrc: phonogram.isrc || '',
      catalog_id: phonogram.catalog_id,
      duration: phonogram.duration || '',
      release_date: phonogram.release_date || '',
      genre: phonogram.genre || '',
      status: phonogram.status
    });
    setShowModal(true);
  };

  const handleDelete = async (phonogramId) => {
    try {
      await axios.delete(`${API_URL}/api/phonograms/${phonogramId}`);
      toast.success('Fonograma eliminado exitosamente');
      setDeleteConfirm(null);
      fetchPhonograms();
    } catch { toast.error('Error al eliminar fonograma'); }
  };

  const resetForm = () => {
    setEditingPhonogram(null);
    setIsrcError(null);
    setIsrcValid(false);
    setFormData({
      title: '', artist_id: '', artist_name: '', isrc: '', catalog_id: '',
      duration: '', release_date: '', genre: '', status: 'active'
    });
  };

  const handleArtistChange = (artistId) => {
    const artist = artists.find(a => a.id === artistId);
    setFormData({ ...formData, artist_id: artistId, artist_name: artist?.name || '' });
  };

  const filteredPhonograms = phonograms.filter(p =>
    p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.artist_name && p.artist_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (p.isrc && p.isrc.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
      <Header title={t('phonograms.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título, artista, ISRC..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="phonogram-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="phonograms-page">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <p className="text-muted-foreground">
              {filteredPhonograms.length} de {phonograms.length} fonogramas
            </p>
            <div className="flex items-center gap-2">
              <Checkbox
                id="filterIsrc"
                checked={filterWithoutIsrc}
                onCheckedChange={(checked) => setFilterWithoutIsrc(checked)}
                data-testid="filter-without-isrc"
              />
              <label htmlFor="filterIsrc" className="text-sm text-muted-foreground cursor-pointer">
                Solo sin ISRC
              </label>
            </div>
          </div>
          <Button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
            data-testid="add-phonogram-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('phonograms.addNew')}
          </Button>
        </div>

        {filteredPhonograms.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Título</TableHead>
                  <TableHead>Artista</TableHead>
                  <TableHead>ISRC</TableHead>
                  <TableHead>Catálogo</TableHead>
                  <TableHead>Socio</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPhonograms.map((p) => (
                  <TableRow key={p.id} className={!p.has_valid_isrc ? 'isrc-invalid' : ''} data-testid={`phonogram-row-${p.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Music className="w-4 h-4 text-violet-500" />
                        {p.title}
                      </div>
                    </TableCell>
                    <TableCell>{p.artist_name || '-'}</TableCell>
                    <TableCell>
                      {p.has_valid_isrc ? (
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                          <span className="font-mono text-sm">{p.isrc}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-amber-600">
                          <AlertCircle className="w-4 h-4" />
                          <span className="text-sm">Faltante</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{p.catalog_name}</TableCell>
                    <TableCell>{p.partner_name}</TableCell>
                    <TableCell>
                      <span className={`status-badge ${p.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                        {p.status === 'active' ? 'Activo' : 'Inactivo'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(p)} data-testid={`edit-phonogram-${p.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(p)} className="text-destructive" data-testid={`delete-phonogram-${p.id}`}>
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
            <div className="empty-state-icon"><Music className="w-8 h-8" /></div>
            <h3 className="text-lg font-semibold mb-2">{t('phonograms.noPhonograms')}</h3>
            <p className="text-muted-foreground text-sm mb-4">Comienza agregando tu primer fonograma</p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" /> {t('phonograms.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingPhonogram ? t('phonograms.edit') : t('phonograms.addNew')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Título *</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required data-testid="phonogram-title-input" />
                </div>
                <div className="space-y-2">
                  <Label>Artista *</Label>
                  <Select value={formData.artist_id} onValueChange={handleArtistChange}>
                    <SelectTrigger data-testid="phonogram-artist-select">
                      <SelectValue placeholder="Seleccionar artista" />
                    </SelectTrigger>
                    <SelectContent>
                      {artists.map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    ISRC
                    {isrcValidating && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
                    {isrcValid && <CheckCircle className="w-3 h-3 text-emerald-500" />}
                    {isrcError && <AlertTriangle className="w-3 h-3 text-red-500" />}
                  </Label>
                  <Input
                    value={formData.isrc}
                    onChange={(e) => setFormData({ ...formData, isrc: e.target.value.toUpperCase() })}
                    placeholder="USRC17607839"
                    className={isrcError ? 'border-red-400 focus:ring-red-400' : isrcValid ? 'border-emerald-400' : ''}
                    data-testid="phonogram-isrc-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Catálogo *</Label>
                  <Select value={formData.catalog_id} onValueChange={(v) => setFormData({ ...formData, catalog_id: v })}>
                    <SelectTrigger data-testid="phonogram-catalog-select">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      {catalogs.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name} ({c.partner_name})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* ISRC Duplicate Warning */}
              {isrcError && (
                <Alert variant="destructive" data-testid="isrc-duplicate-alert">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-semibold mb-1">{isrcError.message}</p>
                    {isrcError.existing_record && (
                      <div className="text-xs space-y-0.5 mt-2 p-2 bg-red-50 rounded">
                        <p>Tema: <strong>{isrcError.existing_record.title}</strong></p>
                        <p>Artista: {isrcError.existing_record.artist_name}</p>
                        <p>Catálogo: {isrcError.existing_record.catalog_name}</p>
                        <p>Socio: {isrcError.existing_record.partner_name}</p>
                      </div>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duración</Label>
                  <Input value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} placeholder="3:45" data-testid="phonogram-duration-input" />
                </div>
                <div className="space-y-2">
                  <Label>Fecha de Lanzamiento</Label>
                  <Input type="date" value={formData.release_date} onChange={(e) => setFormData({ ...formData, release_date: e.target.value })} data-testid="phonogram-release-date-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Género</Label>
                  <Input value={formData.genre} onChange={(e) => setFormData({ ...formData, genre: e.target.value })} placeholder="Pop, Rock, Reggaeton..." data-testid="phonogram-genre-input" />
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger data-testid="phonogram-status-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Activo</SelectItem>
                      <SelectItem value="inactive">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
              <Button
                type="submit"
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                disabled={!formData.catalog_id || !formData.artist_id || !!isrcError}
                data-testid="save-phonogram-btn"
              >
                {editingPhonogram ? 'Actualizar' : 'Crear'}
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
            <DialogDescription>{t('phonograms.deleteConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)} data-testid="confirm-delete-phonogram-btn">Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Phonograms;
