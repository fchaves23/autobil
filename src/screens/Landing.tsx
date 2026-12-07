import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BellRing,
  Check,
  ChevronDown,
  CloudOff,
  Crown,
  Download,
  FileSpreadsheet,
  Fuel,
  Gauge,
  HandCoins,
  ShieldCheck,
  Smartphone,
  Users,
  X,
} from 'lucide-react'
import { brl } from '../lib/format'
import { PLAN_FEATURES, PRICES, YEARLY_PER_MONTH, YEARLY_SAVING } from '../lib/plans'
import '../landing.css'

type Go = (path: string) => void

// Telas reais do app (geradas por scripts/screenshots.mjs no modo demonstração)
const SCREENS = [
  { img: '/landing/inicio.webp', title: 'Tudo do carro numa tela', text: 'Quanto gastou no mês, consumo médio, custo por km, hodômetro e a viagem em andamento. Abriu, entendeu.' },
  { img: '/landing/abastecer.webp', title: 'Lançar leva segundos', text: 'Preço por litro e total pago: os litros saem sozinhos. Escolha S10, S500, Arla, etanol ou gasolina, e o app lembra o último.' },
  { img: '/landing/relatorios.webp', title: 'Relatórios que respondem', text: 'Gastos por dia, semana ou mês, consumo real tanque a tanque, para onde foi o dinheiro. E exporta em Excel ou PDF.' },
  { img: '/landing/viagens.webp', title: 'Cada viagem com o seu número', text: 'Crie a viagem e os lançamentos entram nela sozinhos: gasto, km, consumo e custo por km de cada uma.' },
  { img: '/landing/acerto.webp', title: 'Acerto de contas sem planilha', text: 'Quem pagou o quê, quanto cada um deve e o caminho mais curto para quitar. Registre o Pix e o saldo zera.' },
  { img: '/landing/historico.webp', title: 'Histórico organizado', text: 'Tudo por mês, com busca e filtro. Cada lançamento mostra quem fez, quando e onde.' },
]

const FEATURES = [
  { icon: Fuel, title: 'Do S10 ao Arla', text: 'Etanol, gasolina comum e aditivada, GNV, diesel S10 e S500, Arla 32. O Arla entra no custo, mas não bagunça o km/l.' },
  { icon: Gauge, title: 'Consumo de verdade', text: 'Calculado de tanque cheio a tanque cheio, como os mecânicos fazem. Nada de média chutada.' },
  { icon: BellRing, title: 'Lembretes por km ou data', text: 'Troca de óleo, revisão, pneus, licenciamento. O app avisa o que está vencendo antes de virar problema.' },
  { icon: Users, title: 'Vários motoristas', text: 'Convide pelo WhatsApp ou e-mail. Cada um lança o seu, todo mundo vê o carro, e só o dono mexe nas configurações.' },
  { icon: CloudOff, title: 'Funciona sem internet', text: 'Posto de estrada sem sinal? Lance mesmo assim. O app envia sozinho quando a conexão volta.' },
  { icon: FileSpreadsheet, title: 'Excel e PDF', text: 'Relatórios prontos para o contador, para a empresa ou para a sua planilha, com um toque.' },
  { icon: Download, title: 'Traga seus dados', text: 'Já usa outro app? Importamos sua planilha do Drivvo e você continua de onde parou.' },
  { icon: ShieldCheck, title: 'Seus dados protegidos', text: 'Cada pessoa só vê os carros dos quais participa. As regras de acesso ficam no próprio banco de dados.' },
]

const FAQ = [
  { q: 'O plano Gratuito é grátis mesmo?', a: 'Sim, para sempre e sem cartão de crédito. Você controla 1 veículo com lançamentos ilimitados, consumo, custo por km e relatórios dos últimos 3 meses.' },
  { q: 'Preciso instalar alguma coisa?', a: 'Não precisa baixar de loja. Abra autobil.online no celular e toque em "Adicionar à tela inicial": o Autobil vira um app com ícone próprio. No computador, é só usar pelo navegador.' },
  { q: 'Funciona sem internet?', a: 'Funciona. Os lançamentos feitos sem sinal ficam guardados no celular e são enviados sozinhos quando a internet volta.' },
  { q: 'Dá para dividir o carro com outras pessoas?', a: 'Nos planos Mensal e Anual, sim: convide motoristas ilimitados pelo WhatsApp ou e-mail. Cada um lança os próprios gastos e o acerto de contas mostra quem deve quanto.' },
  { q: 'Posso cancelar quando quiser?', a: 'Pode. Ao cancelar, sua conta volta para o plano Gratuito e nenhum dado é apagado.' },
  { q: 'Uso o Drivvo hoje. Consigo trazer meu histórico?', a: 'Consegue. Exporte a planilha no Drivvo e a gente importa os abastecimentos e gastos para o seu carro no Autobil.' },
]

function useReveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('.lp .reveal')]
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    document.documentElement.classList.add('lp-js')
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

// Número que conta até o valor quando aparece na tela
function CountUp({ to, decimals = 0, prefix = '', suffix = '' }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [v, setV] = useState(to)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1400)
        setV(to * (1 - Math.pow(1 - p, 3)))
        if (p < 1) raf = requestAnimationFrame(tick)
      }
      setV(0)
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to])
  return (
    <span ref={ref} className="num">
      {prefix}
      {v.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  )
}

function Phone({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`lp-phone ${className}`}>
      <img src={src} alt={alt} loading="lazy" width={390} height={844} />
    </div>
  )
}

// Velocímetro animado (ilustração do hero e do fim da página)
function GaugeArt({ className = '' }: { className?: string }) {
  return (
    <svg className={`lp-gauge ${className}`} viewBox="0 0 400 260" aria-hidden="true">
      <defs>
        <linearGradient id="lpArc" x1="0" x2="1">
          <stop offset="0" stopColor="#6a84ff" />
          <stop offset="0.6" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffb224" />
        </linearGradient>
      </defs>
      <path d="M40 230 A160 160 0 0 1 360 230" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="26" strokeLinecap="round" />
      <path className="lp-gauge-arc" d="M40 230 A160 160 0 0 1 360 230" fill="none" stroke="url(#lpArc)" strokeWidth="26" strokeLinecap="round" pathLength={100} />
      {Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI - (i / 10) * Math.PI
        const x1 = 200 + Math.cos(a) * 128
        const y1 = 230 - Math.sin(a) * 128
        const x2 = 200 + Math.cos(a) * (i % 5 === 0 ? 108 : 116)
        const y2 = 230 - Math.sin(a) * (i % 5 === 0 ? 108 : 116)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.45)" strokeWidth={i % 5 === 0 ? 4 : 2} strokeLinecap="round" />
      })}
      <g className="lp-needle">
        <line x1="200" y1="230" x2="200" y2="96" stroke="#ffb224" strokeWidth="10" strokeLinecap="round" />
      </g>
      <circle cx="200" cy="230" r="20" fill="#fff" />
    </svg>
  )
}

export function Landing({ go }: { go: Go }) {
  useReveal()
  const [screen, setScreen] = useState(0)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const signup = () => go('/cadastro')
  const login = () => go('/entrar')

  // Telas do app trocando sozinhas no celular de demonstração
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setScreen((s) => (s + 1) % SCREENS.length), 4200)
    return () => clearInterval(t)
  }, [])

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="lp">
      {/* ---------- Topo ---------- */}
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <a className="lp-logo" href="/" onClick={(e) => (e.preventDefault(), window.scrollTo({ top: 0, behavior: 'smooth' }))}>
            <img src="/icon.svg" alt="" width={34} height={34} />
            <span>
              auto<b>bil</b>
            </span>
          </a>
          <nav className="lp-links" aria-label="Seções">
            <button onClick={() => scrollTo('recursos')}>Recursos</button>
            <button onClick={() => scrollTo('por-dentro')}>O app por dentro</button>
            <button onClick={() => scrollTo('planos')}>Planos</button>
            <button onClick={() => scrollTo('duvidas')}>Dúvidas</button>
          </nav>
          <div className="lp-nav-cta">
            <button className="lp-btn lp-btn-ghost" onClick={login}>
              Entrar
            </button>
            <button className="lp-btn lp-btn-primary lp-hide-sm" onClick={signup}>
              Crie sua conta grátis
            </button>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="lp-hero">
        <div className="lp-hero-bg" aria-hidden="true">
          <span className="lp-orb lp-orb-1" />
          <span className="lp-orb lp-orb-2" />
          <div className="lp-road">
            <span />
          </div>
        </div>
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow">
              <Fuel size={14} /> O app de gastos do carro
            </span>
            <h1>
              Saiba quanto seu carro <em>custa de verdade.</em>
            </h1>
            <p className="lp-lead">
              Abastecimentos, manutenções, viagens e o acerto entre motoristas num só app. Tão simples quanto anotar no posto, e com as contas
              feitas para você.
            </p>
            <div className="lp-hero-cta">
              <button className="lp-btn lp-btn-amber lp-btn-lg" onClick={signup}>
                Crie sua conta grátis <ArrowRight size={18} />
              </button>
              <button className="lp-btn lp-btn-glass lp-btn-lg" onClick={() => scrollTo('por-dentro')}>
                Ver o app por dentro
              </button>
            </div>
            <ul className="lp-trust">
              <li>
                <Check size={15} /> Sem cartão de crédito
              </li>
              <li>
                <Check size={15} /> Plano grátis para sempre
              </li>
              <li>
                <Check size={15} /> Celular e computador
              </li>
            </ul>
          </div>

          <div className="lp-hero-visual">
            <GaugeArt className="lp-hero-gauge" />
            <Phone src="/landing/inicio.webp" alt="Tela inicial do Autobil com gastos do mês, consumo e hodômetro" className="lp-hero-phone" />
            <div className="lp-float lp-float-1">
              <span className="lp-float-icon k-fuel">
                <Gauge size={18} />
              </span>
              <div>
                <small>Consumo médio</small>
                <strong>11,4 km/l</strong>
              </div>
            </div>
            <div className="lp-float lp-float-2">
              <span className="lp-float-icon k-amber">
                <BellRing size={18} />
              </span>
              <div>
                <small>Troca de óleo</small>
                <strong>faltam 450 km</strong>
              </div>
            </div>
            <div className="lp-float lp-float-3">
              <span className="lp-float-icon k-service">
                <HandCoins size={18} />
              </span>
              <div>
                <small>Marina pagou o pedágio</small>
                <strong>R$ 86,40</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Números ---------- */}
      <section className="lp-strip">
        <div className="lp-wrap lp-strip-grid">
          <div className="reveal">
            <strong>
              <CountUp to={3} />
            </strong>
            <span>toques para lançar um abastecimento</span>
          </div>
          <div className="reveal">
            <strong>
              <CountUp to={8} />
            </strong>
            <span>tipos de combustível, do S10 ao Arla</span>
          </div>
          <div className="reveal">
            <strong>
              <CountUp to={100} suffix="%" />
            </strong>
            <span>funcional mesmo sem internet</span>
          </div>
          <div className="reveal">
            <strong>∞</strong>
            <span>lançamentos, até no plano grátis</span>
          </div>
        </div>
      </section>

      {/* ---------- Benefícios ---------- */}
      <section className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">Por que usar</span>
            <h2>Você sabe quanto gastou com o carro este ano?</h2>
            <p>A maioria das pessoas não sabe. Combustível, revisão, IPVA, pedágio, pneu: são dezenas de gastos pequenos que, somados, pesam no bolso.</p>
          </div>
          <div className="lp-benefits">
            <article className="lp-benefit reveal">
              <div className="lp-illus lp-illus-money" aria-hidden="true">
                <span className="lp-coin" />
                <span className="lp-coin" />
                <span className="lp-coin" />
                <span className="lp-bar" />
                <span className="lp-bar" />
                <span className="lp-bar" />
              </div>
              <h3>Economize no que importa</h3>
              <p>Veja o custo real por km, compare o consumo com etanol e gasolina e descubra onde o dinheiro está indo.</p>
            </article>
            <article className="lp-benefit reveal">
              <div className="lp-illus lp-illus-bell" aria-hidden="true">
                <BellRing size={46} />
                <span className="lp-ring" />
                <span className="lp-ring lp-ring-2" />
              </div>
              <h3>Nunca mais esqueça a revisão</h3>
              <p>Lembretes por km ou por data para óleo, pneus, revisão e licenciamento. Manutenção em dia é carro durando mais.</p>
            </article>
            <article className="lp-benefit reveal">
              <div className="lp-illus lp-illus-split" aria-hidden="true">
                <span className="lp-avatar">LF</span>
                <span className="lp-flow" />
                <span className="lp-avatar lp-avatar-2">MA</span>
              </div>
              <h3>Divida sem briga</h3>
              <p>Carro da família, viagem com amigos, motorhome: cada um lança o seu e o Autobil diz quem deve quanto.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- O app por dentro ---------- */}
      <section className="lp-section lp-inside" id="por-dentro">
        <div className="lp-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">O app por dentro</span>
            <h2>Bonito, rápido e feito para usar no posto</h2>
            <p>Telas reais do Autobil. Toque em cada recurso para ver.</p>
          </div>
          <div className="lp-inside-grid">
            <div className="lp-inside-phone reveal">
              <div className="lp-phone lp-phone-stack">
                {SCREENS.map((s, i) => (
                  <img key={s.img} src={s.img} alt={s.title} className={i === screen ? 'on' : ''} loading={i === 0 ? 'eager' : 'lazy'} width={390} height={844} />
                ))}
              </div>
              <div className="lp-dots" role="tablist" aria-label="Telas do app">
                {SCREENS.map((s, i) => (
                  <button key={s.img} role="tab" aria-selected={i === screen} aria-label={s.title} onClick={() => setScreen(i)} />
                ))}
              </div>
            </div>
            <div className="lp-inside-list">
              {SCREENS.map((s, i) => (
                <button key={s.img} className={`lp-inside-item reveal${i === screen ? ' on' : ''}`} onClick={() => setScreen(i)}>
                  <span className="lp-inside-num num">{String(i + 1).padStart(2, '0')}</span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.text}</small>
                  </span>
                  <span className="lp-inside-progress" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Recursos ---------- */}
      <section className="lp-section" id="recursos">
        <div className="lp-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">Recursos</span>
            <h2>Tudo o que o seu carro pede, nada que atrapalhe</h2>
          </div>
          <div className="lp-features">
            {FEATURES.map((f) => (
              <article key={f.title} className="lp-feature reveal">
                <span className="lp-feature-icon">
                  <f.icon size={22} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Como funciona ---------- */}
      <section className="lp-section lp-steps-section">
        <div className="lp-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">Como funciona</span>
            <h2>Em 1 minuto você está usando</h2>
          </div>
          <ol className="lp-steps">
            <li className="reveal">
              <span className="lp-step-n">1</span>
              <Smartphone size={26} />
              <h3>Crie sua conta grátis</h3>
              <p>Só nome, e-mail e senha. Sem cartão.</p>
            </li>
            <li className="reveal">
              <span className="lp-step-n">2</span>
              <Gauge size={26} />
              <h3>Cadastre o carro</h3>
              <p>Apelido, placa e o km atual. Pronto.</p>
            </li>
            <li className="reveal">
              <span className="lp-step-n">3</span>
              <Fuel size={26} />
              <h3>Lance no posto</h3>
              <p>Dois campos e o resto o Autobil calcula.</p>
            </li>
          </ol>
          <div className="lp-for reveal">
            <span>Feito para:</span>
            {['Família', 'Motorista de aplicativo', 'Motorhome e viagens', 'Moto', 'Pequenas frotas', 'Carro dividido'].map((t) => (
              <em key={t}>{t}</em>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Planos ---------- */}
      <section className="lp-section lp-pricing" id="planos">
        <div className="lp-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">Planos</span>
            <h2>Comece grátis. Evolua quando quiser.</h2>
            <p>Sem fidelidade. Cancele quando quiser e seus dados continuam com você.</p>
          </div>
          <div className="lp-plans">
            <article className="lp-plan reveal">
              <h3>Gratuito</h3>
              <p className="lp-plan-desc">Para começar a controlar 1 veículo.</p>
              <div className="lp-plan-price">
                <strong>R$ 0</strong>
                <span>para sempre</span>
              </div>
              <button className="lp-btn lp-btn-outline lp-btn-block" onClick={signup}>
                Crie sua conta grátis
              </button>
              <ul>
                <li className="ok">1 veículo</li>
                <li className="ok">Lançamentos ilimitados</li>
                <li className="ok">Consumo e custo por km</li>
                <li className="ok">Até 3 lembretes</li>
                <li className="ok">Relatórios dos últimos 3 meses</li>
                <li className="ok">Funciona sem internet</li>
                <li className="no">Motoristas, viagens e acerto</li>
                <li className="no">Exportar Excel e PDF</li>
              </ul>
            </article>

            <article className="lp-plan reveal">
              <h3>Mensal</h3>
              <p className="lp-plan-desc">Tudo liberado, pagando mês a mês.</p>
              <div className="lp-plan-price">
                <strong>{brl(PRICES.monthly)}</strong>
                <span>por mês</span>
              </div>
              <button className="lp-btn lp-btn-primary lp-btn-block" onClick={signup}>
                Crie sua conta grátis
              </button>
              <ul>
                <li className="ok">Veículos ilimitados</li>
                <li className="ok">Motoristas ilimitados</li>
                <li className="ok">Viagens e acerto de contas</li>
                <li className="ok">Relatórios de qualquer período</li>
                <li className="ok">Exportar Excel e PDF</li>
                <li className="ok">Lembretes ilimitados</li>
                <li className="ok">Tudo do Gratuito</li>
              </ul>
            </article>

            <article className="lp-plan lp-plan-best reveal">
              <span className="lp-plan-badge">
                <Crown size={14} /> Economize {YEARLY_SAVING}%
              </span>
              <h3>Anual</h3>
              <p className="lp-plan-desc">Tudo liberado pelo menor preço.</p>
              <div className="lp-plan-price">
                <strong>{brl(PRICES.yearly)}</strong>
                <span>por ano</span>
              </div>
              <p className="lp-plan-equiv">
                Sai por <b>{brl(YEARLY_PER_MONTH)}/mês</b> · <s>{brl(PRICES.monthly * 12)}</s>
              </p>
              <button className="lp-btn lp-btn-amber lp-btn-block" onClick={signup}>
                Crie sua conta grátis
              </button>
              <ul>
                <li className="ok">Tudo do plano Mensal</li>
                <li className="ok">12 meses pelo preço de 5</li>
                <li className="ok">Veículos e motoristas ilimitados</li>
                <li className="ok">Viagens e acerto de contas</li>
                <li className="ok">Exportar Excel e PDF</li>
              </ul>
            </article>
          </div>

          <div className="lp-compare reveal">
            <table>
              <thead>
                <tr>
                  <th>Comparar planos</th>
                  <th>Gratuito</th>
                  <th>Mensal e Anual</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_FEATURES.map((f) => (
                  <tr key={f.label}>
                    <td>{f.label}</td>
                    {[f.free, f.paid].map((v, i) => (
                      <td key={i}>
                        {v === true ? <Check size={18} className="lp-yes" aria-label="Sim" /> : v === false ? <X size={18} className="lp-no" aria-label="Não" /> : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------- Dúvidas ---------- */}
      <section className="lp-section" id="duvidas">
        <div className="lp-wrap lp-faq-wrap">
          <div className="lp-head reveal">
            <span className="lp-kicker">Dúvidas</span>
            <h2>Perguntas frequentes</h2>
          </div>
          <div className="lp-faq">
            {FAQ.map((f, i) => (
              <div key={f.q} className={`lp-faq-item reveal${openFaq === i ? ' open' : ''}`}>
                <button aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  {f.q}
                  <ChevronDown size={20} />
                </button>
                <div className="lp-faq-a">
                  <p>{f.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Chamada final ---------- */}
      <section className="lp-final">
        <div className="lp-wrap lp-final-inner reveal">
          <GaugeArt className="lp-final-gauge" />
          <h2>Seu carro, suas contas, no automático.</h2>
          <p>Crie sua conta em 1 minuto e lance o primeiro abastecimento hoje.</p>
          <button className="lp-btn lp-btn-amber lp-btn-lg" onClick={signup}>
            Crie sua conta grátis <ArrowRight size={18} />
          </button>
          <span className="lp-final-note">Sem cartão de crédito · Cancele quando quiser</span>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <div className="lp-logo">
            <img src="/icon.svg" alt="" width={28} height={28} />
            <span>
              auto<b>bil</b>
            </span>
          </div>
          <p>As contas do seu carro, no automático.</p>
          <div className="lp-footer-links">
            <button onClick={signup}>Criar conta</button>
            <button onClick={login}>Entrar</button>
            <span>oi@autobil.online</span>
          </div>
          <small>© {new Date().getFullYear()} Autobil</small>
        </div>
      </footer>

      {/* Botão fixo no celular */}
      <div className="lp-sticky-cta">
        <button className="lp-btn lp-btn-amber lp-btn-block" onClick={signup}>
          Crie sua conta grátis <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}

