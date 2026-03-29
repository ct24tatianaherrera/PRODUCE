import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ScrollArea } from '../components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import {
  Users, Music, FolderOpen, User, ArrowLeft, CheckCircle, AlertCircle,
  CreditCard, Building2, Phone, Mail, MapPin, Camera, Calendar, Download, Eye
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PartnerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const photoInputRef = useRef(null);
  const [photoBlob, setPhotoBlob] = useState(null);

  useEffect(() => { fetchProfile(); }, [id]);

  const fetchProfile = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/partners/${id}/profile`);
      setProfile(res.data);
    } catch {
      toast.error('Error al cargar perfil');
      navigate('/partners');
    } finally { setLoading(false); }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await axios.post(`${API_URL}/api/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await axios.put(`${API_URL}/api/partners/${id}`, { photo_url: uploadRes.data.storage_path });
      toast.success('Foto actualizada');
      fetchProfile();
    } catch { toast.error('Error al subir foto'); }
    finally { setUploading(false); }
  };

  useEffect(() => {
    if (profile?.partner?.photo_url) {
      axios.get(`${API_URL}/api/files/${profile.partner.photo_url}`, { responseType: 'blob' })
        .then(res => setPhotoBlob(URL.createObjectURL(res.data)))
        .catch(() => {});
    }
    return () => { if (photoBlob) URL.revokeObjectURL(photoBlob); };
  }, [profile?.partner?.photo_url]);

  const exportPartnerData = async () => {
    if (!profile) return;
    try {
      const { partner, phonograms } = profile;
      const headers = ['TEMA', 'INTERPRETE', 'ALBUM', 'PRODUCTOR', 'ISRC', 'VIDEO', 'AUDIO'];
      const csvRows = [headers.join(',')];
      phonograms.forEach(p => {
        csvRows.push([`"${p.title}"`, `"${p.artist_name || ''}"`, `"${p.album || ''}"`, `"${p.producer || ''}"`, `"${p.isrc || ''}"`, p.has_video ? 'X' : '', p.has_audio ? 'X' : ''].join(','));
      });
      const blob = new Blob(['\ufeff' + csvRows.join('\n')], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `catalogo_${partner.name}.csv`; a.click();
      toast.success('Exportado');
    } catch { toast.error('Error'); }
  };

  if (loading) return <MainLayout><div className="flex items-center justify-center min-h-screen"><div className="spinner w-10 h-10" /></div></MainLayout>;
  if (!profile) return null;

  const { partner, catalogs, phonograms, albums } = profile;
  const bd = partner.bank_details || {};

  return (
    <MainLayout>
      <Header title="Perfil de Socio">
        <Button variant="ghost" onClick={() => navigate(-1)} className="ml-4"><ArrowLeft className="w-4 h-4 mr-2" /> Volver</Button>
      </Header>
      <div className="p-6" data-testid="partner-profile">
        {/* Hero with PRODUCE Logo */}
        <Card className="mb-6 border-0 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 p-6 text-white">
            <div className="flex items-center gap-6">
              <img src={`${API_URL}/api/branding/logo`} alt="PRODUCE" className="h-12 object-contain opacity-80" />
              <div className="border-l border-white/30 pl-6 flex items-center gap-6 flex-1">
                <div className="relative group">
                  {photoBlob ? (
                    <img src={photoBlob} alt={partner.name} className="w-20 h-20 rounded-full object-cover border-4 border-white/30" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                      <Building2 className="w-10 h-10" />
                    </div>
                  )}
                  <button onClick={() => photoInputRef.current?.click()} className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center" data-testid="upload-partner-photo">
                    <Camera className="w-5 h-5 text-white" />
                  </button>
                  <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  {uploading && <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center"><div className="spinner w-5 h-5" /></div>}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h1 className="text-2xl font-bold">{partner.name}</h1>
                    {partner.partner_number && <Badge className="bg-white/20 text-white border-0">ID: {partner.partner_number}</Badge>}
                    <Badge className={`border-0 ${partner.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'} text-white`}>
                      {partner.estado_produce || (partner.status === 'active' ? 'ACTIVO' : 'INACTIVO')}
                    </Badge>
                  </div>
                  <p className="text-blue-200 text-sm">{partner.person_type === 'fisica' ? 'Persona Natural' : 'Persona Juridica'}</p>
                  {partner.member_since && <p className="text-blue-300 text-xs mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Socio desde: {partner.member_since}</p>}
                </div>
              </div>
              <Button variant="secondary" className="bg-white/20 text-white hover:bg-white/30 border-0" onClick={exportPartnerData}>
                <Download className="w-4 h-4 mr-2" /> Exportar
              </Button>
            </div>
          </div>
        </Card>

        {/* Stats + Personal/Bank Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-1">
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center"><Music className="w-6 h-6 text-violet-500 mx-auto mb-2" /><p className="text-2xl font-bold">{profile.phonograms_count}</p><p className="text-xs text-muted-foreground">Fonogramas</p></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center"><CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-2" /><p className="text-2xl font-bold">{profile.phonograms_with_isrc}</p><p className="text-xs text-muted-foreground">Con ISRC</p></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center"><FolderOpen className="w-6 h-6 text-emerald-500 mx-auto mb-2" /><p className="text-2xl font-bold">{profile.catalogs_count}</p><p className="text-xs text-muted-foreground">Catalogos</p></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4 text-center"><Users className="w-6 h-6 text-blue-500 mx-auto mb-2" /><p className="text-2xl font-bold">{profile.artists_count}</p><p className="text-xs text-muted-foreground">Artistas</p></CardContent></Card>
          </div>

          {/* Personal Info */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><User className="w-5 h-5 text-blue-500" /> Datos Personales</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {partner.first_name && <div className="flex items-center gap-2 text-sm"><User className="w-4 h-4 text-muted-foreground" /><span>{partner.first_name} {partner.last_name}</span></div>}
                {partner.cedula && <div className="flex items-center gap-2 text-sm"><CreditCard className="w-4 h-4 text-muted-foreground" /><span>Cedula: {partner.cedula}</span></div>}
                {partner.ruc && <div className="flex items-center gap-2 text-sm"><CreditCard className="w-4 h-4 text-muted-foreground" /><span>RUC: {partner.ruc}</span></div>}
                {partner.email && <div className="flex items-center gap-2 text-sm"><Mail className="w-4 h-4 text-muted-foreground" /><span>{partner.email}</span></div>}
                {partner.phone && <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-muted-foreground" /><span>{partner.phone}</span></div>}
                {partner.address && <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-muted-foreground" /><span>{partner.address}</span></div>}
              </div>
            </CardContent>
          </Card>

          {/* Bank Info */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><CreditCard className="w-5 h-5 text-emerald-500" /> Datos Bancarios</CardTitle></CardHeader>
            <CardContent>
              {bd.bank_name ? (
                <div className="space-y-3">
                  <div className="text-sm"><p className="text-muted-foreground text-xs">Banco</p><p className="font-medium">{bd.bank_name}</p></div>
                  {bd.account_type && <div className="text-sm"><p className="text-muted-foreground text-xs">Tipo Cuenta</p><p className="font-medium">{bd.account_type === 'checking' ? 'Corriente' : 'Ahorros'}</p></div>}
                  {bd.account_number && <div className="text-sm"><p className="text-muted-foreground text-xs">Numero Cuenta</p><p className="font-medium font-mono">{bd.account_number}</p></div>}
                  {bd.swift_code && <div className="text-sm"><p className="text-muted-foreground text-xs">SWIFT</p><p className="font-medium font-mono">{bd.swift_code}</p></div>}
                </div>
              ) : (
                <div className="text-center py-4">
                  <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Sin datos bancarios</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tabs: Albums, Catalogs, Phonograms */}
        <Tabs defaultValue="catalogs" className="space-y-4">
          <TabsList>
            <TabsTrigger value="catalogs" data-testid="tab-catalogs">Catalogos Vinculados ({catalogs.length})</TabsTrigger>
            <TabsTrigger value="albums" data-testid="tab-albums">Albums ({albums?.length || 0})</TabsTrigger>
            <TabsTrigger value="phonograms" data-testid="tab-phonograms">Fonogramas ({phonograms.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="catalogs">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalogs.map(cat => (
                <Card key={cat.id} className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/catalogs/${cat.id}`)} data-testid={`partner-catalog-${cat.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2"><FolderOpen className="w-5 h-5 text-emerald-500" /><p className="font-medium">{cat.name}</p></div>
                      <Eye className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="secondary" className="bg-violet-100 text-violet-700">{cat.phonograms_count || 0} temas</Badge>
                      {(cat.phonograms_with_isrc !== undefined) && <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">{cat.phonograms_with_isrc} ISRC</Badge>}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {catalogs.length === 0 && <p className="text-muted-foreground text-sm col-span-3 text-center py-8">Sin catalogos vinculados</p>}
            </div>
          </TabsContent>

          <TabsContent value="albums">
            {albums?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {albums.map((album, i) => (
                  <Card key={i} className="border-0 shadow-sm" data-testid={`album-${i}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-violet-100"><Music className="w-5 h-5 text-violet-600" /></div>
                        <div><p className="font-medium">{album.name || 'Sin Album'}</p><p className="text-xs text-muted-foreground">{album.count} temas</p></div>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700">{album.with_isrc} ISRC</Badge>
                        {album.without_isrc > 0 && <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-700">{album.without_isrc} sin ISRC</Badge>}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">Sin albums registrados</p>
            )}
          </TabsContent>

          <TabsContent value="phonograms">
            <Card className="border-0 shadow-sm">
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Titulo</TableHead><TableHead>Artista</TableHead><TableHead>Album</TableHead><TableHead>ISRC</TableHead><TableHead>Catalogo</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {phonograms.slice(0, 200).map(p => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.title}</TableCell>
                        <TableCell>{p.artist_name || '-'}</TableCell>
                        <TableCell className="text-sm">{p.album || '-'}</TableCell>
                        <TableCell>
                          {p.isrc ? <div className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-500" /><span className="font-mono text-xs">{p.isrc}</span></div>
                            : <span className="text-amber-500 text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Faltante</span>}
                        </TableCell>
                        <TableCell className="text-sm">{p.catalog_name || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default PartnerProfile;
