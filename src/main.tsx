import { t } from './i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';
import { boot } from './boot';
import { getApp } from './state/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

void boot();

// Offline-first. Updates never reload mid-conversation: the new version waits
// until the app is next opened.
registerSW({
  onNeedRefresh() {
    getApp().set({ notice: t('An update is ready. It will apply next time you open the app.') });
  },
  onOfflineReady() {
    // Good news can wait; a notice already on screen matters more.
    if (!getApp().notice) getApp().set({ notice: t('Ready to work offline.') });
  },
});
