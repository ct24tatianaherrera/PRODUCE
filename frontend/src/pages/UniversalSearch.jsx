import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Search, Users, FolderOpen, Music, AlertCircle } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const UniversalSearch = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const searchDebounce = useCallback(
    debounce(async (searchQuery, filter) => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const typeParam = filter !== 'all' ? `&type=${filter}` : '';
        const response = await axios.get(
          `${API_URL}/api/search?q=${encodeURIComponent(searchQuery)}${typeParam}`
        );
        setResults(response.data);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    }, 300),
    []
  );

  useEffect(() => {
    searchDebounce(query, activeFilter);
  }, [query, activeFilter, searchDebounce]);

  const handleResultClick = (result) => {
    switch (result.type) {
      case 'partner':
        navigate(`/partners/${result.id}`);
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

  const getResultIcon = (type) => {
    switch (type) {
      case 'partner':
        return <Users className="w-5 h-5 text-blue-500" />;
      case 'catalog':
        return <FolderOpen className="w-5 h-5 text-emerald-500" />;
      case 'phonogram':
        return <Music className="w-5 h-5 text-violet-500" />;
      default:
        return null;
    }
  };

  const getTypeBadge = (type) => {
    const colors = {
      partner: 'bg-blue-100 text-blue-700',
      catalog: 'bg-emerald-100 text-emerald-700',
      phonogram: 'bg-violet-100 text-violet-700'
    };
    const labels = {
      partner: t('search.filterPartners'),
      catalog: t('search.filterCatalogs'),
      phonogram: t('search.filterPhonograms')
    };
    return (
      <Badge className={`${colors[type]} border-0`}>
        {labels[type]}
      </Badge>
    );
  };

  return (
    <MainLayout>
      <Header title={t('search.title')} />
      
      <div className="p-6" data-testid="search-page">
        {/* Search Input */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="search-container">
            <Search className="search-icon" />
            <Input
              type="text"
              placeholder={t('search.placeholder')}
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              data-testid="universal-search-input"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="max-w-3xl mx-auto mb-6">
          <Tabs value={activeFilter} onValueChange={setActiveFilter}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" data-testid="filter-all">
                {t('search.filterAll')}
              </TabsTrigger>
              <TabsTrigger value="partner" data-testid="filter-partners">
                {t('search.filterPartners')}
              </TabsTrigger>
              <TabsTrigger value="catalog" data-testid="filter-catalogs">
                {t('search.filterCatalogs')}
              </TabsTrigger>
              <TabsTrigger value="phonogram" data-testid="filter-phonograms">
                {t('search.filterPhonograms')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Results */}
        <div className="max-w-3xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner w-8 h-8" />
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3" data-testid="search-results">
              {results.map((result, index) => (
                <Card
                  key={`${result.type}-${result.id}`}
                  className="search-result cursor-pointer card-hover border-0 shadow-sm"
                  onClick={() => handleResultClick(result)}
                  data-testid={`search-result-${index}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2 rounded-lg bg-muted">
                        {getResultIcon(result.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-[hsl(213,50%,15%)] truncate">
                            {result.title}
                          </h4>
                          {getTypeBadge(result.type)}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {result.subtitle}
                        </p>
                        {result.type === 'phonogram' && !result.extra_info?.has_valid_isrc && (
                          <div className="flex items-center gap-1 mt-1 text-amber-600 text-xs">
                            <AlertCircle className="w-3 h-3" />
                            {t('phonograms.missingIsrc')}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : query.trim() ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-[hsl(213,50%,15%)] mb-2">
                {t('search.noResults')}
              </h3>
              <p className="text-muted-foreground text-sm">
                Intenta con otros términos de búsqueda
              </p>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-[hsl(213,50%,15%)] mb-2">
                {t('search.title')}
              </h3>
              <p className="text-muted-foreground text-sm">
                Busca por artista, ISRC o nombre de socio
              </p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

// Debounce utility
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

export default UniversalSearch;
