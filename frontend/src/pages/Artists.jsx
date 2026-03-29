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
import { Textarea } from '../components/ui/textarea';
import { Plus, Search, Edit, Trash2, User, Music, FolderOpen, Eye } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Artists = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [artists, setArtists] = useState([]);
  const [totalArtists, setTotalArtists] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingArtist, setEditingArtist] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    biography: '',
    country: '',
    genres: [],
    status: 'active'
  });
  const [genreInput, setGenreInput] = useState('');

  useEffect(() => {
    fetchArtists();
    if (location.state?.action === 'create') {
      setShowModal(true);
    }
  }, [location.state]);

  const fetchArtists = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/artists`, { params: { limit: 500, search: searchQuery || undefined } });
      const data = response.data;
      setArtists(data.items || data);
      setTotalArtists(data.total || (data.items || data).length);
    } catch (error) {
      toast.error('Error al cargar artistas');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingArtist) {
        await axios.put(`${API_URL}/api/artists/${editingArtist.id}`, formData);
        toast.success('Artista actualizado exitosamente');
      } else {
        await axios.post(`${API_URL}/api/artists`, formData);
        toast.success('Artista creado exitosamente');
      }
      setShowModal(false);
      resetForm();
      fetchArtists();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error al guardar artista');
    }
  };

  const handleEdit = (artist) => {
    setEditingArtist(artist);
    setFormData({
      name: artist.name,
      biography: artist.biography || '',
      country: artist.country || '',
      genres: artist.genres || [],
      status: artist.status
    });
    setShowModal(true);
  };

  const handleDelete = async (artistId) => {
    try {
      await axios.delete(`${API_URL}/api/artists/${artistId}`);
      toast.success('Artista eliminado exitosamente');
      setDeleteConfirm(null);
      fetchArtists();
    } catch (error) {
      toast.error('Error al eliminar artista');
    }
  };

  const resetForm = () => {
    setEditingArtist(null);
    setFormData({
      name: '',
      biography: '',
      country: '',
      genres: [],
      status: 'active'
    });
    setGenreInput('');
  };

  const addGenre = () => {
    if (genreInput.trim() && !formData.genres.includes(genreInput.trim())) {
      setFormData({
        ...formData,
        genres: [...formData.genres, genreInput.trim()]
      });
      setGenreInput('');
    }
  };

  const removeGenre = (genre) => {
    setFormData({
      ...formData,
      genres: formData.genres.filter(g => g !== genre)
    });
  };

  const filteredArtists = searchQuery
    ? artists.filter(artist =>
        artist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (artist.country && artist.country.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : artists;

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
      <Header title="Artistas">
        <div className="flex-1 max-w-md ml-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar artistas..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="artist-search"
            />
          </div>
        </div>
      </Header>

      <div className="p-6" data-testid="artists-page">
        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            Mostrando {filteredArtists.length} de {artists.length} artistas
          </p>
          <Button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
            data-testid="add-artist-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Artista
          </Button>
        </div>

        {filteredArtists.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredArtists.map((artist) => (
              <Card
                key={artist.id}
                className="border-0 shadow-sm cursor-pointer card-hover"
                data-testid={`artist-card-${artist.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                        <User className="w-6 h-6 text-purple-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{artist.name}</h3>
                        {artist.country && (
                          <p className="text-sm text-muted-foreground">{artist.country}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); navigate(`/artists/${artist.id}`); }}
                        data-testid={`view-artist-${artist.id}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); handleEdit(artist); }}
                        data-testid={`edit-artist-${artist.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirm(artist); }}
                        className="text-destructive hover:text-destructive"
                        data-testid={`delete-artist-${artist.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <span className="flex items-center gap-1">
                      <Music className="w-4 h-4" />
                      {artist.phonograms_count} fonogramas
                    </span>
                    <span className="flex items-center gap-1">
                      <FolderOpen className="w-4 h-4" />
                      {artist.catalogs_count} catálogos
                    </span>
                  </div>

                  {artist.genres && artist.genres.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {artist.genres.slice(0, 3).map((genre, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {artist.partners && artist.partners.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-xs text-muted-foreground mb-1">Recauda:</p>
                      <p className="text-sm font-medium truncate">
                        {artist.partners.map(p => p.name).join(', ')}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">
              <User className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No hay artistas</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Agrega artistas o importa desde Excel
            </p>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Artista
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={showModal} onOpenChange={(open) => { setShowModal(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingArtist ? 'Editar Artista' : 'Nuevo Artista'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="artist-name-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">País</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Panamá"
                  data-testid="artist-country-input"
                />
              </div>

              <div className="space-y-2">
                <Label>Géneros</Label>
                <div className="flex gap-2">
                  <Input
                    value={genreInput}
                    onChange={(e) => setGenreInput(e.target.value)}
                    placeholder="Agregar género"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addGenre())}
                  />
                  <Button type="button" variant="secondary" onClick={addGenre}>
                    +
                  </Button>
                </div>
                {formData.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {formData.genres.map((genre, i) => (
                      <Badge key={i} variant="secondary" className="cursor-pointer" onClick={() => removeGenre(genre)}>
                        {genre} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="biography">Biografía</Label>
                <Textarea
                  id="biography"
                  value={formData.biography}
                  onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                  rows={3}
                  data-testid="artist-biography-input"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" data-testid="save-artist-btn">
                {editingArtist ? 'Actualizar' : 'Crear'}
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
            <DialogDescription>
              ¿Estás seguro de eliminar este artista?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => handleDelete(deleteConfirm?.id)}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Artists;
