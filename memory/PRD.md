# PRODUCE - Sistema de Gestión 360°
## Sociedad Panameña de Productores Fonográficos

### Problem Statement Original
Sistema web de gestión interna para PRODUCE con motor de ingesta de datos Excel, perfiles 360° de entidades, inteligencia de negocio, validador de integridad, buscador Spotlight, reportes cuatrimestrales, generación de PDF con plantillas editables, chatbot asistente y soporte para media de artistas.

### User Personas
1. **Administrador PRODUCE**: Gestiona socios, artistas, catálogos y fonogramas
2. **Operador de Datos**: Importa y valida datos masivos desde Excel
3. **Analista**: Genera reportes, monitorea alertas, usa chatbot para consultas

### Core Requirements

#### Fase 1 - Base (Completada)
- [x] Autenticación JWT (Login/Register)
- [x] Dashboard con métricas clave
- [x] CRUD para Socios, Artistas, Catálogos, Fonogramas

#### Fase 2 - Motor de Ingesta y Perfiles 360 (Completada)
- [x] Importación masiva desde Excel (.xlsx) y CSV
- [x] Perfiles 360° (Artista, Socio, Fonograma)
- [x] Validador de integridad con semáforo
- [x] Buscador Spotlight (⌘K)
- [x] Reportes cuatrimestrales con exportación CSV

#### Fase 3 - Mejoras Avanzadas (Completada Feb 2026)
- [x] Validación ISRC avanzada: detección de duplicados en tiempo real
- [x] Listado de Socios mejorado: columnas adicionales, filtros
- [x] Módulo de Catálogo mejorado: métricas, conflictos
- [x] Reportes Inteligentes mensuales con rankings
- [x] Centro de Alertas
- [x] Exportación a PDF con plantillas editables

#### Fase 4 - Datos Reales, Chatbot y Media (Completada Mar 2026)
- [x] Importación de datos reales: 211 socios, 2362 artistas, 208 catálogos, 13,227 fonogramas
- [x] Import page con 2 modos: "Subir Socios" (CSV) y "Subir Temas" (XLSX)
- [x] Exportación de cualquier tabla a CSV (socios, artistas, catálogos, fonogramas)
- [x] Perfil de artista con foto (upload), enlaces de video y audio
- [x] Object Storage para almacenamiento de archivos (fotos, etc.)
- [x] Chatbot asistente con OpenAI GPT-4o-mini (sesiones persistentes)
- [x] Reconocimiento automático de columnas del Excel de PRODUCE

### Architecture
- **Frontend**: React 19 + Shadcn UI + Tailwind CSS
- **Backend**: FastAPI (Python) con endpoints REST
- **Database**: MongoDB (211 socios, 2362 artistas, 208 catálogos, 13,227 fonogramas)
- **PDF**: fpdf2
- **AI**: OpenAI GPT-4o-mini via emergentintegrations
- **Storage**: Emergent Object Storage

### Data Model
- `users`: {email, hashed_password}
- `partners`: {name, ruc, bank_details, phone, address, person_type, status, payment_status}
- `artists`: {name, biography, country, genres, photo_url, audio_links[], video_links[]}
- `catalogs`: {name, partner_id, description, status}
- `phonograms`: {title, artist_id, artist_name, isrc, catalog_id, album, producer, has_video, has_audio}
- `report_templates`: {name, description, type, sections[], page_orientation}
- `chat_history`: {session_id, role, content, timestamp}
- `files`: {storage_path, original_filename, content_type, size}

### Next Tasks / Backlog
1. Mejoras de accesibilidad web (WCAG)
2. Vista previa de datos antes de confirmar importación Excel
3. Notificaciones por email para alertas de integridad
4. Paginación server-side para tablas grandes (13K+ fonogramas)
