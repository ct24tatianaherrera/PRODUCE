import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Globe } from 'lucide-react';

const Header = ({ title, children }) => {
  const { t, language, setLanguage } = useLanguage();

  return (
    <header className="page-header" data-testid="page-header">
      <div className="flex items-center gap-4 flex-1">
        <h1 className="text-xl font-bold text-[hsl(213,50%,15%)] font-['Outfit']">
          {title}
        </h1>
        {children}
      </div>
      
      <div className="flex items-center gap-4">
        {/* Language Switcher */}
        <div className="lang-switcher" data-testid="header-lang-switcher">
          <button
            className={`lang-btn ${language === 'es' ? 'active' : ''}`}
            onClick={() => setLanguage('es')}
            data-testid="header-lang-es"
          >
            ES
          </button>
          <button
            className={`lang-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => setLanguage('en')}
            data-testid="header-lang-en"
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
