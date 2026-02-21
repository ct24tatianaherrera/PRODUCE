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

    try {
      setProgress(30);
      const response = await axios.post(`${API_URL}/api/import/excel`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(30 + percentCompleted * 0.5);
        }
      });

      setProgress(100);
      setResult(response.data);

      if (response.data.success) {
        toast.success('Importación completada exitosamente');
      } else {
        toast.error('La importación tuvo algunos errores');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Error durante la importación');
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
    } catch (error) {
      toast.error('Error al descargar plantilla');
    }
  };

  const totalCreated = (result?.partners_created || 0) + (result?.artists_created || 0) + 
                       (result?.catalogs_created || 0) + (result?.phonograms_created || 0);
  const totalUpdated = (result?.partners_updated || 0) + (result?.artists_updated || 0) + 
                       (result?.catalogs_updated || 0) + (result?.phonograms_updated || 0);

  return (
    <MainLayout>
      <Header title="Importación Masiva" />

      <div className="p-6 max-w-4xl mx-auto" data-testid="import-page">
        {/* Instructions */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
              Motor de Ingesta de Datos
            </CardTitle>
            <CardDescription>
              Sube un archivo Excel o CSV para crear automáticamente Socios, Artistas, Catálogos y Fonogramas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-3 rounded-lg bg-blue-50 text-center">
                <Users className="w-6 h-6 text-blue-500 mx-auto mb-1" />
                <p className="text-sm font-medium">Socios</p>
              </div>
              <div className="p-3 rounded-lg bg-purple-50 text-center">
                <User className="w-6 h-6 text-purple-500 mx-auto mb-1" />
                <p className="text-sm font-medium">Artistas</p>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 text-center">
                <FolderOpen className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
                <p className="text-sm font-medium">Catálogos</p>
              </div>
              <div className="p-3 rounded-lg bg-violet-50 text-center">
                <Music className="w-6 h-6 text-violet-500 mx-auto mb-1" />
                <p className="text-sm font-medium">Fonogramas</p>
              </div>
            </div>

            <Alert className="mb-4">
              <FileText className="h-4 w-4" />
              <AlertTitle>Columnas Requeridas</AlertTitle>
              <AlertDescription>
                <code className="text-xs bg-muted px-1 py-0.5 rounded">Socio, RUC, Catalogo, Artista, Titulo, ISRC, Genero, Duracion</code>
              </AlertDescription>
            </Alert>

            <Button variant="outline" onClick={downloadTemplate} className="mb-6">
              <Download className="w-4 h-4 mr-2" />
              Descargar Plantilla CSV
            </Button>
          </CardContent>
        </Card>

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
                  <p className="text-sm text-muted-foreground mt-1">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                  <Button
                    variant="link"
                    className="mt-2 text-sm"
                    onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
                  >
                    Cambiar archivo
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="w-12 h-12 text-muted-foreground mb-3" />
                  <p className="font-medium">Arrastra tu archivo aquí</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    o haz clic para seleccionar
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Soporta CSV, XLSX (max 10MB)
                  </p>
                </div>
              )}
            </div>

            {uploading && (
              <div className="mt-4">
                <Progress value={progress} className="h-2" />
                <p className="text-sm text-center text-muted-foreground mt-2">
                  Procesando... {progress}%
                </p>
              </div>
            )}

            {file && !uploading && (
              <Button
                className="w-full mt-4 bg-[hsl(217,91%,60%)] hover:bg-[hsl(217,91%,50%)]"
                onClick={handleUpload}
                data-testid="upload-btn"
              >
                <Upload className="w-4 h-4 mr-2" />
                Procesar Archivo
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <Card className={`border-0 shadow-sm ${result.success ? 'bg-emerald-50' : 'bg-amber-50'}`} data-testid="import-result">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {result.success ? (
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                )}
                {result.success ? 'Importación Exitosa' : 'Importación con Advertencias'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{result.partners_created}</p>
                  <p className="text-sm text-muted-foreground">Socios Creados</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">{result.artists_created}</p>
                  <p className="text-sm text-muted-foreground">Artistas Creados</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-emerald-600">{result.catalogs_created}</p>
                  <p className="text-sm text-muted-foreground">Catálogos Creados</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-violet-600">{result.phonograms_created}</p>
                  <p className="text-sm text-muted-foreground">Fonogramas Creados</p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 text-sm">
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                  {totalCreated} nuevos registros
                </Badge>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                  {totalUpdated} actualizados
                </Badge>
              </div>

              {result.errors && result.errors.length > 0 && (
                <div className="mt-4 p-3 bg-red-100 rounded-lg">
                  <p className="font-medium text-red-700 mb-2">Errores ({result.errors.length}):</p>
                  <ul className="text-sm text-red-600 space-y-1">
                    {result.errors.slice(0, 5).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li>... y {result.errors.length - 5} más</li>
                    )}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default ImportData;
