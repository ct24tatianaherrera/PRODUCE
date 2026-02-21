import React, { useState, useEffect } from 'react';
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
import { Plus, Search, Edit, Trash2, Music, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Phonograms = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [phonograms, setPhonograms] = useState([]);
  const [catalogs, setCatalogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWithoutIsrc, setFilterWithoutIsrc] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingPhonogram, setEditingPhonogram] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    isrc: '',
    catalog_id: '',
    duration: '',
    release_date: '',
    genre: '',
    status: 'active'
  });

  useEffect(() => {
    fetchData();
    if (location.state?.action === 'create') {
      setShowModal(true);
    }
  }, [location.state]);

  useEffect(() => {
    fetchPhonograms();
  }, [filterWithoutIsrc]);

  const fetchData = async () => {
    try {
      const [phonogramsRes, catalogsRes] = await Promise.all([
        axios.get(`${API_URL}/api/phonograms`),
        axios.get(`${API_URL}/api/catalogs`)
      ]);
      setPhonograms(phonogramsRes.data);
      setCatalogs(catalogsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const fetchPhonograms = async () => {
    try {
      const params = filterWithoutIsrc ? '?without_isrc=true' : '';
      const response = await axios.get(`${API_URL}/api/phonograms${params}`);
      setPhonograms(response.data);
    } catch (error) {
      console.error('Failed to fetch phonograms:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPhonogram) {
        await axios.put(`${API_URL}/api/phonograms/${editingPhonogram.id}`, formData);
        toast.success('Fonograma actualizado exitosamente');
      } else {
        await axios.post(`${API_URL}/api/phonograms`, formData);
        toast.success('Fonograma creado exitosamente');
      }
      setShowModal(false);
      resetForm();
      fetchPhonograms();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar fonograma');
    }
  };

  const handleEdit = (phonogram) => {
    setEditingPhonogram(phonogram);
    setFormData({
      title: phonogram.title,
      artist: phonogram.artist,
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
    } catch (error) {
      toast.error('Error al eliminar fonograma');
    }
  };

  const resetForm = () => {
    setEditingPhonogram(null);
    setFormData({
      title: '',
      artist: '',
      isrc: '',
      catalog_id: '',
      duration: '',
      release_date: '',
      genre: '',
      status: 'active'
    });
  };

  const filteredPhonograms = phonograms.filter(phonogram =>
    phonogram.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    phonogram.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (phonogram.isrc && phonogram.isrc.toLowerCase().includes(searchQuery.toLowerCase()))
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
              placeholder={t('common.search') + ' (título, artista, ISRC)...'}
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
              {t('common.showing')} {filteredPhonograms.length} {t('common.of')} {phonograms.length} {t('common.results')}
            </p>
            <div className="flex items-center gap-2">
              <Checkbox
                id="filterIsrc"
                checked={filterWithoutIsrc}
                onCheckedChange={(checked) => setFilterWithoutIsrc(checked)}
                data-testid="filter-without-isrc"
              />
              <label htmlFor="filterIsrc" className="text-sm text-muted-foreground cursor-pointer">
                {t('phonograms.filterWithoutIsrc')}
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
                  <TableHead>{t('phonograms.titleField')}</TableHead>
                  <TableHead>{t('phonograms.artist')}</TableHead>
                  <TableHead>{t('phonograms.isrc')}</TableHead>
                  <TableHead>{t('phonograms.catalog')}</TableHead>
                  <TableHead>{t('phonograms.partner')}</TableHead>
                  <TableHead>{t('phonograms.status')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPhonograms.map((phonogram) => (
                  <TableRow 
                    key={phonogram.id} 
                    className={!phonogram.has_valid_isrc ? 'isrc-invalid' : ''}
                    data-testid={`phonogram-row-${phonogram.id}`}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Music className="w-4 h-4 text-violet-500" />
                        {phonogram.title}
                      </div>
                    </TableCell>
                    <TableCell>{phonogram.artist}</TableCell>
                    <TableCell>
                      {phonogram.has_valid_isrc ? (
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                          <span className="font-mono text-sm">{phonogram.isrc}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-amber-600">
                          <AlertCircle className="w-4 h-4" />
                          <span className="text-sm">{t('phonograms.missingIsrc')}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{phonogram.catalog_name}</TableCell>
                    <TableCell>{phonogram.partner_name}</TableCell>
                    <TableCell>
                      <span className={`status-badge ${phonogram.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                        {phonogram.status === 'active' ? t('partners.active') : t('partners.inactive')}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(phonogram)}
                          data-testid={`edit-phonogram-${phonogram.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(phonogram)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`delete-phonogram-${phonogram.id}`}
                        >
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
            <div className="empty-state-icon">
              <Music className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('phonograms.noPhonograms')}</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Comienza agregando tu primer fonograma
            </p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              {t('phonograms.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPhonogram ? t('phonograms.edit') : t('phonograms.addNew')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">{t('phonograms.titleField')} *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    data-testid="phonogram-title-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="artist">{t('phonograms.artist')} *</Label>
                  <Input
                    id="artist"
                    value={formData.artist}
                    onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                    required
                    data-testid="phonogram-artist-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="isrc" className="flex items-center gap-2">
                    {t('phonograms.isrc')}
                    {!formData.isrc && (
                      <span className="text-xs text-amber-600">(Recomendado)</span>
                    )}
                  </Label>
                  <Input
                    id="isrc"
                    value={formData.isrc}
                    onChange={(e) => setFormData({ ...formData, isrc: e.target.value.toUpperCase() })}
                    placeholder="USRC17607839"
                    className={!formData.isrc ? 'border-amber-300' : ''}
                    data-testid="phonogram-isrc-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="catalog_id">{t('phonograms.catalog')} *</Label>
                  <Select
                    value={formData.catalog_id}
                    onValueChange={(value) => setFormData({ ...formData, catalog_id: value })}
                    required
                  >
                    <SelectTrigger data-testid="phonogram-catalog-select">
                      <SelectValue placeholder={t('common.selectOption')} />
                    </SelectTrigger>
                    <SelectContent>
                      {catalogs.map((catalog) => (
                        <SelectItem key={catalog.id} value={catalog.id}>
                          {catalog.name} ({catalog.partner_name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">{t('phonograms.duration')}</Label>
                  <Input
                    id="duration"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    placeholder="3:45"
                    data-testid="phonogram-duration-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="release_date">{t('phonograms.releaseDate')}</Label>
                  <Input
                    id="release_date"
                    type="date"
                    value={formData.release_date}
                    onChange={(e) => setFormData({ ...formData, release_date: e.target.value })}
                    data-testid="phonogram-release-date-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="genre">{t('phonograms.genre')}</Label>
                  <Input
                    id="genre"
                    value={formData.genre}
                    onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                    placeholder="Pop, Rock, Reggaeton..."
                    data-testid="phonogram-genre-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">{t('phonograms.status')}</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger data-testid="phonogram-status-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">{t('partners.active')}</SelectItem>
                      <SelectItem value="inactive">{t('partners.inactive')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button 
                type="submit" 
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                disabled={!formData.catalog_id}
                data-testid="save-phonogram-btn"
              >
                {editingPhonogram ? t('common.update') : t('common.create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('common.confirm')}</DialogTitle>
            <DialogDescription>
              {t('phonograms.deleteConfirm')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleDelete(deleteConfirm?.id)}
              data-testid="confirm-delete-phonogram-btn"
            >
              {t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Phonograms;
