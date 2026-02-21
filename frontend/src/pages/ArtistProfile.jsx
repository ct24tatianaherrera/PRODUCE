import React, { useState, useEffect } from 'react';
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
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '../components/ui/table';
import {
  User, Music, FolderOpen, Users, ArrowLeft, CheckCircle, AlertCircle,
  Globe, Disc3, Edit
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ArtistProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/artists/${id}/profile`);
      setProfile(response.data);
    } catch (error) {
      toast.error('Error al cargar perfil del artista');
      navigate('/artists');
    } finally {
      setLoading(false);
    }
  };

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
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver
        </Button>
      </Header>

      <div className="p-6" data-testid="artist-profile">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-purple-600 to-violet-500 rounded-2xl p-8 mb-6 text-white">
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center">
              <User className="w-12 h-12" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{artist.name}</h1>
              {artist.country && (
                <p className="flex items-center gap-2 text-purple-100 mb-2">
                  <Globe className="w-4 h-4" />
                  {artist.country}
                </p>
              )}
              {artist.genres && artist.genres.length > 0 && (
                <div className="flex gap-2">
                  {artist.genres.map((genre, i) => (
                    <Badge key={i} className="bg-white/20 text-white border-0">
                      {genre}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <Button
              variant="secondary"
              className="bg-white/20 text-white hover:bg-white/30 border-0"
              onClick={() => navigate(`/artists/${id}/edit`)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Editar
            </Button>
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
              <p className="text-sm text-muted-foreground">Catálogos</p>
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
            <CardHeader>
              <CardTitle className="text-base">Biografía</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{artist.biography}</p>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="phonograms" className="space-y-4">
          <TabsList>
            <TabsTrigger value="phonograms">
              Fonogramas ({phonograms.length})
            </TabsTrigger>
            <TabsTrigger value="catalogs">
              Catálogos ({catalogs.length})
            </TabsTrigger>
            <TabsTrigger value="partners">
              Socios Recaudadores ({partners.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="phonograms">
            <Card className="border-0 shadow-sm">
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>ISRC</TableHead>
                      <TableHead>Género</TableHead>
                      <TableHead>Duración</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {phonograms.map((p) => (
                      <TableRow
                        key={p.id}
                        className={`cursor-pointer ${!p.isrc ? 'isrc-invalid' : ''}`}
                        onClick={() => navigate(`/phonograms/${p.id}`)}
                      >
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
                        <TableCell>{p.genre || '-'}</TableCell>
                        <TableCell>{p.duration || '-'}</TableCell>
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
                <Card
                  key={cat.id}
                  className="border-0 shadow-sm cursor-pointer card-hover"
                  onClick={() => navigate(`/catalogs/${cat.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-50">
                        <FolderOpen className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <p className="font-medium">{cat.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Socio: {cat.partner_name}
                        </p>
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
                <Card
                  key={partner.id}
                  className="border-0 shadow-sm cursor-pointer card-hover"
                  onClick={() => navigate(`/partners/${partner.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50">
                          <Users className="w-5 h-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="font-medium">{partner.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {partner.catalogs_count} catálogos • {partner.phonograms_count} fonogramas
                          </p>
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
    </MainLayout>
  );
};

export default ArtistProfile;
