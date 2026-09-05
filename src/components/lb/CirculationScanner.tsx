import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Copy } from '@/data/types'
import { copyByTombo } from '@/data/query'
import IconBase from '@/components/ui/IconBase'

interface Props {
  copies: Copy[]
  /** Chamado quando um tombo válido é lido. */
  onRead: (copy: Copy) => void
  /** Tombos que a aba atual aceita — usado para sugerir uma leitura plausível. */
  suggestFrom?: Copy[]
  placeholder?: string
  autoFocus?: boolean
}

/**
 * O campo de tombo do balcão, com leitura simulada.
 *
 * O leitor de código de barras de uma biblioteca digita o tombo e dá Enter —
 * é exatamente o que este campo faz. O botão "simular leitura" sorteia um
 * tombo plausível para a aba atual, para a demonstração não exigir que
 * ninguém decore um número.
 */
export default function CirculationScanner({
  copies,
  onRead,
  suggestFrom,
  placeholder,
  autoFocus = false,
}: Props) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  function submit(raw: string) {
    const tombo = raw.trim()
    if (!tombo) return
    const copy = copyByTombo(copies, tombo)
    if (!copy) {
      setError(t('circulation.scanNotFound', { tombo }))
      return
    }
    setError('')
    setValue('')
    onRead(copy)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    submit(value)
  }

  function simulate() {
    const pool = suggestFrom && suggestFrom.length ? suggestFrom : copies
    if (!pool.length) return
    // Sem aleatoriedade real: gira pela lista a partir do relógio, para a
    // demonstração variar sem depender de um sorteio escondido.
    const copy = pool[Math.floor(Date.now() / 1000) % pool.length]
    setValue(copy.tombo)
    submit(copy.tombo)
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <IconBase name="barcode" size={18} />
          </span>
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError('')
            }}
            placeholder={placeholder ?? t('circulation.scanPlaceholder')}
            className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pl-10 pr-3 font-mono text-sm text-body"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="check" size={16} />
            {t('common.confirm')}
          </button>
          <button
            type="button"
            onClick={simulate}
            className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <IconBase name="zap" size={16} />
            {t('circulation.scanSimulate')}
          </button>
        </div>
      </form>

      {error ? (
        <p className="mt-2 text-xs text-error-500">{error}</p>
      ) : (
        <p className="mt-2 text-xs text-muted">{t('circulation.scanHint')}</p>
      )}
    </div>
  )
}
