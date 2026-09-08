import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { ProvedorAuth } from './lib/auth';
import { ProvedorCarrinho } from './lib/carrinho';
import './estilos.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ProvedorAuth>
        <ProvedorCarrinho>
          <App />
        </ProvedorCarrinho>
      </ProvedorAuth>
    </BrowserRouter>
  </StrictMode>
);
