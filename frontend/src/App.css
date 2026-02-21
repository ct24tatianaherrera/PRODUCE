/* App-specific styles */

/* Layout */
.app-container {
  display: flex;
  min-height: 100vh;
}

.main-content {
  flex: 1;
  margin-left: 260px;
  min-height: 100vh;
  transition: margin-left 0.3s ease;
}

@media (max-width: 1024px) {
  .main-content {
    margin-left: 0;
  }
}

/* Login Page */
.login-bg {
  background: linear-gradient(135deg, hsl(213 50% 15%) 0%, hsl(213 50% 25%) 100%);
  min-height: 100vh;
}

.login-card {
  background: white;
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

/* Dashboard Grid */
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}

/* Sidebar */
.sidebar-wrapper {
  position: fixed;
  left: 0;
  top: 0;
  width: 260px;
  height: 100vh;
  z-index: 50;
}

.sidebar-logo {
  padding: 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-nav {
  padding: 1rem 0;
}

.sidebar-nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.5rem;
  color: hsl(210 20% 85%);
  text-decoration: none;
  transition: all 0.2s ease;
  border-left: 3px solid transparent;
}

.sidebar-nav-item:hover {
  background-color: rgba(255, 255, 255, 0.05);
  color: white;
}

.sidebar-nav-item.active {
  background-color: rgba(37, 99, 235, 0.15);
  color: hsl(217 91% 60%);
  border-left-color: hsl(217 91% 60%);
}

.sidebar-nav-item svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

/* Header */
.page-header {
  background: white;
  border-bottom: 1px solid hsl(214 32% 91%);
  padding: 1rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* Search Bar */
.search-container {
  position: relative;
  width: 100%;
  max-width: 600px;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 2.75rem;
  border: 2px solid hsl(214 32% 91%);
  border-radius: 10px;
  font-size: 0.95rem;
  transition: all 0.2s ease;
}

.search-input:focus {
  border-color: hsl(217 91% 60%);
  box-shadow: 0 0 0 3px hsl(217 91% 60% / 0.1);
}

.search-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: hsl(213 30% 45%);
}

.search-results {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 0.5rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  z-index: 100;
  max-height: 400px;
  overflow-y: auto;
}

/* Data Tables */
.data-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.data-table th {
  background: hsl(210 20% 98%);
  padding: 0.875rem 1rem;
  text-align: left;
  font-weight: 600;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: hsl(213 30% 45%);
  border-bottom: 1px solid hsl(214 32% 91%);
}

.data-table td {
  padding: 1rem;
  border-bottom: 1px solid hsl(214 32% 91%);
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

/* Form Styles */
.form-group {
  margin-bottom: 1.25rem;
}

.form-label {
  display: block;
  font-weight: 500;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  color: hsl(213 50% 20%);
}

.form-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1.5px solid hsl(214 32% 91%);
  border-radius: 8px;
  font-size: 0.95rem;
  transition: all 0.2s ease;
}

.form-input:focus {
  border-color: hsl(217 91% 60%);
  box-shadow: 0 0 0 3px hsl(217 91% 60% / 0.1);
  outline: none;
}

.form-input.error {
  border-color: hsl(0 84% 60%);
  background-color: hsl(0 84% 60% / 0.05);
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Export Buttons */
.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.875rem;
  transition: all 0.2s ease;
}

.export-btn-pdf {
  background: hsl(0 84% 60%);
  color: white;
}

.export-btn-pdf:hover {
  background: hsl(0 84% 55%);
}

.export-btn-excel {
  background: hsl(142 76% 36%);
  color: white;
}

.export-btn-excel:hover {
  background: hsl(142 76% 30%);
}

/* Status Badges */
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.status-active {
  background: hsl(142 76% 36% / 0.15);
  color: hsl(142 76% 30%);
}

.status-inactive {
  background: hsl(0 0% 60% / 0.15);
  color: hsl(0 0% 40%);
}

.status-pending {
  background: hsl(43 74% 66% / 0.2);
  color: hsl(43 74% 35%);
}

.status-approved {
  background: hsl(217 91% 60% / 0.15);
  color: hsl(217 91% 45%);
}

.status-paid {
  background: hsl(142 76% 36% / 0.15);
  color: hsl(142 76% 30%);
}

/* Quick Actions */
.quick-action-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: white;
  border: 1px solid hsl(214 32% 91%);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.quick-action-card:hover {
  border-color: hsl(217 91% 60%);
  box-shadow: 0 4px 12px hsl(217 91% 60% / 0.1);
}

.quick-action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: hsl(217 91% 60% / 0.1);
  color: hsl(217 91% 60%);
}

/* Language Switcher */
.lang-switcher {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: hsl(210 20% 96%);
  border-radius: 8px;
}

.lang-btn {
  padding: 0.375rem 0.75rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.2s ease;
  color: hsl(213 30% 45%);
}

.lang-btn.active {
  background: white;
  color: hsl(217 91% 60%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  text-align: center;
}

.empty-state-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: hsl(214 95% 93%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  color: hsl(217 91% 60%);
}

/* Responsive */
@media (max-width: 768px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
  
  .page-header {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
  }
  
  .search-container {
    max-width: 100%;
  }
}
