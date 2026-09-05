import { WORKS, COPIES, READERS, LOANS, HOLDS, FINES, SUBJECTS, DEFAULT_RULES } from './src/data/mock.ts'
import * as q from './src/data/query.ts'

const now = Date.now()
const R = DEFAULT_RULES
console.log('=== VOLUMES ===')
console.log('works', WORKS.length, 'copies', COPIES.length, 'readers', READERS.length,
  'loans', LOANS.length, 'holds', HOLDS.length, 'fines', FINES.length, 'subjects', SUBJECTS.length)

const st = {}
for (const c of COPIES) st[c.state] = (st[c.state]||0)+1
console.log('copy states', st)

const ls = { ativo:0, atrasado:0, devolvido:0 }
for (const l of LOANS) ls[q.loanStatus(l, now)]++
console.log('loan status', ls)
const lateReturned = LOANS.filter(l=>l.returnedAt && q.lateDaysOf(l,now)>0).length
console.log('returned late', lateReturned)

const hs = {}
for (const h of HOLDS) hs[h.status]=(hs[h.status]||0)+1
console.log('hold status', hs)
const fs = {}
for (const f of FINES) fs[f.status]=(fs[f.status]||0)+1
console.log('fine status', fs)

console.log('\n=== 1. OBRA x EXEMPLAR ===')
const w = WORKS[0]
console.log(w.title, '->', JSON.stringify(q.availabilityOf(COPIES, LOANS, w.id)))
const noneFree = WORKS.filter(x=>q.availableCopies(COPIES,LOANS,x.id).length===0).length
console.log('works with zero free copies:', noneFree, '/', WORKS.length)

console.log('\n=== 2. PRAZO POR PERFIL (pula domingo) ===')
for (const p of ['aluno','professor','comunidade']) {
  const a = q.dueDateFor(p, now, R)
  console.log(p, a.days+'d', new Date(a.dueAt).toDateString(), 'sundaySkipped=' + a.skippedSunday, 'weekday=' + new Date(a.dueAt).getDay())
}
// força um domingo: base = sábado quando +7 cai em sábado? testa varrendo 14 dias
let sundayHits = 0
for (let i=0;i<21;i++){
  const a = q.dueDateFor('aluno', now + i*86400000, R)
  if (a.skippedSunday) sundayHits++
  if (new Date(a.dueAt).getDay()===0) console.log('!! FALHA: vencimento em domingo')
}
console.log('domingos empurrados em 21 dias:', sundayHits, '(esperado 3)')

console.log('\n=== 3. RENOVACAO ===')
const reasons = {}
let okCount = 0
for (const l of q.activeLoans(LOANS)) {
  const c = q.canRenew(LOANS, HOLDS, COPIES, READERS, R, l.id, now)
  if (c.ok) okCount++; else reasons[c.reason] = (reasons[c.reason]||0)+1
}
console.log('renovavel:', okCount, 'recusas:', reasons)
const queued = q.activeLoans(LOANS).map(l=>q.canRenew(LOANS,HOLDS,COPIES,READERS,R,l.id,now)).find(c=>c.reason==='fila')
console.log('exemplo recusa por fila:', JSON.stringify(queued))

console.log('\n=== 4. MULTA COM MEMORIA ===')
const openFine = FINES.find(f=>f.status==='aberta')
const b = q.fineFor(LOANS, COPIES, WORKS, READERS, R, openFine.loanId, now)
console.log(JSON.stringify(b, null, 1))
const capped = FINES.map(f=>q.fineFor(LOANS,COPIES,WORKS,READERS,R,f.loanId,now)).filter(x=>x.capApplied)
console.log('multas que bateram no teto:', capped.length, capped[0] ? `(ex: ${capped[0].lateDays}d -> ${capped[0].amount} teto ${capped[0].cap})` : '')
const exempt = FINES.map(f=>q.fineFor(LOANS,COPIES,WORKS,READERS,R,f.loanId,now)).filter(x=>x.exempt)
console.log('multas isentas (professor):', exempt.length, 'todas valem 0?', exempt.every(x=>x.amount===0))
console.log('total em aberto:', q.openFineTotal(FINES,LOANS,COPIES,WORKS,READERS,R,now))

console.log('\n=== 5. FILA DE RESERVA ===')
const workIds = [...new Set(HOLDS.map(h=>h.workId))]
for (const id of workIds.slice(0,3)) {
  const queue = q.holdQueue(HOLDS, id)
  console.log(WORKS.find(w=>w.id===id).title, '| fila:', queue.map(e=>e.position+':'+e.hold.readerId).join(', ') || '(vazia)',
    '| separada:', q.readyHold(HOLDS,id)?.readerId ?? '-')
}
// promoveHold e pureza
const target = workIds[0]
const p1 = q.promoteHold(HOLDS, target, now, R)
const p2 = q.promoteHold(HOLDS, target, now, R)
console.log('promoteHold puro (mesma data -> mesmo resultado):',
  JSON.stringify(p1.holds)===JSON.stringify(p2.holds), '| promovida:', p1.promoted?.readerId ?? null, '| expiradas:', p1.expired.length)
// forca expiracao: reserva disponivel com expiresAt no passado
const expiredWork = HOLDS.find(h=>h.status==='disponivel' && new Date(h.expiresAt).getTime() < now)
if (expiredWork) {
  const r = q.promoteHold(HOLDS, expiredWork.workId, now, R)
  console.log('expirada cedeu a vez e promoveu a proxima:', r.expired.length>0, '-> nova disponivel:', r.promoted?.readerId ?? 'nenhuma')
} else console.log('nenhuma reserva disponivel vencida na semente (ok, depende do dia)')

console.log('\n=== SERIES ===')
const s = q.circulationByDay(LOANS, 14, now)
console.log('circulacao 14d loans:', s.map(x=>x.loans).join(','))
console.log('circulacao 14d returns:', s.map(x=>x.returns).join(','))
console.log('por assunto:', q.circulationBySubject(LOANS,COPIES,WORKS,SUBJECTS).map(r=>r.subject.slug+'='+r.count).join(' '))
console.log('por perfil:', JSON.stringify(q.circulationByProfile(LOANS,READERS)))
console.log('atraso medio:', q.averageDelay(LOANS, now))
console.log('acervo parado (>=90d):', q.idleWorks(WORKS,LOANS,COPIES,90,now,50).length)
console.log('KPIs:', JSON.stringify(q.dashboardKpis(LOANS,COPIES,WORKS,READERS,FINES,HOLDS,R,now)))
