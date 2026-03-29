# PRODUCE - Sistema de Gestión 360°
## Sociedad Panameña de Productores Fonográficos

### Problem Statement
Sistema web de gestión interna para PRODUCE con perfiles multimedia 360°, catálogos en formato oficial, paginación de alto rendimiento, importación masiva de Excel, chatbot asistente AI, exportación universal y plantillas de reportes editables.

### Core Requirements

#### Fase 1-2: Base + Ingesta (Completada)
- [x] Auth JWT, Dashboard, CRUD entidades
- [x] Importación masiva Excel/CSV, Perfiles 360, Buscador Spotlight, Validador de integridad

#### Fase 3: Mejoras Avanzadas (Completada Feb 2026)
- [x] Validación ISRC en tiempo real, Socios mejorados, Catálogos con métricas/conflictos
- [x] Reportes Inteligentes mensuales, Centro de Alertas, PDF con plantillas editables

#### Fase 4: Datos Reales, Chatbot y Media (Completada Mar 2026)
- [x] 211+ socios, 2362 artistas, 208 catálogos, 13,227 fonogramas importados
- [x] Import 2 modos (Socios CSV, Temas XLSX), Exportación CSV universal
- [x] Perfil artista con foto, video/audio links, Chatbot OpenAI GPT-4o-mini

#### Fase 5: Ecosistema Multimedia 360 (Completada Mar 2026)
- [x] Perfil de Socio 360: Logo PRODUCE + foto socio, datos personales/bancarios completos, sección Albums, Catálogos Vinculados funcionales
- [x] Vista Detallada Catálogo: Réplica exacta del formato oficial PRODUCE (TEMA, INTERPRETE, PRODUCTOR, ALBUM, VIDEO, AUDIO, ISRC)
- [x] Paginación server-side en TODAS las tablas (socios, catálogos, fonogramas, artistas) - navegación 1-50, 51-100, etc.
- [x] Exportar CSV desde cualquier vista/tabla
- [x] Logo PRODUCE almacenado en object storage y mostrado en perfiles y catálogos

#### Fase 6: Deployment Readiness (Completada 29 Mar 2026)
- [x] Corrección de 10 endpoints con N+1 queries usando batch fetching y aggregation pipelines
- [x] JWT Secret parametrizado desde env vars (no hardcoded)
- [x] Storage URL parametrizada desde env vars
- [x] .gitignore corregido para no bloquear .env files
- [x] Deployment Agent: PASS completo, app lista para producción

### Architecture
- **Frontend**: React 19 + Shadcn UI + Tailwind CSS
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **AI**: OpenAI GPT-4o-mini via emergentintegrations
- **Storage**: Emergent Object Storage (logos, fotos)
- **PDF**: fpdf2

### Data Model
- `partners`: {name, partner_number, first_name, last_name, cedula, ruc, email, phone, address, member_since, person_type, status, estado_produce, payment_status, bank_details, photo_url}
- `artists`: {name, biography, country, genres, photo_url, audio_links[], video_links[]}
- `catalogs`: {name, partner_id, description, status}
- `phonograms`: {title, artist_id, artist_name, isrc, catalog_id, album, producer, has_video, has_audio, release_date, genre}
- `report_templates`: {name, description, type, sections[], page_orientation}
- `chat_history`: {session_id, role, content, timestamp}

### Next Tasks / Backlog
1. (P1) Media Center: reproductor visual de audio/video embebido en fonogramas
2. (P2) Perfil de Artista Consolidado: unificar artistas en múltiples catálogos
3. (P2) Refactorización de server.py (2248 líneas) en módulos separados
4. Vista previa de datos antes de confirmar importación Excel
5. Notificaciones por email para alertas de integridad
