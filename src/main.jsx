import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { setupBrowserApiShim } from './utils/browserApiShim.js';

// If opened directly in browser without Electron desktop shell, initialize browser fallback
setupBrowserApiShim();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
