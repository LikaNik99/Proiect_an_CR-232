import React from 'react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { Language } from '../../../locales';
import './LanguageSelector.css';

const LanguageSelector: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLanguage(e.target.value as Language);
  };

  return (
    <div className="language-selector">
      <label htmlFor="language-select">{t.common.language}:</label>
      <select
        id="language-select"
        value={language}
        onChange={handleChange}
        className="language-select"
      >
        <option value="ro">Română</option>
        <option value="en">English</option>
      </select>
    </div>
  );
};

export default LanguageSelector;
