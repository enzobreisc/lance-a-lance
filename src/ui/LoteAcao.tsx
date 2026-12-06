import { useState } from 'react'
import { ativa } from '../app/flags'
import { useLote } from '../dados/lote'
import { useT } from '../i18n'
import loteTextos from '../i18n/lote'
import { BarraLote } from './BarraLote'
import { Button } from './Button'
import { LoteDialogo } from './LoteDialogo'

/**
 * Botão "Analisar partidas" (com a escolha de quantas) ou, com um lote em andamento, a faixa de
 * progresso. `ids` são as partidas sem análise e fora da fila, da mais recente para a mais antiga.
 */
export function LoteAcao({ ids }: { ids: string[] }) {
  const t = useT(loteTextos)
  const estado = useLote()
  const [aberto, setAberto] = useState(false)
  if (!ativa('lote')) return null
  if (estado.fase !== 'ociosa') return <BarraLote />
  if (ids.length === 0) return null
  return (
    <>
      <div>
        <Button variant="secondary" size={44} onClick={() => setAberto(true)}>
          {t('botao')}
        </Button>
      </div>
      {aberto && <LoteDialogo ids={ids} onFechar={() => setAberto(false)} />}
    </>
  )
}
