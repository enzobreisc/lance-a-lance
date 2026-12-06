import { useEffect } from 'react'
import { ativa } from './app/flags'
import { lote } from './dados/lote'
import { LocaleProvider } from './i18n'
import { useRoute } from './app/router'
import { Aberturas } from './screens/Aberturas/Aberturas'
import { Analise } from './screens/Analise/Analise'
import { Biblioteca } from './screens/Biblioteca/Biblioteca'
import { Importar } from './screens/Inicio/Importar'
import { Importando } from './screens/Importando/Importando'
import { Inicio } from './screens/Inicio/Inicio'

function Telas() {
  const route = useRoute()
  switch (route.name) {
    case 'importar':
      return <Importar />
    case 'importando':
      return <Importando />
    case 'biblioteca':
      return <Biblioteca />
    case 'perfil':
      return <Aberturas />
    case 'partida':
      return <Analise id={route.id} />
    case 'inicio':
    case 'rotaDesconhecida':
      return <Inicio />
  }
}

export function App() {
  // Um lote que ficou pela metade (aba fechada) segue sozinho ao abrir o app.
  useEffect(() => {
    if (ativa('lote') && typeof indexedDB !== 'undefined')
      void lote().retomar().catch(console.error)
  }, [])
  return (
    <LocaleProvider>
      <div className="lal" data-theme="claro">
        <Telas />
      </div>
    </LocaleProvider>
  )
}
