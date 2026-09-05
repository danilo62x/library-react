import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedData, slugify } from '@/data/mock'
import {
  activeLoanOfCopy,
  activeLoansOfReader,
  availableCopies,
  canRenew,
  copyById,
  dueDateFor,
  fineFor,
  loanById,
  promoteHold,
  readerById,
  refreshAllHolds,
  workById,
} from '@/data/query'
import type {
  Branch,
  Copy,
  Fine,
  FineBreakdown,
  Hold,
  Loan,
  Reader,
  Rules,
  Subject,
  Work,
} from '@/data/types'

/**
 * A semente nasce com datas relativas a "agora": vencimentos, atrasos e a
 * validade das reservas. Guardada por muito tempo no navegador, a demonstração
 * viraria uma biblioteca inteira em atraso — por isso é refeita depois de um dia.
 */
const SEED_TTL_MS = 24 * 3_600_000

const nextId = (list: { id: number }[]) => (list.length ? Math.max(...list.map((i) => i.id)) + 1 : 1)

// ---- Resultados das operações de balcão ---------------------------------

export type LendRefusal = 'sem-exemplar' | 'suspenso' | 'limite-itens' | 'exemplar-ocupado' | 'reservado'

export interface LendResult {
  ok: boolean
  reason?: LendRefusal
  loan?: Loan
  /** Qual regra de prazo foi aplicada — a tela mostra isso, não só a data. */
  applied?: { profile: Reader['profile']; days: number; dueAt: string; skippedSunday: boolean }
  /** Itens em mãos / limite do perfil (motivo `limite-itens`). */
  inHand?: number
  maxItems?: number
  /** Leitor da reserva que segura o exemplar (motivo `reservado`). */
  holderName?: string
}

export interface ReturnResult {
  ok: boolean
  loan?: Loan
  /** Multa calculada na devolução — valor + memória. */
  fine?: FineBreakdown
  /** Reserva promovida a "disponível para retirada". */
  promoted?: Hold | null
  /** Reservas que perderam a validade nesta devolução. */
  expired?: Hold[]
}

export interface RenewResult {
  ok: boolean
  reason?: 'fila' | 'limite' | 'atrasado' | 'devolvido'
  waiting?: number
  used?: number
  max?: number
  lateDays?: number
  dueAt?: string
  skippedSunday?: boolean
}

interface LibraryState {
  subjects: Subject[]
  branches: Branch[]
  works: Work[]
  copies: Copy[]
  readers: Reader[]
  loans: Loan[]
  holds: Hold[]
  fines: Fine[]
  rules: Rules
  seededAt: number

  // acervo
  saveWork: (patch: Partial<Work> & { id?: number }) => Work
  removeWork: (id: number) => void
  saveCopy: (patch: Partial<Copy> & { id?: number }) => Copy
  removeCopy: (id: number) => void
  /** Baixa/retorno do exemplar: manutenção, extravio ou volta ao acervo. */
  setCopyState: (id: number, state: Copy['state'], note?: string) => void

  // leitores
  saveReader: (patch: Partial<Reader> & { id?: number }) => Reader
  toggleReaderActive: (id: number) => void

  // circulação
  lend: (copyId: number, readerId: number, at: number, lentBy?: string) => LendResult
  returnCopy: (loanId: number, at: number) => ReturnResult
  renew: (loanId: number, at: number) => RenewResult

  // reservas
  createHold: (workId: number, readerId: number, at: number) => Hold | null
  cancelHold: (holdId: number) => void
  /** Marca a reserva separada como retirada (o leitor buscou). */
  pickUpHold: (holdId: number, at: number) => void
  /** Expira as vencidas e promove a próxima em toda a biblioteca. */
  refreshHolds: (at: number) => void

  // multas
  settleFine: (fineId: number, status: Fine['status'], at: number, reason?: string) => void

  updateRules: (patch: Partial<Rules>) => void
  reset: () => void
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      ...seedData(),

      // ---- Acervo -------------------------------------------------------
      saveWork(patch) {
        const list = get().works
        if (patch.id) {
          const updated = list.map((w) => (w.id === patch.id ? { ...w, ...patch } : w))
          set({ works: updated })
          return updated.find((w) => w.id === patch.id)!
        }
        const id = nextId(list)
        const title = patch.title ?? 'Nova obra'
        const created: Work = {
          id,
          slug: patch.slug || slugify(title) || `obra-${id}`,
          isbn: patch.isbn ?? '',
          title,
          subtitle: patch.subtitle ?? '',
          authors: patch.authors ?? [],
          publisher: patch.publisher ?? '',
          year: patch.year ?? new Date().getFullYear(),
          edition: patch.edition ?? '1ª edição',
          language: patch.language ?? 'pt-BR',
          pages: patch.pages ?? 0,
          synopsis: patch.synopsis ?? '',
          subjectIds: patch.subjectIds ?? [],
          coverSeed: patch.coverSeed || `capa-${slugify(title)}`,
          replacementValue: patch.replacementValue ?? 80,
          addedAt: patch.addedAt ?? new Date().toISOString(),
        }
        set({ works: [...list, created] })
        return created
      },

      removeWork(id) {
        const copyIds = get()
          .copies.filter((c) => c.workId === id)
          .map((c) => c.id)
        const loanIds = get()
          .loans.filter((l) => copyIds.includes(l.copyId))
          .map((l) => l.id)
        set({
          works: get().works.filter((w) => w.id !== id),
          copies: get().copies.filter((c) => c.workId !== id),
          loans: get().loans.filter((l) => !copyIds.includes(l.copyId)),
          holds: get().holds.filter((h) => h.workId !== id),
          fines: get().fines.filter((f) => !loanIds.includes(f.loanId)),
        })
      },

      saveCopy(patch) {
        const list = get().copies
        if (patch.id) {
          const updated = list.map((c) => (c.id === patch.id ? { ...c, ...patch } : c))
          set({ copies: updated })
          return updated.find((c) => c.id === patch.id)!
        }
        const id = nextId(list)
        const created: Copy = {
          id,
          workId: patch.workId ?? get().works[0]?.id ?? 1,
          tombo: patch.tombo || `T-${String(id).padStart(5, '0')}`,
          state: patch.state ?? 'acervo',
          shelf: patch.shelf ?? '',
          acquiredAt: patch.acquiredAt ?? new Date().toISOString(),
          note: patch.note,
        }
        set({ copies: [...list, created] })
        return created
      },

      removeCopy(id) {
        const loanIds = get()
          .loans.filter((l) => l.copyId === id)
          .map((l) => l.id)
        set({
          copies: get().copies.filter((c) => c.id !== id),
          loans: get().loans.filter((l) => l.copyId !== id),
          fines: get().fines.filter((f) => !loanIds.includes(f.loanId)),
        })
      },

      setCopyState(id, state, note) {
        set({
          copies: get().copies.map((c) => (c.id === id ? { ...c, state, note: note ?? c.note } : c)),
        })
      },

      // ---- Leitores -----------------------------------------------------
      saveReader(patch) {
        const list = get().readers
        if (patch.id) {
          const updated = list.map((r) => (r.id === patch.id ? { ...r, ...patch } : r))
          set({ readers: updated })
          return updated.find((r) => r.id === patch.id)!
        }
        const id = nextId(list)
        const created: Reader = {
          id,
          name: patch.name ?? 'Novo leitor',
          email: patch.email ?? '',
          avatar: patch.avatar ?? '',
          document: patch.document ?? '',
          profile: patch.profile ?? 'comunidade',
          registration: patch.registration ?? `COM-${String(10000 + id)}`,
          joinedAt: patch.joinedAt ?? new Date().toISOString(),
          active: patch.active ?? true,
        }
        set({ readers: [...list, created] })
        return created
      },

      toggleReaderActive(id) {
        set({ readers: get().readers.map((r) => (r.id === id ? { ...r, active: !r.active } : r)) })
      },

      // ---- Circulação ---------------------------------------------------
      /**
       * Empréstimo: o prazo vem do perfil do leitor, e o resultado carrega qual
       * regra foi aplicada. Um exemplar separado para uma reserva só sai para o
       * leitor daquela reserva.
       */
      lend(copyId, readerId, at, lentBy = 'Balcão') {
        const state = get()
        const copy = copyById(state.copies, copyId)
        const reader = readerById(state.readers, readerId)
        if (!copy || !reader) return { ok: false, reason: 'sem-exemplar' }

        if (!reader.active) return { ok: false, reason: 'suspenso' }
        if (copy.state === 'manutencao' || copy.state === 'extraviado') {
          return { ok: false, reason: 'sem-exemplar' }
        }
        if (activeLoanOfCopy(state.loans, copyId)) return { ok: false, reason: 'exemplar-ocupado' }

        // Exemplar separado no balcão pertence a quem está com a reserva.
        const ready = state.holds.find((h) => h.workId === copy.workId && h.status === 'disponivel')
        if (ready && ready.readerId !== readerId) {
          const holder = readerById(state.readers, ready.readerId)
          return { ok: false, reason: 'reservado', holderName: holder?.name ?? '' }
        }

        const term = state.rules.term[reader.profile]
        const inHand = activeLoansOfReader(state.loans, readerId).length
        if (inHand >= term.maxItems) {
          return { ok: false, reason: 'limite-itens', inHand, maxItems: term.maxItems }
        }

        const applied = dueDateFor(reader.profile, at, state.rules)
        const loan: Loan = {
          id: nextId(state.loans),
          copyId,
          readerId,
          lentAt: new Date(at).toISOString(),
          dueAt: applied.dueAt,
          returnedAt: null,
          renewals: 0,
          lentBy,
        }

        // A reserva do próprio leitor é dada por cumprida.
        const holds = ready && ready.readerId === readerId
          ? state.holds.map((h) => (h.id === ready.id ? { ...h, status: 'retirada' as const } : h))
          : state.holds

        set({
          loans: [...state.loans, loan],
          copies: state.copies.map((c) => (c.id === copyId ? { ...c, state: 'emprestado' } : c)),
          holds,
        })

        return {
          ok: true,
          loan,
          applied: {
            profile: reader.profile,
            days: applied.days,
            dueAt: applied.dueAt,
            skippedSunday: applied.skippedSunday,
          },
        }
      },

      /**
       * Devolução: calcula a multa na data recebida, devolve o exemplar ao
       * acervo e faz a fila da obra andar — quem não buscou perde a vez, a
       * próxima passa a "disponível para retirada".
       */
      returnCopy(loanId, at) {
        const state = get()
        const loan = loanById(state.loans, loanId)
        if (!loan || loan.returnedAt !== null) return { ok: false }

        const copy = copyById(state.copies, loan.copyId)
        if (!copy) return { ok: false }

        const breakdown = fineFor(
          state.loans,
          state.copies,
          state.works,
          state.readers,
          state.rules,
          loanId,
          at
        )

        const returnedAt = new Date(at).toISOString()
        const loans = state.loans.map((l) => (l.id === loanId ? { ...l, returnedAt } : l))

        // Só registra multa quando de fato houve atraso.
        let fines = state.fines
        if (breakdown.lateDays > 0 && !state.fines.some((f) => f.loanId === loanId)) {
          fines = [
            ...state.fines,
            breakdown.exempt
              ? {
                  id: nextId(state.fines),
                  loanId,
                  status: 'isenta' as const,
                  settledAt: returnedAt,
                  waivedReason: 'Perfil isento de multa pelo regulamento',
                }
              : { id: nextId(state.fines), loanId, status: 'aberta' as const, settledAt: null },
          ]
        }

        const promotion = promoteHold(state.holds, copy.workId, at, state.rules)

        set({
          loans,
          fines,
          holds: promotion.holds,
          copies: state.copies.map((c) => (c.id === copy.id ? { ...c, state: 'acervo' } : c)),
        })

        return {
          ok: true,
          loan: { ...loan, returnedAt },
          fine: breakdown,
          promoted: promotion.promoted,
          expired: promotion.expired,
        }
      },

      /** Renovação: recusa com fila, limite ou atraso — e diz por quê. */
      renew(loanId, at) {
        const state = get()
        const check = canRenew(
          state.loans,
          state.holds,
          state.copies,
          state.readers,
          state.rules,
          loanId,
          at
        )
        if (!check.ok) {
          return {
            ok: false,
            reason: check.reason,
            waiting: check.waiting,
            used: check.used,
            max: check.max,
            lateDays: check.lateDays,
          }
        }

        const loan = loanById(state.loans, loanId)!
        const reader = readerById(state.readers, loan.readerId)!
        // Conta a partir do vencimento atual: renovar não encurta o prazo.
        const applied = dueDateFor(reader.profile, new Date(loan.dueAt).getTime(), state.rules)

        set({
          loans: state.loans.map((l) =>
            l.id === loanId ? { ...l, dueAt: applied.dueAt, renewals: l.renewals + 1 } : l
          ),
        })

        return {
          ok: true,
          used: loan.renewals + 1,
          max: applied.maxRenewals,
          dueAt: applied.dueAt,
          skippedSunday: applied.skippedSunday,
        }
      },

      // ---- Reservas -----------------------------------------------------
      createHold(workId, readerId, at) {
        const state = get()
        const work = workById(state.works, workId)
        if (!work) return null
        // Já está na fila desta obra.
        if (
          state.holds.some(
            (h) =>
              h.workId === workId &&
              h.readerId === readerId &&
              (h.status === 'fila' || h.status === 'disponivel')
          )
        ) {
          return null
        }

        const free = availableCopies(state.copies, state.loans, workId).length > 0
        const noQueue = !state.holds.some(
          (h) => h.workId === workId && (h.status === 'fila' || h.status === 'disponivel')
        )
        // Há exemplar livre e ninguém na frente: a reserva já nasce separada.
        const ready = free && noQueue

        const hold: Hold = {
          id: nextId(state.holds),
          workId,
          readerId,
          createdAt: new Date(at).toISOString(),
          status: ready ? 'disponivel' : 'fila',
          readyAt: ready ? new Date(at).toISOString() : null,
          expiresAt: ready ? new Date(at + state.rules.holdValidDays * 86_400_000).toISOString() : null,
        }

        set({ holds: [...state.holds, hold] })
        return hold
      },

      cancelHold(holdId) {
        set({ holds: get().holds.map((h) => (h.id === holdId ? { ...h, status: 'cancelada' } : h)) })
      },

      pickUpHold(holdId, at) {
        const state = get()
        const hold = state.holds.find((h) => h.id === holdId)
        if (!hold) return
        const holds = state.holds.map((h) => (h.id === holdId ? { ...h, status: 'retirada' as const } : h))
        // Com o balcão livre, a fila daquela obra pode andar.
        set({ holds: promoteHold(holds, hold.workId, at, state.rules).holds })
      },

      refreshHolds(at) {
        const state = get()
        const result = refreshAllHolds(state.holds, at, state.rules)
        if (!result.promoted && !result.expired.length) return
        set({ holds: result.holds })
      },

      // ---- Multas -------------------------------------------------------
      settleFine(fineId, status, at, reason) {
        set({
          fines: get().fines.map((f) =>
            f.id === fineId
              ? {
                  ...f,
                  status,
                  settledAt: status === 'aberta' ? null : new Date(at).toISOString(),
                  waivedReason: status === 'isenta' ? (reason ?? f.waivedReason) : undefined,
                }
              : f
          ),
        })
      },

      updateRules(patch) {
        set({ rules: { ...get().rules, ...patch } })
      },

      reset() {
        set({ ...seedData() })
      },
    }),
    {
      name: 'lb-data',
      onRehydrateStorage: () => (state) => {
        // Semente antiga = biblioteca inteira em atraso: melhor recomeçar.
        if (state && Date.now() - state.seededAt > SEED_TTL_MS) state.reset()
      },
    }
  )
)
