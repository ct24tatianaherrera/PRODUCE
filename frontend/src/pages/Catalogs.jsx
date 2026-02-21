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
import { Plus, Search, Edit, Trash2, FolderOpen, Users } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Catalogs = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [catalogs, setCatalogs] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    partner_id: '',
    description: '',
    status: 'active'
  });

  useEffect(() => {
    fetchData();
    if (location.state?.action === 'create') {
      setShowModal(true);
    }
  }, [location.state]);

  const fetchData = async () => {
    try {
      const [catalogsRes, partnersRes] = await Promise.all([
        axios.get(`${API_URL}/api/catalogs`),
        axios.get(`${API_URL}/api/partners`)
      ]);
      setCatalogs(catalogsRes.data);
      setPartners(partnersRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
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
    setFormData({
      name: catalog.name,
      partner_id: catalog.partner_id,
      description: catalog.description || '',
      status: catalog.status
    });
    setShowModal(true);
  };

  const handleDelete = async (catalogId) => {
    try {
      await axios.delete(`${API_URL}/api/catalogs/${catalogId}`);
      toast.success('Catálogo eliminado exitosamente');
      setDeleteConfirm(null);
      fetchData();
    } catch (error) {
      toast.error('Error al eliminar catálogo');
    }
  };

  const resetForm = () => {
    setEditingCatalog(null);
    setFormData({
      name: '',
      partner_id: '',
      description: '',
      status: 'active'
    });
  };

  const filteredCatalogs = catalogs.filter(catalog =>
    catalog.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    catalog.partner_name.toLowerCase().includes(searchQuery.toLowerCase())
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
      <Header title={t('catalogs.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('common.search') + '...'}
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="catalog-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="catalogs-page">
        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            {t('common.showing')} {filteredCatalogs.length} {t('common.of')} {catalogs.length} {t('common.results')}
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
                  <TableHead>{t('catalogs.name')}</TableHead>
                  <TableHead>{t('catalogs.partner')}</TableHead>
                  <TableHead>{t('catalogs.description')}</TableHead>
                  <TableHead>{t('catalogs.phonograms')}</TableHead>
                  <TableHead>{t('catalogs.status')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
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
                    <TableCell className="max-w-xs truncate">
                      {catalog.description || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                        {catalog.phonograms_count}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`status-badge ${catalog.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                        {catalog.status === 'active' ? t('partners.active') : t('partners.inactive')}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(catalog)}
                          data-testid={`edit-catalog-${catalog.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(catalog)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`delete-catalog-${catalog.id}`}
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
              <FolderOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('catalogs.noCatalogs')}</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Comienza agregando tu primer catálogo
            </p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              {t('catalogs.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingCatalog ? t('catalogs.edit') : t('catalogs.addNew')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('catalogs.name')} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="catalog-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="partner_id">{t('catalogs.partner')} *</Label>
                <Select
                  value={formData.partner_id}
                  onValueChange={(value) => setFormData({ ...formData, partner_id: value })}
                  required
                >
                  <SelectTrigger data-testid="catalog-partner-select">
                    <SelectValue placeholder={t('common.selectOption')} />
                  </SelectTrigger>
                  <SelectContent>
                    {partners.map((partner) => (
                      <SelectItem key={partner.id} value={partner.id}>
                        {partner.name} ({partner.ruc})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t('catalogs.description')}</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  data-testid="catalog-description-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">{t('catalogs.status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger data-testid="catalog-status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('partners.active')}</SelectItem>
                    <SelectItem value="inactive">{t('partners.inactive')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button 
                type="submit" 
                className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                disabled={!formData.partner_id}
                data-testid="save-catalog-btn"
              >
                {editingCatalog ? t('common.update') : t('common.create')}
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
              {t('catalogs.deleteConfirm')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleDelete(deleteConfirm?.id)}
              data-testid="confirm-delete-catalog-btn"
            >
              {t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Catalogs;
