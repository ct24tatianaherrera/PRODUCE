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
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Building2,
  FolderOpen,
  Music,
  CreditCard
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Partners = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    ruc: '',
    email: '',
    phone: '',
    address: '',
    status: 'active',
    bank_details: {
      bank_name: '',
      account_type: '',
      account_number: '',
      swift_code: ''
    }
  });

  useEffect(() => {
    fetchPartners();
    if (location.state?.action === 'create') {
      setShowModal(true);
    }
  }, [location.state]);

  const fetchPartners = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/partners`);
      setPartners(response.data);
    } catch (error) {
      console.error('Failed to fetch partners:', error);
      toast.error('Error al cargar socios');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPartner) {
        await axios.put(`${API_URL}/api/partners/${editingPartner.id}`, formData);
        toast.success('Socio actualizado exitosamente');
      } else {
        await axios.post(`${API_URL}/api/partners`, formData);
        toast.success('Socio creado exitosamente');
      }
      setShowModal(false);
      resetForm();
      fetchPartners();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar socio');
    }
  };

  const handleEdit = (partner) => {
    setEditingPartner(partner);
    setFormData({
      name: partner.name,
      ruc: partner.ruc,
      email: partner.email || '',
      phone: partner.phone || '',
      address: partner.address || '',
      status: partner.status,
      bank_details: partner.bank_details || {
        bank_name: '',
        account_type: '',
        account_number: '',
        swift_code: ''
      }
    });
    setShowModal(true);
  };

  const handleDelete = async (partnerId) => {
    try {
      await axios.delete(`${API_URL}/api/partners/${partnerId}`);
      toast.success('Socio eliminado exitosamente');
      setDeleteConfirm(null);
      fetchPartners();
    } catch (error) {
      toast.error('Error al eliminar socio');
    }
  };

  const resetForm = () => {
    setEditingPartner(null);
    setFormData({
      name: '',
      ruc: '',
      email: '',
      phone: '',
      address: '',
      status: 'active',
      bank_details: {
        bank_name: '',
        account_type: '',
        account_number: '',
        swift_code: ''
      }
    });
  };

  const filteredPartners = partners.filter(partner =>
    partner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    partner.ruc.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (partner.email && partner.email.toLowerCase().includes(searchQuery.toLowerCase()))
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
      <Header title={t('partners.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('common.search') + '...'}
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="partner-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="partners-page">
        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            {t('common.showing')} {filteredPartners.length} {t('common.of')} {partners.length} {t('common.results')}
          </p>
          <Button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
            data-testid="add-partner-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            {t('partners.addNew')}
          </Button>
        </div>

        {filteredPartners.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t('partners.name')}</TableHead>
                  <TableHead>{t('partners.ruc')}</TableHead>
                  <TableHead>{t('partners.email')}</TableHead>
                  <TableHead>{t('partners.catalogs')}</TableHead>
                  <TableHead>{t('partners.phonograms')}</TableHead>
                  <TableHead>{t('partners.status')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPartners.map((partner) => (
                  <TableRow key={partner.id} data-testid={`partner-row-${partner.id}`}>
                    <TableCell className="font-medium">{partner.name}</TableCell>
                    <TableCell>{partner.ruc}</TableCell>
                    <TableCell>{partner.email || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                        {partner.catalogs_count}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                        {partner.phonograms_count}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`status-badge ${partner.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                        {partner.status === 'active' ? t('partners.active') : t('partners.inactive')}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(partner)}
                          data-testid={`edit-partner-${partner.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(partner)}
                          className="text-destructive hover:text-destructive"
                          data-testid={`delete-partner-${partner.id}`}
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
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{t('partners.noPartners')}</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Comienza agregando tu primer socio
            </p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              {t('partners.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPartner ? t('partners.edit') : t('partners.addNew')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('partners.name')} *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="partner-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ruc">{t('partners.ruc')} *</Label>
                  <Input
                    id="ruc"
                    value={formData.ruc}
                    onChange={(e) => setFormData({ ...formData, ruc: e.target.value })}
                    required
                    data-testid="partner-ruc-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t('partners.email')}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="partner-email-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t('partners.phone')}</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    data-testid="partner-phone-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">{t('partners.address')}</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={2}
                  data-testid="partner-address-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">{t('partners.status')}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger data-testid="partner-status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('partners.active')}</SelectItem>
                    <SelectItem value="inactive">{t('partners.inactive')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Bank Details */}
              <div className="border-t pt-4">
                <h4 className="font-semibold mb-4 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  {t('partners.bankDetails')}
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bank_name">{t('partners.bankName')}</Label>
                    <Input
                      id="bank_name"
                      value={formData.bank_details.bank_name}
                      onChange={(e) => setFormData({
                        ...formData,
                        bank_details: { ...formData.bank_details, bank_name: e.target.value }
                      })}
                      data-testid="partner-bank-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account_type">{t('partners.accountType')}</Label>
                    <Select
                      value={formData.bank_details.account_type}
                      onValueChange={(value) => setFormData({
                        ...formData,
                        bank_details: { ...formData.bank_details, account_type: value }
                      })}
                    >
                      <SelectTrigger data-testid="partner-account-type-select">
                        <SelectValue placeholder={t('common.selectOption')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="checking">Corriente</SelectItem>
                        <SelectItem value="savings">Ahorros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account_number">{t('partners.accountNumber')}</Label>
                    <Input
                      id="account_number"
                      value={formData.bank_details.account_number}
                      onChange={(e) => setFormData({
                        ...formData,
                        bank_details: { ...formData.bank_details, account_number: e.target.value }
                      })}
                      data-testid="partner-account-number-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="swift_code">{t('partners.swiftCode')}</Label>
                    <Input
                      id="swift_code"
                      value={formData.bank_details.swift_code}
                      onChange={(e) => setFormData({
                        ...formData,
                        bank_details: { ...formData.bank_details, swift_code: e.target.value }
                      })}
                      data-testid="partner-swift-input"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="save-partner-btn">
                {editingPartner ? t('common.update') : t('common.create')}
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
              {t('partners.deleteConfirm')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleDelete(deleteConfirm?.id)}
              data-testid="confirm-delete-btn"
            >
              {t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Partners;
