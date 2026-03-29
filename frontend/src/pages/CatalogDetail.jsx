import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import Pagination from '../components/Pagination';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import {
  ArrowLeft, Search, Download, FolderOpen, Music, Users, CheckCircle, AlertCircle, FileText, Video, Headphones
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const CatalogDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [skip, setSkip] = useState(0);
  const limit = 50;

  useEffect(() => { fetchDetail(); }, [id, skip, search]);

  const fetchDetail = async () => {
    try {
      const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
      if (search) params.set('search', search);
      const res = await axios.get(`${API_URL}/api/catalogs/${id}/detail?${params}`);
      setData(res.data);
    } catch {
      toast.error('Error al cargar catálogo');
      navigate('/catalogs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (val) => {
    setSearch(val);
    setSkip(0);
  };

  const exportCatalog = async () => {
    if (!data) return;
    try {
      const res = await axios.get(`${API_URL}/api/phonograms?catalog_id=${id}&limit=50000`);
      const items = res.data.items || [];
      const headers = ['TEMA', 'INTERPRETE', 'PRODUCTOR', 'ALBUM', 'ISRC', 'VIDEO', 'AUDIO'];
      const csvRows = [headers.join(',')];
      items.forEach(p => {
        csvRows.push([
          `"${(p.title || '').replace(/"/g, '""')}"`,
          `"${(p.artist_name || '').replace(/"/g, '""')}"`,
          `"${(p.producer || '').replace(/"/g, '""')}"`,
          `"${(p.album || '').replace(/"/g, '""')}"`,
          `"${p.isrc || ''}"`,
          p.has_video ? 'X' : '',
          p.has_audio ? 'X' : ''
        ].join(','));
      });
      const blob = new Blob(['\ufeff' + csvRows.join('\n')], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catalogo_${data.catalog?.name || id}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Catálogo exportado');
    } catch { toast.error('Error al exportar'); }
  };

  if (loading) {
    return <MainLayout><div className="flex items-center justify-center min-h-screen"><div className="spinner w-10 h-10" /></div></MainLayout>;
  }
  if (!data) return null;
  const { catalog, partner, phonograms, total_phonograms, all_phonograms_count, phonograms_with_isrc, phonograms_without_isrc, artists, artists_count } = data;

  return (
    <MainLayout>
      <Header title={`Catálogo: ${catalog.name}`}>
        <Button variant="ghost" onClick={() => navigate(-1)} className="ml-4"><ArrowLeft className="w-4 h-4 mr-2" /> Volver</Button>
      </Header>
      <div className="p-6" data-testid="catalog-detail-page">
        {/* Header Card - PRODUCE format */}
        <Card className="mb-6 border-0 shadow-sm bg-gradient-to-r from-blue-900 to-blue-700 text-white">
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <img src={`${API_URL}/api/branding/logo`} alt="PRODUCE" className="h-10 object-contain opacity-80" />
              <div className="border-l border-white/30 pl-4">
                <h2 className="text-xl font-bold">CATÁLOGO OFICIAL</h2>
                <p className="text-blue-200 text-sm">{catalog.name}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
              <div><p className="text-2xl font-bold">{partner?.name || '-'}</p><p className="text-xs text-blue-200">Socio</p></div>
              <div><p className="text-2xl font-bold">{partner?.partner_number || '-'}</p><p className="text-xs text-blue-200">ID Socio</p></div>
              <div><p className="text-2xl font-bold">{all_phonograms_count}</p><p className="text-xs text-blue-200">Total Temas</p></div>
              <div><p className="text-2xl font-bold text-emerald-300">{phonograms_with_isrc}</p><p className="text-xs text-blue-200">Con ISRC</p></div>
              <div><p className="text-2xl font-bold text-amber-300">{phonograms_without_isrc}</p><p className="text-xs text-blue-200">Sin ISRC</p></div>
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar tema, artista, ISRC..." className="pl-10" value={search} onChange={(e) => handleSearch(e.target.value)} data-testid="catalog-detail-search" />
          </div>
          <Badge variant="secondary">{artists_count} artistas</Badge>
          <Button variant="outline" onClick={exportCatalog} data-testid="export-catalog-btn">
            <Download className="w-4 h-4 mr-2" /> Exportar CSV
          </Button>
        </div>

        {/* Table - PRODUCE Official Format */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-blue-900 text-white">
                <TableHead className="text-white font-bold">TEMA</TableHead>
                <TableHead className="text-white font-bold">INTERPRETE</TableHead>
                <TableHead className="text-white font-bold">PRODUCTOR</TableHead>
                <TableHead className="text-white font-bold">ALBUM</TableHead>
                <TableHead className="text-white font-bold">VIDEO</TableHead>
                <TableHead className="text-white font-bold">AUDIO</TableHead>
                <TableHead className="text-white font-bold">ISRC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {phonograms.map((p, idx) => (
                <TableRow key={p.id} className={idx % 2 === 0 ? 'bg-blue-50/30' : ''} data-testid={`catalog-phonogram-${idx}`}>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell>{p.artist_name || '-'}</TableCell>
                  <TableCell className="text-sm">{p.producer || '-'}</TableCell>
                  <TableCell className="text-sm">{p.album || '-'}</TableCell>
                  <TableCell className="text-center">
                    {p.has_video ? <Video className="w-4 h-4 text-red-500 mx-auto" /> : <span className="text-muted-foreground text-xs">-</span>}
                  </TableCell>
                  <TableCell className="text-center">
                    {p.has_audio ? <Headphones className="w-4 h-4 text-emerald-500 mx-auto" /> : <span className="text-muted-foreground text-xs">-</span>}
                  </TableCell>
                  <TableCell>
                    {p.isrc ? (
                      <div className="flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-500" />
                        <span className="font-mono text-xs">{p.isrc}</span>
                      </div>
                    ) : (
                      <span className="text-amber-500 text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Faltante</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination total={total_phonograms} skip={skip} limit={limit} onPageChange={setSkip} />
        </Card>
      </div>
    </MainLayout>
  );
};

export default CatalogDetail;
