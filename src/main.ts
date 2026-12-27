import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { App } from './app'
import { preload } from './game/assets'

void document.fonts.load('34px "Lilita One"')
const app = new App()
void preload(() => undefined)
if (import.meta.env.DEV) void import('./debug').then((m) => m.mountDebug(app))
