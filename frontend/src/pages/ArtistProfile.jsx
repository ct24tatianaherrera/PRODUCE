import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ScrollArea } from '../components/ui/scroll-area';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '../components/ui/dialog';
import {
  User, Music, FolderOpen, Users, ArrowLeft, CheckCircle, AlertCircle,
  Globe, Disc3, Edit, Camera, Play, Video, Link2, Plus, Trash2, Upload
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ArtistProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaForm, setMediaForm] = useState({ type: 'video', title: '', url: '' });
  const [uploading, setUploading] = useState(false);
  const photoInputRef = useRef(null);

  useEffect(() => { fetchProfile(); }, [id]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/artists/${id}/profile`);
      setProfile(response.data);
    } catch {
      toast.error('Error al cargar perfil del artista');
      navigate('/artists');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await axios.post(`${API_URL}/api/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const photoUrl = uploadRes.data.storage_path;
      await axios.put(`${API_URL}/api/artists/${id}`, { photo_url: photoUrl });
      toast.success('Foto actualizada');
      fetchProfile();
    } catch {
      toast.error('Error al subir foto');
    } finally {
      setUploading(false);
    }
  };

  const addMediaLink = async () => {
    if (!mediaForm.url.trim()) { toast.error('URL requerida'); return; }
    const field = mediaForm.type === 'video' ? 'video_links' : 'audio_links';
    const current = profile.artist[field] || [];
    const newLink = { id: Date.now().toString(), title: mediaForm.title || mediaForm.url, url: mediaForm.url };
    try {
      await axios.put(`${API_URL}/api/artists/${id}`, { [field]: [...current, newLink] });
      toast.success('Enlace agregado');
      setShowMediaModal(false);
      setMediaForm({ type: 'video', title: '', url: '' });
      fetchProfile();
    } catch {
      toast.error('Error al agregar enlace');
    }
  };

  const removeMediaLink = async (type, linkId) => {
    const field = type === 'video' ? 'video_links' : 'audio_links';
    const current = profile.artist[field] || [];
    const updated = current.filter(l => l.id !== linkId);
    try {
      await axios.put(`${API_URL}/api/artists/${id}`, { [field]: updated });
      toast.success('Enlace eliminado');
      fetchProfile();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const [photoBlob, setPhotoBlob] = useState(null);
  useEffect(() => {
    if (profile?.artist?.photo_url) {
      axios.get(`${API_URL}/api/files/${profile.artist.photo_url}`, { responseType: 'blob' })
        .then(res => setPhotoBlob(URL.createObjectURL(res.data)))
        .catch(() => {});
    }
    return () => { if (photoBlob) URL.revokeObjectURL(photoBlob); };
  }, [profile?.artist?.photo_url]);

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="spinner w-10 h-10" />
        </div>
      </MainLayout>
    );
  }

  if (!profile) return null;
  const { artist, phonograms, catalogs, partners } = profile;

  return (
    <MainLayout>
      <Header title="Perfil de Artista">
        <Button variant="ghost" onClick={() => navigate(-1)} className="ml-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Volver
        </Button>
      </Header>

      <div className="p-6" data-testid="artist-profile">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-purple-600 to-violet-500 rounded-2xl p-8 mb-6 text-white">
          <div className="flex items-start gap-6">
            <div className="relative group">
              {photoBlob ? (
                <img src={photoBlob} alt={artist.name} className="w-24 h-24 rounded-full object-cover border-4 border-white/30" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center">
                  <User className="w-12 h-12" />
                </div>
              )}
              <button
                onClick={() => photoInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                data-testid="upload-photo-btn"
              >
                <Camera className="w-6 h-6 text-white" />
              </button>
              <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              {uploading && <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center"><div className="spinner w-6 h-6" /></div>}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{artist.name}</h1>
              {artist.country && (
                <p className="flex items-center gap-2 text-purple-100 mb-2">
                  <Globe className="w-4 h-4" /> {artist.country}
                </p>
              )}
              {artist.genres?.length > 0 && (
                <div className="flex gap-2">
                  {artist.genres.map((genre, i) => (
                    <Badge key={i} className="bg-white/20 text-white border-0">{genre}</Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="bg-white/20 text-white hover:bg-white/30 border-0"
                onClick={() => { setMediaForm({ type: 'video', title: '', url: '' }); setShowMediaModal(true); }}
                data-testid="add-media-btn"
              >
                <Plus className="w-4 h-4 mr-2" /> Media
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <Music className="w-6 h-6 text-violet-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.phonograms_count}</p>
              <p className="text-sm text-muted-foreground">Fonogramas</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.phonograms_with_isrc}</p>
              <p className="text-sm text-muted-foreground">Con ISRC</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <FolderOpen className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.catalogs_count}</p>
              <p className="text-sm text-muted-foreground">Catalogos</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <Users className="w-6 h-6 text-blue-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.partners_count}</p>
              <p className="text-sm text-muted-foreground">Socios Recaudadores</p>
            </CardContent>
          </Card>
        </div>

        {/* Biography */}
        {artist.biography && (
          <Card className="border-0 shadow-sm mb-6">
            <CardHeader><CardTitle className="text-base">Biografia</CardTitle></CardHeader>
            <CardContent><p className="text-muted-foreground">{artist.biography}</p></CardContent>
          </Card>
        )}

        {/* Media Section */}
        {((artist.video_links?.length > 0) || (artist.audio_links?.length > 0)) && (
          <Card className="border-0 shadow-sm mb-6" data-testid="media-section">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Play className="w-5 h-5 text-violet-500" /> Media
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Videos */}
                {artist.video_links?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Video className="w-4 h-4 text-red-500" /> Videos ({artist.video_links.length})
                    </h4>
                    <div className="space-y-2">
                      {artist.video_links.map((link) => (
                        <div key={link.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg group">
                          <Video className="w-4 h-4 text-red-500 shrink-0" />
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline truncate flex-1">
                            {link.title}
                          </a>
                          <button onClick={() => removeMediaLink('video', link.id)} className="opacity-0 group-hover:opacity-100 text-destructive">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Audio */}
                {artist.audio_links?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Music className="w-4 h-4 text-emerald-500" /> Audio ({artist.audio_links.length})
                    </h4>
                    <div className="space-y-2">
                      {artist.audio_links.map((link) => (
                        <div key={link.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg group">
                          <Music className="w-4 h-4 text-emerald-500 shrink-0" />
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline truncate flex-1">
                            {link.title}
                          </a>
                          <button onClick={() => removeMediaLink('audio', link.id)} className="opacity-0 group-hover:opacity-100 text-destructive">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="phonograms" className="space-y-4">
          <TabsList>
            <TabsTrigger value="phonograms">Fonogramas ({phonograms.length})</TabsTrigger>
            <TabsTrigger value="catalogs">Catalogos ({catalogs.length})</TabsTrigger>
            <TabsTrigger value="partners">Socios ({partners.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="phonograms">
            <Card className="border-0 shadow-sm">
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Titulo</TableHead>
                      <TableHead>ISRC</TableHead>
                      <TableHead>Album</TableHead>
                      <TableHead>Productor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {phonograms.map((p) => (
                      <TableRow key={p.id} className={!p.isrc ? 'isrc-invalid' : ''}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Disc3 className="w-4 h-4 text-violet-500" />
                            {p.title}
                          </div>
                        </TableCell>
                        <TableCell>
                          {p.isrc ? (
                            <div className="flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-emerald-500" />
                              <span className="font-mono text-sm">{p.isrc}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-amber-600">
                              <AlertCircle className="w-3 h-3" />
                              <span className="text-sm">Faltante</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">{p.album || '-'}</TableCell>
                        <TableCell className="text-sm">{p.producer || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </Card>
          </TabsContent>

          <TabsContent value="catalogs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {catalogs.map((cat) => (
                <Card key={cat.id} className="border-0 shadow-sm cursor-pointer card-hover" onClick={() => navigate(`/catalogs/${cat.id}`)}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-50">
                        <FolderOpen className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <p className="font-medium">{cat.name}</p>
                        <p className="text-sm text-muted-foreground">Socio: {cat.partner_name}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="partners">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {partners.map((partner) => (
                <Card key={partner.id} className="border-0 shadow-sm cursor-pointer card-hover" onClick={() => navigate(`/partners/${partner.id}`)}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50">
                          <Users className="w-5 h-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="font-medium">{partner.name}</p>
                          <p className="text-sm text-muted-foreground">{partner.catalogs_count} catalogos</p>
                        </div>
                      </div>
                      <Badge variant="secondary">Recauda</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Media Dialog */}
      <Dialog open={showMediaModal} onOpenChange={setShowMediaModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="w-5 h-5" /> Agregar Enlace de Media
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={mediaForm.type === 'video' ? 'default' : 'outline'}
                  onClick={() => setMediaForm({ ...mediaForm, type: 'video' })}
                  className={mediaForm.type === 'video' ? 'bg-red-500 hover:bg-red-600' : ''}
                  data-testid="media-type-video"
                >
                  <Video className="w-4 h-4 mr-2" /> Video
                </Button>
                <Button
                  type="button"
                  variant={mediaForm.type === 'audio' ? 'default' : 'outline'}
                  onClick={() => setMediaForm({ ...mediaForm, type: 'audio' })}
                  className={mediaForm.type === 'audio' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}
                  data-testid="media-type-audio"
                >
                  <Music className="w-4 h-4 mr-2" /> Audio
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Titulo</Label>
              <Input
                value={mediaForm.title}
                onChange={(e) => setMediaForm({ ...mediaForm, title: e.target.value })}
                placeholder="Mi Cancion - Video Oficial"
                data-testid="media-title-input"
              />
            </div>
            <div className="space-y-2">
              <Label>URL *</Label>
              <Input
                value={mediaForm.url}
                onChange={(e) => setMediaForm({ ...mediaForm, url: e.target.value })}
                placeholder="https://youtube.com/watch?v=..."
                data-testid="media-url-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMediaModal(false)}>Cancelar</Button>
            <Button onClick={addMediaLink} className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="save-media-btn">
              Agregar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default ArtistProfile;
