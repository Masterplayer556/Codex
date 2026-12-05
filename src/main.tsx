import './styles/fonts.css'
import './styles/tokens.css'
import './styles/app.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AccountSync } from './account/AccountSync'
import App from './App'
import { UpdateToast } from './components/UpdateToast'
import { SettingsProvider } from './settings/SettingsContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <App />
      <UpdateToast />
      <AccountSync />
    </SettingsProvider>
  </StrictMode>,
)
