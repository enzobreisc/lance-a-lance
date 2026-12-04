import { LocaleProvider } from './i18n'
import { useRoute } from './app/router'
import { Aberturas } from './screens/Aberturas/Aberturas'
import { Analise } from './screens/Analise/Analise'
import { Biblioteca } from './screens/Biblioteca/Biblioteca'
import { Importando } from './screens/Importando/Importando'
import { Inicio } from './screens/Inicio/Inicio'

function Telas() {
  const route = useRoute()
  switch (route.name) {
    case 'importando':
      return <Importando />
    case 'biblioteca':
      return <Biblioteca />
    case 'aberturas':
      return <Aberturas />
    case 'partida':
      return <Analise id={route.id} />
    case 'inicio':
    case 'rotaDesconhecida':
      return <Inicio />
  }
}

export function App() {
  return (
    <LocaleProvider>
      <div className="lal" data-theme="claro">
        <Telas />
      </div>
    </LocaleProvider>
  )
}
