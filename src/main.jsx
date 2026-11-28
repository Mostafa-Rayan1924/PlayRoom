import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { StatsProvider } from './context/StatsContext.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SettingsProvider>
      <StatsProvider>
        <App />
      </StatsProvider>
    </SettingsProvider>
  </React.StrictMode>,
);
