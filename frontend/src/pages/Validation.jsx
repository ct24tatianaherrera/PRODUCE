import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../components/ui/table';
import { AlertTriangle, Music, Edit, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Validation = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [invalidPhonograms, setInvalidPhonograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvalidPhonograms();
  }, []);

  const fetchInvalidPhonograms = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/validation/isrc`);
      setInvalidPhonograms(response.data);
    } catch (error) {
      console.error('Failed to fetch validation data:', error);
      toast.error('Error al cargar datos de validación');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (phonogram) => {
    navigate('/phonograms', { state: { editId: phonogram.id } });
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

  return (
    <MainLayout>
      <Header title={t('validation.title')} />

      <div className="p-6" data-testid="validation-page">
        {/* Summary Card */}
        <Card className="mb-6 border-0 shadow-sm bg-gradient-to-r from-amber-50 to-orange-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-4 rounded-xl bg-amber-100">
                <AlertTriangle className="w-8 h-8 text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-amber-900">
                  {invalidPhonograms.length} {t('validation.missingIsrc')}
                </h2>
                <p className="text-amber-700 text-sm">
                  {t('validation.subtitle')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {invalidPhonograms.length > 0 ? (
          <Card className="border-0 shadow-sm overflow-hidden">
            <Table className="data-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t('phonograms.titleField')}</TableHead>
                  <TableHead>{t('phonograms.artist')}</TableHead>
                  <TableHead>{t('phonograms.catalog')}</TableHead>
                  <TableHead>{t('phonograms.partner')}</TableHead>
                  <TableHead>Error</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invalidPhonograms.map((phonogram) => (
                  <TableRow 
                    key={phonogram.id} 
                    className="isrc-invalid"
                    data-testid={`validation-row-${phonogram.id}`}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Music className="w-4 h-4 text-violet-500" />
                        {phonogram.title}
                      </div>
                    </TableCell>
                    <TableCell>{phonogram.artist}</TableCell>
                    <TableCell>{phonogram.catalog_name}</TableCell>
                    <TableCell>{phonogram.partner_name}</TableCell>
                    <TableCell>
                      <Badge variant="destructive" className="bg-red-100 text-red-700 border-0">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        ISRC Faltante
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        onClick={() => handleEdit(phonogram)}
                        className="bg-amber-500 hover:bg-amber-600 text-white"
                        data-testid={`fix-phonogram-${phonogram.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        {t('validation.fixNow')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon bg-emerald-50">
              <CheckCircle className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-emerald-700">{t('validation.noIssues')}</h3>
            <p className="text-muted-foreground text-sm">
              Todos los fonogramas tienen ISRC válido
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Validation;
