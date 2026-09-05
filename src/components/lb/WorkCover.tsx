import { lbImage } from '@/data/mock'
import type { Work } from '@/data/types'

type Size = 'sm' | 'md' | 'lg'

interface Props {
  work: Work
  size?: Size
  className?: string
}

const DIMS: Record<Size, { w: number; h: number }> = {
  sm: { w: 160, h: 230 },
  md: { w: 320, h: 460 },
  lg: { w: 520, h: 740 },
}

/**
 * Capa da obra em proporção de livro (2:3).
 *
 * A imagem é determinística pela semente da obra, e a classe `object-cover`
 * ativa o fundo escuro de segurança do `app.css` — se a foto não carregar, o
 * selo de disponibilidade sobreposto continua legível.
 */
export default function WorkCover({ work, size = 'md', className = '' }: Props) {
  const { w, h } = DIMS[size]
  return (
    <img
      src={lbImage(work.coverSeed, w, h)}
      alt={work.title}
      loading="lazy"
      width={w}
      height={h}
      className={`aspect-[2/3] w-full rounded-lg object-cover ${className}`}
    />
  )
}
