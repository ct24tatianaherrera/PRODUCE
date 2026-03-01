import React, { useState, useRef } from 'react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import MainLayout from '../components/Layout/MainLayout';
import Header from '../components/Layout/Header';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Upload, FileSpreadsheet, CheckCircle, AlertTriangle,
  Download, FileText, Users, FolderOpen, Music, User
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ImportData = () => {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [importMode, setImportMode] = useState('temas');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const validTypes = ['.csv', '.xlsx', '.xls'];
      const ext = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
      if (!validTypes.includes(ext)) {
        toast.error('Formato no soportado. Use .csv o .xlsx');
        return;
      }
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    const endpoint = importMode === 'socios'
      ? `${API_URL}/api/import/socios`
      : importMode === 'temas'
        ? `${API_URL}/api/import/temas`
        : `${API_URL}/api/import/excel`;

    try {
      setProgress(30);
      const response = await axios.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(30 + pct * 0.5);
        }
      });
      setProgress(100);
      setResult(response.data);
      toast.success(response.data.success ? 'Importacion completada' : 'Importacion con advertencias');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error durante la importacion');
      setResult({ success: false, errors: [error.message] });
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/import/template`);
      const blob = new Blob([response.data.template], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.data.filename;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Plantilla descargada');
    } catch {
      toast.error('Error al descargar plantilla');
    }
  };

  const exportData = async (entity) => {
    try {
      const res = await axios.get(`${API_URL}/api/export/${entity}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entity}_export.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`${entity} exportado exitosamente`);
    } catch {
      toast.error('Error al exportar');
    }
  };

  return (
    <MainLayout>
      <Header title="Importacion Masiva" />
      <div className="p-6 max-w-4xl mx-auto" data-testid="import-page">
        {/* Mode Selector */}
        <Tabs value={importMode} onValueChange={setImportMode} className="mb-6">
          <TabsList className="grid grid-cols-3 w-full max-w-lg">
            <TabsTrigger value="temas" data-testid="mode-temas">
              <Music className="w-4 h-4 mr-2" />
              Subir Temas
            </TabsTrigger>
            <TabsTrigger value="socios" data-testid="mode-socios">
              <Users className="w-4 h-4 mr-2" />
              Subir Socios
            </TabsTrigger>
            <TabsTrigger value="general" data-testid="mode-general">
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              General
            </TabsTrigger>
          </TabsList>

          <TabsContent value="temas">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Music className="w-5 h-5 text-violet-500" />
                  Importar Temas / Fonogramas
                </CardTitle>
                <CardDescription>
                  Sube el Excel de control de temas. Formato: TEMA, INTERPRETE, PRODUCTOR, FECHA, VIDEO, AUDIO, ALBUM, ISRC, COMPAÑIAS
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="mb-4">
                  <FileText className="h-4 w-4" />
                  <AlertTitle>Columnas Reconocidas</AlertTitle>
                  <AlertDescription>
                    <code className="text-xs bg-muted px-1 py-0.5 rounded">TEMA, INTERPRETE, PRODUCTOR MU, FECHA, VIDEO, AUDIO, ALBUM, ISRC, COMPAÑIAS</code>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="socios">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="w-5 h-5 text-blue-500" />
                  Importar Socios y Catalogos
                </CardTitle>
                <CardDescription>
                  Sube el CSV de socios. Formato: SOCIOS, CATALOGOS, CANTIDAD DE TEMAS DECLARADOS...
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="mb-4">
                  <FileText className="h-4 w-4" />
                  <AlertTitle>Columnas Reconocidas</AlertTitle>
                  <AlertDescription>
                    <code className="text-xs bg-muted px-1 py-0.5 rounded">SOCIOS, CATALOGOS</code> (separado por punto y coma o coma)
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="general">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                  Importacion General
                </CardTitle>
                <CardDescription>
                  Importacion universal: crea Socios, Artistas, Catalogos y Fonogramas a partir de un unico archivo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" onClick={downloadTemplate} className="mb-2" data-testid="download-template-btn">
                  <Download className="w-4 h-4 mr-2" />
                  Descargar Plantilla CSV
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Upload Area */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardContent className="p-6">
            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
                file ? 'border-emerald-400 bg-emerald-50' : 'border-muted-foreground/25 hover:border-primary/50'
              }`}
              onClick={() => fileInputRef.current?.click()}
              data-testid="upload-dropzone"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv,.xlsx,.xls"
                className="hidden"
                data-testid="file-input"
              />
              {file ? (
                <div className="flex flex-col items-center">
                  <CheckCircle className="w-12 h-12 text-emerald-500 mb-3" />
                  <p className="font-medium text-emerald-700">{file.name}</p>
                  <p className="text-sm text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                  <Button variant="link" className="mt-2 text-sm" onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}>
                    Cambiar archivo
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="w-12 h-12 text-muted-foreground mb-3" />
                  <p className="font-medium">Arrastra tu archivo aqui</p>
                  <p className="text-sm text-muted-foreground mt-1">o haz clic para seleccionar</p>
                  <p className="text-xs text-muted-foreground mt-2">Soporta CSV, XLSX</p>
                </div>
              )}
            </div>

            {uploading && (
              <div className="mt-4">
                <Progress value={progress} className="h-2" />
                <p className="text-sm text-center text-muted-foreground mt-2">Procesando... {progress}%</p>
              </div>
            )}

            {file && !uploading && (
              <Button className="w-full mt-4 bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]" onClick={handleUpload} data-testid="upload-btn">
                <Upload className="w-4 h-4 mr-2" />
                Procesar Archivo ({importMode === 'socios' ? 'Socios' : importMode === 'temas' ? 'Temas' : 'General'})
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <Card className={`border-0 shadow-sm mb-6 ${result.success ? 'bg-emerald-50' : 'bg-amber-50'}`} data-testid="import-result">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {result.success ? <CheckCircle className="w-5 h-5 text-emerald-500" /> : <AlertTriangle className="w-5 h-5 text-amber-500" />}
                {result.success ? 'Importacion Exitosa' : 'Con Advertencias'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {result.partners_created !== undefined && (
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">{result.partners_created}</p>
                    <p className="text-sm text-muted-foreground">Socios Creados</p>
                  </div>
                )}
                {result.artists_created !== undefined && (
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">{result.artists_created}</p>
                    <p className="text-sm text-muted-foreground">Artistas Creados</p>
                  </div>
                )}
                {result.catalogs_created !== undefined && (
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-600">{result.catalogs_created}</p>
                    <p className="text-sm text-muted-foreground">Catalogos Creados</p>
                  </div>
                )}
                {result.phonograms_created !== undefined && (
                  <div className="text-center">
                    <p className="text-2xl font-bold text-violet-600">{result.phonograms_created}</p>
                    <p className="text-sm text-muted-foreground">Fonogramas Creados</p>
                  </div>
                )}
              </div>
              {result.errors?.length > 0 && (
                <div className="mt-4 p-3 bg-red-100 rounded-lg">
                  <p className="font-medium text-red-700 mb-2">Errores ({result.errors.length}):</p>
                  <ul className="text-sm text-red-600 space-y-1">
                    {result.errors.slice(0, 5).map((err, i) => <li key={i}>{err}</li>)}
                    {result.errors.length > 5 && <li>... y {result.errors.length - 5} mas</li>}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Export Section */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Download className="w-5 h-5 text-emerald-500" />
              Exportar Datos
            </CardTitle>
            <CardDescription>Descarga cualquier tabla del sistema en formato CSV</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { key: 'partners', label: 'Socios', icon: Users, color: 'blue' },
                { key: 'artists', label: 'Artistas', icon: User, color: 'purple' },
                { key: 'catalogs', label: 'Catalogos', icon: FolderOpen, color: 'emerald' },
                { key: 'phonograms', label: 'Fonogramas', icon: Music, color: 'violet' },
              ].map(item => (
                <Button
                  key={item.key}
                  variant="outline"
                  className="h-auto py-3 flex flex-col items-center gap-1"
                  onClick={() => exportData(item.key)}
                  data-testid={`export-${item.key}-btn`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-xs">{item.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default ImportData;
