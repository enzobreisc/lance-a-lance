export type NomeIcone = 'voltar' | 'primeiro' | 'anterior' | 'proximo' | 'ultimo' | 'virar'

const FORMAS: Record<NomeIcone, ReactShape> = {
  voltar: [['polyline', { points: '15 18 9 12 15 6' }]],
  primeiro: [
    ['polyline', { points: '17 18 11 12 17 6' }],
    ['line', { x1: '7', y1: '6', x2: '7', y2: '18' }],
  ],
  anterior: [['polyline', { points: '15 18 9 12 15 6' }]],
  proximo: [['polyline', { points: '9 18 15 12 9 6' }]],
  ultimo: [
    ['polyline', { points: '7 18 13 12 7 6' }],
    ['line', { x1: '17', y1: '6', x2: '17', y2: '18' }],
  ],
  virar: [
    ['polyline', { points: '7 4 7 20' }],
    ['polyline', { points: '3 8 7 4 11 8' }],
    ['polyline', { points: '17 20 17 4' }],
    ['polyline', { points: '13 16 17 20 21 16' }],
  ],
}

type ReactShape = [string, Record<string, string>][]

/** Ícones de linha do mockup (viewBox 24, traço 2). */
export function Icone({ nome, tamanho = 18 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {FORMAS[nome].map(([tag, attrs], i) =>
        tag === 'polyline' ? <polyline key={i} {...attrs} /> : <line key={i} {...attrs} />,
      )}
    </svg>
  )
}
