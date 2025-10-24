// Ponto de entrada da aplicação React
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Importar estilos CSS globais
import './index.css'
// Importar componente principal da aplicação
import App from './App.tsx'
// Importar provider para gerir idiomas
import { LanguageProvider } from './contexts/LanguageContext'

// Criar root do React e renderizar a aplicação
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Provider para gerir idiomas em toda a aplicação */}
    <LanguageProvider>
      {/* Componente principal da aplicação */}
      <App />
    </LanguageProvider>
  </StrictMode>,
)
