import React, { useEffect, useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import ChatbotWidget from "./components/ChatbotWidget";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import SpotlightSearch from "./components/SpotlightSearch";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UniversalSearch from "./pages/UniversalSearch";
import Partners from "./pages/Partners";
import PartnerProfile from "./pages/PartnerProfile";
import Artists from "./pages/Artists";
import ArtistProfile from "./pages/ArtistProfile";
import Catalogs from "./pages/Catalogs";
import Phonograms from "./pages/Phonograms";
import Validation from "./pages/Validation";
import ImportData from "./pages/ImportData";
import IntegrityCheck from "./pages/IntegrityCheck";
import QuarterlyReport from "./pages/QuarterlyReport";
import SmartReports from "./pages/SmartReports";
import AlertsCenter from "./pages/AlertsCenter";
import ReportTemplates from "./pages/ReportTemplates";
import CatalogDetail from "./pages/CatalogDetail";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[hsl(210,20%,98%)]">
        <div className="spinner w-10 h-10" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Public Route
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[hsl(213,50%,15%)]">
        <div className="spinner w-10 h-10 border-white border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Chat widget (only when authenticated)
const AuthenticatedChatbot = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <ChatbotWidget /> : null;
};

// Spotlight Provider
const SpotlightProvider = ({ children }) => {
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isAuthenticated) {
          setSpotlightOpen(true);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated]);

  return (
    <>
      {children}
      {isAuthenticated && (
        <SpotlightSearch open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
      )}
    </>
  );
};

function AppRoutes() {
  return (
    <SpotlightProvider>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/search"
          element={
            <ProtectedRoute>
              <UniversalSearch />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partners"
          element={
            <ProtectedRoute>
              <Partners />
            </ProtectedRoute>
          }
        />
        <Route
          path="/partners/:id"
          element={
            <ProtectedRoute>
              <PartnerProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/artists"
          element={
            <ProtectedRoute>
              <Artists />
            </ProtectedRoute>
          }
        />
        <Route
          path="/artists/:id"
          element={
            <ProtectedRoute>
              <ArtistProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/catalogs"
          element={
            <ProtectedRoute>
              <Catalogs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/catalogs/:id"
          element={
            <ProtectedRoute>
              <CatalogDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/phonograms"
          element={
            <ProtectedRoute>
              <Phonograms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/validation"
          element={
            <ProtectedRoute>
              <Validation />
            </ProtectedRoute>
          }
        />
        <Route
          path="/import"
          element={
            <ProtectedRoute>
              <ImportData />
            </ProtectedRoute>
          }
        />
        <Route
          path="/integrity"
          element={
            <ProtectedRoute>
              <IntegrityCheck />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <QuarterlyReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/smart-reports"
          element={
            <ProtectedRoute>
              <SmartReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <AlertsCenter />
            </ProtectedRoute>
          }
        />
        <Route
          path="/templates"
          element={
            <ProtectedRoute>
              <ReportTemplates />
            </ProtectedRoute>
          }
        />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </SpotlightProvider>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster position="top-right" richColors />
          <AuthenticatedChatbot />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
