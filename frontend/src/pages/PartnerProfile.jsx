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
  Users, Music, FolderOpen, User, ArrowLeft, CheckCircle, AlertCircle,
  CreditCard, Building2, Phone, Mail, MapPin, Edit, DollarSign
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const PartnerProfile = () => {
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
      const response = await axios.get(`${API_URL}/api/partners/${id}/profile`);
      setProfile(response.data);
    } catch (error) {
      toast.error('Error al cargar perfil del socio');
      navigate('/partners');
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

  const { partner, catalogs, artists } = profile;

  return (
    <MainLayout>
      <Header title="Perfil de Socio">
        <Button variant="ghost" onClick={() => navigate(-1)} className="ml-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver
        </Button>
      </Header>

      <div className="p-6" data-testid="partner-profile">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl p-8 mb-6 text-white">
          <div className="flex items-start gap-6">
            <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center">
              <Building2 className="w-12 h-12" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">{partner.name}</h1>
              <p className="flex items-center gap-2 text-blue-100 mb-2">
                <span className="font-mono">RUC: {partner.ruc || 'No registrado'}</span>
              </p>
              <Badge className={`${profile.has_complete_bank_details ? 'bg-emerald-400' : 'bg-amber-400'} text-white border-0`}>
                {profile.has_complete_bank_details ? 'Datos Bancarios Completos' : 'Datos Bancarios Incompletos'}
              </Badge>
            </div>
            <Button
              variant="secondary"
              className="bg-white/20 text-white hover:bg-white/30 border-0"
              onClick={() => navigate(`/partners?edit=${id}`)}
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
              <FolderOpen className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.catalogs_count}</p>
              <p className="text-sm text-muted-foreground">Catálogos</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <Music className="w-6 h-6 text-violet-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.phonograms_count}</p>
              <p className="text-sm text-muted-foreground">Fonogramas</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <User className="w-6 h-6 text-purple-500 mx-auto mb-2" />
              <p className="text-2xl font-bold">{profile.artists_count}</p>
              <p className="text-sm text-muted-foreground">Artistas</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm bg-blue-50">
            <CardContent className="p-4 text-center">
              <DollarSign className="w-6 h-6 text-blue-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-blue-600">
                ${profile.total_earnings?.toFixed(2) || '0.00'}
              </p>
              <p className="text-sm text-blue-600">Acumulado</p>
            </CardContent>
          </Card>
        </div>

        {/* Contact & Bank Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="w-4 h-4" />
                Información de Contacto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {partner.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span>{partner.email}</span>
                </div>
              )}
              {partner.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span>{partner.phone}</span>
                </div>
              )}
              {partner.address && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span>{partner.address}</span>
                </div>
              )}
              {!partner.email && !partner.phone && !partner.address && (
                <p className="text-sm text-muted-foreground">Sin información de contacto</p>
              )}
            </CardContent>
          </Card>

          <Card className={`border-0 shadow-sm ${!profile.has_complete_bank_details ? 'ring-2 ring-amber-400' : ''}`}>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Datos Bancarios
                {!profile.has_complete_bank_details && (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {partner.bank_details?.bank_name && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Banco:</span>
                  <span className="font-medium">{partner.bank_details.bank_name}</span>
                </div>
              )}
              {partner.bank_details?.account_type && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tipo:</span>
                  <span className="font-medium">{partner.bank_details.account_type}</span>
                </div>
              )}
              {partner.bank_details?.account_number && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Cuenta:</span>
                  <span className="font-mono">{partner.bank_details.account_number}</span>
                </div>
              )}
              {partner.bank_details?.swift_code && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">SWIFT:</span>
                  <span className="font-mono">{partner.bank_details.swift_code}</span>
                </div>
              )}
              {!partner.bank_details?.account_number && (
                <div className="p-3 bg-amber-50 rounded-lg text-amber-700 text-sm">
                  <AlertCircle className="w-4 h-4 inline mr-2" />
                  Se requieren datos bancarios para procesar pagos
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="catalogs" className="space-y-4">
          <TabsList>
            <TabsTrigger value="catalogs">
              Catálogos ({catalogs.length})
            </TabsTrigger>
            <TabsTrigger value="artists">
              Artistas ({artists.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="catalogs">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalogs.map((cat) => (
                <Card
                  key={cat.id}
                  className="border-0 shadow-sm cursor-pointer card-hover"
                  onClick={() => navigate(`/catalogs/${cat.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-emerald-50">
                        <FolderOpen className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <p className="font-medium">{cat.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {cat.phonograms_count} fonogramas
                        </p>
                      </div>
                    </div>
                    {cat.artists && cat.artists.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {cat.artists.slice(0, 3).map((artist, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {artist}
                          </Badge>
                        ))}
                        {cat.artists.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{cat.artists.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
              {catalogs.length === 0 && (
                <p className="text-muted-foreground col-span-full text-center py-8">
                  No hay catálogos registrados
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="artists">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {artists.map((artist) => (
                <Card
                  key={artist.id}
                  className="border-0 shadow-sm cursor-pointer card-hover"
                  onClick={() => navigate(`/artists/${artist.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-50">
                        <User className="w-5 h-5 text-purple-500" />
                      </div>
                      <p className="font-medium">{artist.name}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {artists.length === 0 && (
                <p className="text-muted-foreground col-span-full text-center py-8">
                  No hay artistas asociados
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default PartnerProfile;
