import { useSyncExternalStore } from 'react'

/**
 * Relógio compartilhado da página inteira.
 *
 * Tudo que depende de "hoje" — prazo, atraso, validade da reserva, multa em
 * aberto — lê daqui. Existe **um único** `setInterval` para a aplicação toda,
 * ligado quando o primeiro componente assina e desligado quando o último sai.
 *
 * Além de economizar temporizadores, isso resolve o problema que interessa: a
 * página inteira usa o mesmo "agora". Cada componente chamando `Date.now()` por
 * conta própria produziria uma tela em que o prazo de um card e a multa da
 * linha ao lado foram calculados em instantes diferentes.
 */
let now = Date.now()
let timer: number | null = null
const listeners = new Set<() => void>()

// 30s é bastante: o vertical trabalha em granularidade de dia.
const TICK_MS = 30_000

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  if (timer === null) {
    timer = window.setInterval(() => {
      now = Date.now()
      listeners.forEach((fn) => fn())
    }, TICK_MS)
  }
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }
}

const getSnapshot = () => now

/** Milissegundos de "agora", compartilhados por toda a página. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
