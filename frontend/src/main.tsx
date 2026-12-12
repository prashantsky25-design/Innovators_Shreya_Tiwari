import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const worker = new URL('/project-drafts-worker.js', window.location.origin);
  worker.searchParams.set('build', new URL(import.meta.url).pathname.split('/').pop()!);
  void navigator.serviceWorker.register(worker).catch(() => {
    // Draft persistence still works when the browser cannot install the offline shell.
  });
}
