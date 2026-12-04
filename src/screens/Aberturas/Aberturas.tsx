import { useMemo } from 'react'
import { temBiblioteca, useExigirBiblioteca, useUsuarioCabecalho } from '../../dados/sessao'
import { useT } from '../../i18n'
import aberturasMensagens from '../../i18n/aberturas'
import { AberturasView } from './AberturasView'
import { agregarAberturas } from './dados'

/** Aberturas da biblioteca importada. Sem biblioteca, redireciona ao Início; enquanto carrega, nada. */
export function Aberturas() {
  const biblioteca = useExigirBiblioteca()
  const usuario = useUsuarioCabecalho()
  const t = useT(aberturasMensagens)
  const outras = t('variante.outras')
  const posicaoBase = t('variante.base')
  const dados = useMemo(
    () => agregarAberturas(biblioteca.partidas, { outras, posicaoBase }),
    [biblioteca.partidas, outras, posicaoBase],
  )

  const corInicial = useMemo(() => {
    const brancas = biblioteca.partidas.filter((p) => p.cor === 'brancas').length
    return brancas >= biblioteca.partidas.length - brancas ? 'brancas' : 'pretas'
  }, [biblioteca.partidas])

  if (!temBiblioteca(biblioteca)) return null
  return <AberturasView dados={dados} usuario={usuario} corInicial={corInicial} />
}
