import '@fontsource/averia-serif-libre/latin-400.css'
import '@fontsource/averia-serif-libre/latin-700.css'
import '@fontsource-variable/nunito/index.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { installAudioUnlock } from './audio/engine'

installAudioUnlock()
// Ask the browser not to clear the greenhouse when storage runs low.
void navigator.storage?.persist?.().catch(() => {})
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
