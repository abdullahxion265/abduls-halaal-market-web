import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from './App.jsx';
import { AccountProvider } from './account.jsx';
import { StoreProvider } from './store.jsx';
import './index.css';
import { initPixel } from './pixel';

initPixel();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AccountProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </AccountProvider>
    </BrowserRouter>
    <Toaster position="top-center" offset={72} richColors closeButton toastOptions={{ style: { fontFamily: 'var(--font-sans)' } }} />
  </StrictMode>
);
