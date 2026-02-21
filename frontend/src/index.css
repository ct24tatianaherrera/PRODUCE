@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* PRODUCE Corporate Blue Palette */
  --produce-deep: 213 50% 20%;
  --produce-navy: 213 45% 25%;
  --produce-primary: 217 91% 60%;
  --produce-light: 214 95% 93%;
  --produce-accent: 199 89% 48%;
  
  /* Semantic Colors */
  --background: 210 20% 98%;
  --foreground: 213 50% 15%;
  --card: 0 0% 100%;
  --card-foreground: 213 50% 15%;
  --popover: 0 0% 100%;
  --popover-foreground: 213 50% 15%;
  --primary: 217 91% 60%;
  --primary-foreground: 0 0% 100%;
  --secondary: 214 95% 93%;
  --secondary-foreground: 213 50% 20%;
  --muted: 210 20% 96%;
  --muted-foreground: 213 30% 45%;
  --accent: 199 89% 48%;
  --accent-foreground: 0 0% 100%;
  --destructive: 0 84% 60%;
  --destructive-foreground: 0 0% 100%;
  --border: 214 32% 91%;
  --input: 214 32% 91%;
  --ring: 217 91% 60%;
  --chart-1: 217 91% 60%;
  --chart-2: 199 89% 48%;
  --chart-3: 173 58% 39%;
  --chart-4: 43 74% 66%;
  --chart-5: 27 87% 67%;
  --radius: 0.625rem;
  
  /* Sidebar Dark Theme */
  --sidebar-bg: 213 50% 15%;
  --sidebar-text: 210 20% 85%;
  --sidebar-hover: 213 45% 22%;
  --sidebar-active: 217 91% 60%;
}

.dark {
  --background: 213 50% 10%;
  --foreground: 210 20% 98%;
  --card: 213 50% 12%;
  --card-foreground: 210 20% 98%;
  --popover: 213 50% 12%;
  --popover-foreground: 210 20% 98%;
  --primary: 217 91% 60%;
  --primary-foreground: 0 0% 100%;
  --secondary: 213 45% 20%;
  --secondary-foreground: 210 20% 98%;
  --muted: 213 45% 18%;
  --muted-foreground: 210 20% 65%;
  --accent: 199 89% 48%;
  --accent-foreground: 0 0% 100%;
  --destructive: 0 62% 50%;
  --destructive-foreground: 0 0% 100%;
  --border: 213 45% 20%;
  --input: 213 45% 20%;
  --ring: 217 91% 60%;
}

* {
  border-color: hsl(var(--border));
}

body {
  margin: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}

h1, h2, h3, h4, h5, h6 {
  font-family: 'Outfit', sans-serif;
  font-weight: 600;
}

code {
  font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New', monospace;
}

/* Custom Scrollbar */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: hsl(var(--muted));
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: hsl(var(--muted-foreground) / 0.3);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: hsl(var(--muted-foreground) / 0.5);
}

/* Sidebar Styles */
.sidebar {
  background: linear-gradient(180deg, hsl(var(--sidebar-bg)) 0%, hsl(213 50% 12%) 100%);
}

.sidebar-item {
  transition: all 0.2s ease;
}

.sidebar-item:hover {
  background-color: hsl(var(--sidebar-hover));
}

.sidebar-item.active {
  background-color: hsl(var(--primary) / 0.15);
  border-left: 3px solid hsl(var(--primary));
}

/* Card Hover Effects */
.card-hover {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.card-hover:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px -5px hsl(var(--primary) / 0.1);
}

/* Metric Card Gradient */
.metric-card {
  position: relative;
  overflow: hidden;
}

.metric-card::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, hsl(var(--primary) / 0.1) 0%, transparent 60%);
  border-radius: 0 0 0 100%;
}

/* ISRC Validation Highlight */
.isrc-invalid {
  background-color: hsl(0 84% 60% / 0.1);
  border-left: 3px solid hsl(0 84% 60%);
}

.isrc-valid {
  background-color: hsl(142 76% 36% / 0.1);
  border-left: 3px solid hsl(142 76% 36%);
}

/* Search Results Animation */
.search-result {
  animation: slideIn 0.2s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Table Styles */
.data-table tr {
  transition: background-color 0.15s ease;
}

.data-table tr:hover {
  background-color: hsl(var(--muted) / 0.5);
}

/* Badge Styles */
.badge-pending {
  background-color: hsl(43 74% 66% / 0.2);
  color: hsl(43 74% 40%);
}

.badge-approved {
  background-color: hsl(217 91% 60% / 0.2);
  color: hsl(217 91% 45%);
}

.badge-paid {
  background-color: hsl(142 76% 36% / 0.2);
  color: hsl(142 76% 30%);
}

/* Input Focus Ring */
input:focus, select:focus, textarea:focus {
  outline: none;
  box-shadow: 0 0 0 2px hsl(var(--primary) / 0.2);
}

/* Button Animations */
.btn-primary {
  transition: all 0.2s ease;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px hsl(var(--primary) / 0.3);
}

.btn-primary:active {
  transform: translateY(0);
}

/* Logo Animation */
.logo-pulse {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

/* Loading Spinner */
.spinner {
  border: 3px solid hsl(var(--muted));
  border-top-color: hsl(var(--primary));
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Page Transitions */
.page-enter {
  opacity: 0;
  transform: translateX(20px);
}

.page-enter-active {
  opacity: 1;
  transform: translateX(0);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

/* Status Indicators */
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 6px;
}

.status-dot.active {
  background-color: hsl(142 76% 36%);
  box-shadow: 0 0 0 2px hsl(142 76% 36% / 0.2);
}

.status-dot.inactive {
  background-color: hsl(0 0% 60%);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}

@layer base {
  [data-debug-wrapper="true"] {
    display: contents !important;
  }
}
