import type { Messages } from './index'

/** Textos da Início com biblioteca: próximo passo, trilha e "continue de onde parou". */
const pt = {
  saudacao: 'Olá, {nome}.',
  titulo: 'Por onde continuar',
  'passo.rotulo': 'Próximo passo',
  'analisar.titulo': 'Analise a sua partida mais recente',
  'analisar.texto':
    'Leva cerca de um minuto. A engine roda no seu navegador e a análise fica salva aqui.',
  'analisar.acao': 'Analisar a partida',
  'lote.titulo': 'Analise as suas {n} partidas mais recentes',
  'lote.texto': 'Leva cerca de {min} minutos. Pode fechar a aba: a análise retoma de onde parou.',
  'lote.acao': 'Analisar {n} partidas',
  'lote.escolher': 'Escolher quantas',
  'rever.titulo': 'Reveja uma partida',
  'rever.texto':
    'Todas as suas partidas já têm análise. Abra a mais recente e veja onde o jogo virou.',
  'rever.acao': 'Abrir a mais recente',
  escolher: 'Escolher outra',
  'caminho.titulo': 'Seu caminho',
  'etapa.importar': 'Importar',
  'etapa.importar.nota': '{n} partidas do {fonte}',
  'etapa.analisar': 'Analisar',
  'etapa.analisar.agora': 'Analisar · agora',
  'etapa.analisar.nota': '{a} de {n} analisadas',
  'etapa.entender': 'Entender',
  'etapa.entender.trava': 'O Perfil abre com {min} partidas analisadas. Faltam {faltam}.',
  'etapa.entender.livre': 'Abra o Perfil e veja onde as suas aberturas funcionam.',
  'etapa.treinar': 'Treinar',
  'etapa.treinar.nota': 'Chega numa próxima versão.',
  'etapa.feito': 'feito',
  'etapa.agora': 'agora',
  'etapa.travado': 'bloqueado',
  'continuar.titulo': 'Continue de onde parou',
  'continuar.momentos': 'você viu {v} de {t} momentos',
  'continuar.voltar': 'Voltar à leitura',
  'continuar.tabuleiro': 'Tabuleiro da partida {nome}',
  'rodape.antes': 'Importar mais partidas ou trocar de conta fica em',
  'rodape.link': 'Partidas',
}

const en: Record<keyof typeof pt, string> = {
  saudacao: 'Hi, {nome}.',
  titulo: 'Where to pick up',
  'passo.rotulo': 'Next step',
  'analisar.titulo': 'Analyse your most recent game',
  'analisar.texto':
    'It takes about a minute. The engine runs in your browser and the analysis is saved here.',
  'analisar.acao': 'Analyse the game',
  'lote.titulo': 'Analyse your {n} most recent games',
  'lote.texto':
    'It takes about {min} minutes. You can close the tab: the analysis resumes where it stopped.',
  'lote.acao': 'Analyse {n} games',
  'lote.escolher': 'Choose how many',
  'rever.titulo': 'Review a game',
  'rever.texto':
    'All your games already have an analysis. Open the latest and see where it turned.',
  'rever.acao': 'Open the latest',
  escolher: 'Pick another',
  'caminho.titulo': 'Your path',
  'etapa.importar': 'Import',
  'etapa.importar.nota': '{n} games from {fonte}',
  'etapa.analisar': 'Analyse',
  'etapa.analisar.agora': 'Analyse · now',
  'etapa.analisar.nota': '{a} of {n} analysed',
  'etapa.entender': 'Understand',
  'etapa.entender.trava': 'The Profile opens with {min} analysed games. {faltam} to go.',
  'etapa.entender.livre': 'Open the Profile and see where your openings work.',
  'etapa.treinar': 'Train',
  'etapa.treinar.nota': 'Coming in a later version.',
  'etapa.feito': 'done',
  'etapa.agora': 'now',
  'etapa.travado': 'locked',
  'continuar.titulo': 'Pick up where you left off',
  'continuar.momentos': 'you saw {v} of {t} moments',
  'continuar.voltar': 'Back to the reading',
  'continuar.tabuleiro': 'Board of the game {nome}',
  'rodape.antes': 'Importing more games or switching account lives in',
  'rodape.link': 'Games',
}

export type PainelKey = keyof typeof pt

const painel = { pt, en } satisfies Messages<PainelKey>

export default painel
