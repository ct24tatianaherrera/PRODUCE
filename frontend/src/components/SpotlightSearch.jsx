import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { Dialog, DialogContent } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  Search, Users, FolderOpen, Music, User, X, Command,
  ArrowRight, AlertCircle
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const SpotlightSearch = ({ open, onClose }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const search = useCallback(
    debounce(async (searchQuery) => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const response = await axios.get(
          `${API_URL}/api/search?q=${encodeURIComponent(searchQuery)}`
        );
        setResults(response.data);
        setSelectedIndex(0);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    }, 200),
    []
  );

  useEffect(() => {
    search(query);
  }, [query, search]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [open]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const handleSelect = (result) => {
    onClose();
    switch (result.type) {
      case 'partner':
        navigate(`/partners/${result.id}`);
        break;
      case 'artist':
        navigate(`/artists/${result.id}`);
        break;
      case 'catalog':
        navigate(`/catalogs/${result.id}`);
        break;
      case 'phonogram':
        navigate(`/phonograms/${result.id}`);
        break;
      default:
        break;
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'partner': return <Users className="w-4 h-4 text-blue-500" />;
      case 'artist': return <User className="w-4 h-4 text-purple-500" />;
      case 'catalog': return <FolderOpen className="w-4 h-4 text-emerald-500" />;
      case 'phonogram': return <Music className="w-4 h-4 text-violet-500" />;
      default: return null;
    }
  };

  const getTypeBadge = (type) => {
    const colors = {
      partner: 'bg-blue-100 text-blue-700',
      artist: 'bg-purple-100 text-purple-700',
      catalog: 'bg-emerald-100 text-emerald-700',
      phonogram: 'bg-violet-100 text-violet-700'
    };
    const labels = {
      partner: 'Socio',
      artist: 'Artista',
      catalog: 'Catálogo',
      phonogram: 'Fonograma'
    };
    return (
      <Badge className={`${colors[type]} border-0 text-xs`}>
        {labels[type]}
      </Badge>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden" data-testid="spotlight-dialog">
        {/* Search Input */}
        <div className="flex items-center border-b px-4">
          <Search className="w-5 h-5 text-muted-foreground mr-3" />
          <Input
            type="text"
            placeholder="Buscar artistas, socios, catálogos, fonogramas..."
            className="flex-1 border-0 focus-visible:ring-0 text-lg py-6"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            data-testid="spotlight-input"
          />
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <kbd className="px-1.5 py-0.5 bg-muted rounded text-xs">esc</kbd>
          </div>
        </div>

        {/* Results */}
        <ScrollArea className="max-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="spinner w-6 h-6" />
            </div>
          ) : results.length > 0 ? (
            <div className="py-2" data-testid="spotlight-results">
              {results.map((result, index) => (
                <div
                  key={`${result.type}-${result.id}`}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                    index === selectedIndex ? 'bg-muted' : 'hover:bg-muted/50'
                  }`}
                  onClick={() => handleSelect(result)}
                  data-testid={`spotlight-result-${index}`}
                >
                  <div className="p-2 rounded-lg bg-background border">
                    {getIcon(result.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{result.title}</span>
                      {getTypeBadge(result.type)}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {result.subtitle}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </div>
              ))}
            </div>
          ) : query.trim() ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Search className="w-8 h-8 mb-2 opacity-50" />
              <p>No se encontraron resultados</p>
            </div>
          ) : (
            <div className="px-4 py-6 text-sm text-muted-foreground">
              <p className="mb-4">Consejos de búsqueda:</p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2">
                  <User className="w-4 h-4" /> Nombre de artista
                </li>
                <li className="flex items-center gap-2">
                  <Users className="w-4 h-4" /> Nombre o RUC del socio
                </li>
                <li className="flex items-center gap-2">
                  <Music className="w-4 h-4" /> Título o código ISRC
                </li>
              </ul>
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground bg-muted/30">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-background rounded border">↑</kbd>
              <kbd className="px-1 py-0.5 bg-background rounded border">↓</kbd>
              navegar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background rounded border">↵</kbd>
              seleccionar
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Command className="w-3 h-3" />
            <span>+ K para abrir</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export default SpotlightSearch;
