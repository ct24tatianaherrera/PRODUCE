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
  Plus, Search, Edit, Trash2, Building2, CreditCard, Phone, MapPin, Filter, X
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
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [formData, setFormData] = useState({
    name: '', ruc: '', email: '', phone: '', address: '',
    person_type: 'juridica', status: 'active', payment_status: 'active',
    bank_details: { bank_name: '', account_type: '', account_number: '', swift_code: '' }
  });

  useEffect(() => {
    fetchPartners();
    if (location.state?.action === 'create') setShowModal(true);
  }, [location.state]);

  const fetchPartners = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/partners`);
      setPartners(res.data);
    } catch { toast.error('Error al cargar socios'); }
    finally { setLoading(false); }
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
      name: partner.name, ruc: partner.ruc, email: partner.email || '',
      phone: partner.phone || '', address: partner.address || '',
      person_type: partner.person_type || 'juridica',
      status: partner.status, payment_status: partner.payment_status || 'active',
      bank_details: partner.bank_details || { bank_name: '', account_type: '', account_number: '', swift_code: '' }
    });
    setShowModal(true);
  };

  const handleDelete = async (partnerId) => {
    try {
      await axios.delete(`${API_URL}/api/partners/${partnerId}`);
      toast.success('Socio eliminado exitosamente');
      setDeleteConfirm(null);
      fetchPartners();
    } catch { toast.error('Error al eliminar socio'); }
  };

  const resetForm = () => {
    setEditingPartner(null);
    setFormData({
      name: '', ruc: '', email: '', phone: '', address: '',
      person_type: 'juridica', status: 'active', payment_status: 'active',
      bank_details: { bank_name: '', account_type: '', account_number: '', swift_code: '' }
    });
  };

  const filteredPartners = partners.filter(p => {
    const matchSearch = !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.ruc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.phone && p.phone.includes(searchQuery));
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchType = filterType === 'all' || p.person_type === filterType;
    return matchSearch && matchStatus && matchType;
  });

  const hasActiveFilters = filterStatus !== 'all' || filterType !== 'all';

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
              placeholder="Buscar por nombre, RUC, email, teléfono..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="partner-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="partners-page">
        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]" data-testid="filter-status">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="active">Activo</SelectItem>
              <SelectItem value="inactive">Inactivo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[160px]" data-testid="filter-person-type">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los tipos</SelectItem>
              <SelectItem value="fisica">Persona Física</SelectItem>
              <SelectItem value="juridica">Persona Jurídica</SelectItem>
            </SelectContent>
          </Select>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setFilterStatus('all'); setFilterType('all'); }}>
              <X className="w-3 h-3 mr-1" /> Limpiar
            </Button>
          )}
          <div className="flex-1" />
          <p className="text-sm text-muted-foreground">
            {filteredPartners.length} de {partners.length} socios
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
                  <TableHead>Nombre</TableHead>
                  <TableHead>RUC</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Banco</TableHead>
                  <TableHead>Catálogos</TableHead>
                  <TableHead>Fonogramas</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPartners.map((partner) => (
                  <TableRow
                    key={partner.id}
                    className="cursor-pointer hover:bg-muted/50"
                    data-testid={`partner-row-${partner.id}`}
                  >
                    <TableCell className="font-medium">
                      <button
                        className="text-left hover:text-[hsl(217,91%,60%)] transition-colors"
                        onClick={() => navigate(`/partners/${partner.id}`)}
                        data-testid={`partner-name-link-${partner.id}`}
                      >
                        {partner.name}
                      </button>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{partner.ruc}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {partner.person_type === 'fisica' ? 'Física' : 'Jurídica'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{partner.phone || '-'}</TableCell>
                    <TableCell className="text-sm max-w-[150px] truncate">{partner.email || '-'}</TableCell>
                    <TableCell className="text-xs">
                      {partner.bank_details?.bank_name ? (
                        <span className="text-emerald-600">{partner.bank_details.bank_name}</span>
                      ) : (
                        <span className="text-amber-500">Sin datos</span>
                      )}
                    </TableCell>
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
                        {partner.status === 'active' ? 'Activo' : 'Inactivo'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(partner)} data-testid={`edit-partner-${partner.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(partner)} className="text-destructive hover:text-destructive" data-testid={`delete-partner-${partner.id}`}>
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
            <div className="empty-state-icon"><Building2 className="w-8 h-8" /></div>
            <h3 className="text-lg font-semibold mb-2">{t('partners.noPartners')}</h3>
            <p className="text-muted-foreground text-sm mb-4">Comienza agregando tu primer socio</p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" /> {t('partners.addNew')}
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPartner ? t('partners.edit') : t('partners.addNew')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nombre *</Label>
                  <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="partner-name-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ruc">RUC *</Label>
                  <Input id="ruc" value={formData.ruc} onChange={(e) => setFormData({ ...formData, ruc: e.target.value })} required data-testid="partner-ruc-input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} data-testid="partner-email-input" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} data-testid="partner-phone-input" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <Textarea id="address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} rows={2} data-testid="partner-address-input" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Persona</Label>
                  <Select value={formData.person_type} onValueChange={(v) => setFormData({ ...formData, person_type: v })}>
                    <SelectTrigger data-testid="partner-person-type-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fisica">Persona Física</SelectItem>
                      <SelectItem value="juridica">Persona Jurídica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger data-testid="partner-status-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Activo</SelectItem>
                      <SelectItem value="inactive">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Estado de Pago</Label>
                  <Select value={formData.payment_status} onValueChange={(v) => setFormData({ ...formData, payment_status: v })}>
                    <SelectTrigger data-testid="partner-payment-status-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Activo</SelectItem>
                      <SelectItem value="inactive">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Bank Details */}
              <div className="border-t pt-4">
                <h4 className="font-semibold mb-4 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Datos Bancarios
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Banco</Label>
                    <Input value={formData.bank_details.bank_name} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, bank_name: e.target.value } })} data-testid="partner-bank-name-input" />
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo de Cuenta</Label>
                    <Select value={formData.bank_details.account_type} onValueChange={(v) => setFormData({ ...formData, bank_details: { ...formData.bank_details, account_type: v } })}>
                      <SelectTrigger data-testid="partner-account-type-select"><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="checking">Corriente</SelectItem>
                        <SelectItem value="savings">Ahorros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Número de Cuenta</Label>
                    <Input value={formData.bank_details.account_number} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, account_number: e.target.value } })} data-testid="partner-account-number-input" />
                  </div>
                  <div className="space-y-2">
                    <Label>Código SWIFT</Label>
                    <Input value={formData.bank_details.swift_code} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, swift_code: e.target.value } })} data-testid="partner-swift-input" />
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="save-partner-btn">
                {editingPartner ? 'Actualizar' : 'Crear'}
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
            <DialogDescription>{t('partners.deleteConfirm')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)} data-testid="confirm-delete-btn">Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Partners;
