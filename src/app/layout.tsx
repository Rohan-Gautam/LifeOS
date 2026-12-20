import '@fontsource-variable/outfit'
import '@fontsource-variable/geist'
import './globals.css'
import {themeCSS,presets} from '@/lib/theme'
export const metadata={title:'LifeOS · Your day',robots:{index:false,follow:false}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><style>{themeCSS(presets[0])}</style>{children}</body></html>}
