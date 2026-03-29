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
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Plus, Search, Edit, Trash2, Building2, CreditCard, Filter, X, Download } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Partners = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [partners, setPartners] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [skip, setSkip] = useState(0);
  const limit = 50;
  const [showModal, setShowModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [formData, setFormData] = useState({
    name: '', ruc: '', email: '', phone: '', address: '',
    person_type: 'juridica', status: 'active', payment_status: 'active',
    bank_details: { bank_name: '', account_type: '', account_number: '', swift_code: '' }
  });

  useEffect(() => { fetchPartners(); }, [skip, searchQuery, filterStatus, filterType]);
  useEffect(() => { if (location.state?.action === 'create') setShowModal(true); }, [location.state]);

  const fetchPartners = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
      if (searchQuery) params.set('search', searchQuery);
      if (filterStatus !== 'all') params.set('status', filterStatus);
      if (filterType !== 'all') params.set('person_type', filterType);
      const res = await axios.get(`${API_URL}/api/partners?${params}`);
      setPartners(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch { toast.error('Error al cargar socios'); }
    finally { setLoading(false); }
  };

  const handleSearch = (val) => { setSearchQuery(val); setSkip(0); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPartner) {
        await axios.put(`${API_URL}/api/partners/${editingPartner.id}`, formData);
        toast.success('Socio actualizado');
      } else {
        await axios.post(`${API_URL}/api/partners`, formData);
        toast.success('Socio creado');
      }
      setShowModal(false);
      resetForm();
      fetchPartners();
    } catch (error) { toast.error(error.response?.data?.detail || 'Error'); }
  };

  const handleEdit = (p) => {
    setEditingPartner(p);
    setFormData({
      name: p.name, ruc: p.ruc || '', email: p.email || '', phone: p.phone || '', address: p.address || '',
      person_type: p.person_type || 'juridica', status: p.status, payment_status: p.payment_status || 'active',
      bank_details: p.bank_details || { bank_name: '', account_type: '', account_number: '', swift_code: '' }
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    try { await axios.delete(`${API_URL}/api/partners/${id}`); toast.success('Eliminado'); setDeleteConfirm(null); fetchPartners(); }
    catch { toast.error('Error'); }
  };

  const resetForm = () => {
    setEditingPartner(null);
    setFormData({ name: '', ruc: '', email: '', phone: '', address: '', person_type: 'juridica', status: 'active', payment_status: 'active', bank_details: { bank_name: '', account_type: '', account_number: '', swift_code: '' } });
  };

  const exportPartners = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/export/partners`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = 'socios_export.csv'; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Exportado');
    } catch { toast.error('Error al exportar'); }
  };

  return (
    <MainLayout>
      <Header title={t('partners.title')}>
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar nombre, RUC, email, telefono..." className="pl-10" value={searchQuery} onChange={(e) => handleSearch(e.target.value)} data-testid="partner-search" />
          </div>
        </div>
      </Header>
      <div className="p-6" data-testid="partners-page">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setSkip(0); }}>
            <SelectTrigger className="w-[140px]" data-testid="filter-status"><SelectValue placeholder="Estado" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">Activo</SelectItem>
              <SelectItem value="inactive">Inactivo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={v => { setFilterType(v); setSkip(0); }}>
            <SelectTrigger className="w-[160px]" data-testid="filter-person-type"><SelectValue placeholder="Tipo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="fisica">Persona Fisica</SelectItem>
              <SelectItem value="juridica">Persona Juridica</SelectItem>
            </SelectContent>
          </Select>
          {(filterStatus !== 'all' || filterType !== 'all') && (
            <Button variant="ghost" size="sm" onClick={() => { setFilterStatus('all'); setFilterType('all'); setSkip(0); }}><X className="w-3 h-3 mr-1" /> Limpiar</Button>
          )}
          <div className="flex-1" />
          <Button variant="outline" onClick={exportPartners}><Download className="w-4 h-4 mr-2" /> CSV</Button>
          <Button onClick={() => { resetForm(); setShowModal(true); }} className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="add-partner-btn">
            <Plus className="w-4 h-4 mr-2" /> {t('partners.addNew')}
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="spinner w-8 h-8" /></div>
        ) : partners.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Cedula</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Telefono</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Socio Desde</TableHead>
                  <TableHead>Catalogos</TableHead>
                  <TableHead>Temas</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partners.map((p) => (
                  <TableRow key={p.id} data-testid={`partner-row-${p.id}`}>
                    <TableCell className="text-xs text-muted-foreground">{p.partner_number || '-'}</TableCell>
                    <TableCell className="font-medium">
                      <button className="text-left hover:text-[hsl(217,91%,60%)] transition-colors" onClick={() => navigate(`/partners/${p.id}`)} data-testid={`partner-name-link-${p.id}`}>
                        {p.name}
                      </button>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{p.cedula || p.ruc || '-'}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{p.person_type === 'fisica' ? 'Natural' : 'Juridica'}</Badge></TableCell>
                    <TableCell className="text-sm">{p.phone || '-'}</TableCell>
                    <TableCell className="text-sm max-w-[130px] truncate">{p.email || '-'}</TableCell>
                    <TableCell className="text-xs">{p.member_since || '-'}</TableCell>
                    <TableCell><Badge variant="secondary" className="bg-emerald-100 text-emerald-700">{p.catalogs_count}</Badge></TableCell>
                    <TableCell><Badge variant="secondary" className="bg-violet-100 text-violet-700">{p.phonograms_count}</Badge></TableCell>
                    <TableCell>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                        {p.estado_produce || (p.status === 'active' ? 'Activo' : 'Inactivo')}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(p)} data-testid={`edit-partner-${p.id}`}><Edit className="w-4 h-4" /></Button>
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
          <div className="empty-state">
            <div className="empty-state-icon"><Building2 className="w-8 h-8" /></div>
            <h3 className="text-lg font-semibold mb-2">{t('partners.noPartners')}</h3>
            <p className="text-muted-foreground text-sm mb-4">Comienza agregando tu primer socio</p>
            <Button onClick={() => setShowModal(true)}><Plus className="w-4 h-4 mr-2" /> {t('partners.addNew')}</Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(o) => { setShowModal(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingPartner ? 'Editar Socio' : 'Nuevo Socio'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Nombre *</Label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="partner-name-input" /></div>
                <div className="space-y-2"><Label>RUC / Cedula</Label><Input value={formData.ruc} onChange={(e) => setFormData({ ...formData, ruc: e.target.value })} data-testid="partner-ruc-input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} /></div>
                <div className="space-y-2"><Label>Telefono</Label><Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} /></div>
              </div>
              <div className="space-y-2"><Label>Direccion</Label><Textarea value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} rows={2} /></div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select value={formData.person_type} onValueChange={(v) => setFormData({ ...formData, person_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="fisica">Persona Natural</SelectItem><SelectItem value="juridica">Persona Juridica</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="active">Activo</SelectItem><SelectItem value="inactive">Inactivo</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Pagos</Label>
                  <Select value={formData.payment_status} onValueChange={(v) => setFormData({ ...formData, payment_status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="active">Activo</SelectItem><SelectItem value="inactive">Inactivo</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="border-t pt-4">
                <h4 className="font-semibold mb-4 flex items-center gap-2"><CreditCard className="w-4 h-4" /> Datos Bancarios</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Banco</Label><Input value={formData.bank_details.bank_name} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, bank_name: e.target.value } })} /></div>
                  <div className="space-y-2"><Label>Tipo Cuenta</Label>
                    <Select value={formData.bank_details.account_type} onValueChange={(v) => setFormData({ ...formData, bank_details: { ...formData.bank_details, account_type: v } })}>
                      <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                      <SelectContent><SelectItem value="checking">Corriente</SelectItem><SelectItem value="savings">Ahorros</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Numero Cuenta</Label><Input value={formData.bank_details.account_number} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, account_number: e.target.value } })} /></div>
                  <div className="space-y-2"><Label>SWIFT</Label><Input value={formData.bank_details.swift_code} onChange={(e) => setFormData({ ...formData, bank_details: { ...formData.bank_details, swift_code: e.target.value } })} /></div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="save-partner-btn">{editingPartner ? 'Actualizar' : 'Crear'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent><DialogHeader><DialogTitle>Confirmar</DialogTitle><DialogDescription>{t('partners.deleteConfirm')}</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancelar</Button><Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)}>Eliminar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Partners;
