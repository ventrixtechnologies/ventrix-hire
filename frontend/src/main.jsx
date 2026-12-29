import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './dashboard-search.css'
import './dashboard-refresh.css'
import './polish.css'
import './calm.css'
import './card-tints.css'
import { startTableStacking } from './utils/stackTables'
import { startAvatarColors } from './utils/avatarColors'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startTableStacking()
startAvatarColors();
