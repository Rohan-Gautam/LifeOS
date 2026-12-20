import '@fontsource-variable/outfit'
import '@fontsource-variable/geist'
import '@fontsource-variable/inter'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/sora'
import '@fontsource-variable/plus-jakarta-sans'
import './globals.css'
import {themeCSS,presets} from '@/lib/theme'
export const metadata={title:'LifeOS · Your day',robots:{index:false,follow:false}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body className="user-theme"><style>{themeCSS(presets[0])}</style>{children}</body></html>}

import './finish.css'
