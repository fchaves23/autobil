// Planos do Autobil: preços, o que cada um libera e os textos do paywall.
// Para mudar preço ou limite, mude aqui (e no supabase/migrations/006_planos.sql).

export type PlanId = 'free' | 'monthly' | 'yearly' | 'founder'

export interface MyPlan {
  plan: PlanId
  premium: boolean
  period_end: string | null
}

export const FREE_LIMITS = {
  vehicles: 1,
  reminders: 3,
  reportMonths: 3,
}

export const PRICES = {
  monthly: 19.9,
  yearly: 99,
}

// Quanto o anual economiza em relação a 12 mensalidades
export const YEARLY_SAVING = Math.round((1 - PRICES.yearly / (PRICES.monthly * 12)) * 100)
export const YEARLY_PER_MONTH = PRICES.yearly / 12

export const PLAN_LABEL: Record<PlanId, string> = {
  free: 'Gratuito',
  monthly: 'Mensal',
  yearly: 'Anual',
  founder: 'Fundador',
}

// Linhas da comparação entre planos (landing page e paywall)
export const PLAN_FEATURES: { label: string; free: string | boolean; paid: string | boolean }[] = [
  { label: 'Abastecimentos, despesas e serviços', free: 'Ilimitados', paid: 'Ilimitados' },
  { label: 'Consumo real (km/l) e custo por km', free: true, paid: true },
  { label: 'Funciona sem internet', free: true, paid: true },
  { label: 'Veículos', free: '1 veículo', paid: 'Ilimitados' },
  { label: 'Motoristas no mesmo carro', free: false, paid: 'Ilimitados' },
  { label: 'Lembretes de manutenção', free: 'Até 3', paid: 'Ilimitados' },
  { label: 'Relatórios', free: 'Últimos 3 meses', paid: 'Qualquer período' },
  { label: 'Exportar Excel e PDF', free: false, paid: true },
  { label: 'Viagens com relatório próprio', free: false, paid: true },
  { label: 'Acerto de contas entre motoristas', free: false, paid: true },
]

export type PaywallReason = 'veiculos' | 'motoristas' | 'lembretes' | 'viagens' | 'acerto' | 'relatorios' | 'exportar' | 'geral'

export const PAYWALL_COPY: Record<PaywallReason, { title: string; text: string }> = {
  veiculos: { title: 'Mais de um veículo é do plano completo', text: 'No Gratuito você controla 1 veículo. Assine para cadastrar quantos quiser: carro, moto, motorhome, o carro da família.' },
  motoristas: {
    title: 'Divida o carro com outros motoristas',
    text: 'No plano completo cada motorista lança os próprios abastecimentos e gastos, e todo mundo vê os números do carro.',
  },
  lembretes: { title: 'Lembretes ilimitados', text: `No Gratuito são até ${FREE_LIMITS.reminders} lembretes por carro. Assine para não esquecer nenhuma manutenção.` },
  viagens: { title: 'Viagens com relatório próprio', text: 'Separe os gastos de cada viagem: gasto total, km rodados, consumo e custo por km de cada uma.' },
  acerto: { title: 'Acerto de contas sem planilha', text: 'Veja quem pagou o quê e quanto cada um deve, e registre os pagamentos entre motoristas.' },
  relatorios: { title: 'Relatórios de qualquer período', text: `No Gratuito você vê os últimos ${FREE_LIMITS.reportMonths} meses. Assine para ver o ano todo, datas personalizadas e comparar períodos.` },
  exportar: { title: 'Exporte em Excel e PDF', text: 'Leve seus relatórios para o contador, para a empresa ou para a planilha, já formatados.' },
  geral: { title: 'Desbloqueie o Autobil completo', text: 'Veículos e motoristas ilimitados, viagens, acerto de contas, relatórios completos e exportação.' },
}

// Mensagem do banco quando um limite do plano é atingido: "LIMITE_PLANO:veiculos"
export function limitReason(message: string): PaywallReason | null {
  const m = /LIMITE_PLANO:(\w+)/.exec(message)
  return m ? ((m[1] in PAYWALL_COPY ? m[1] : 'geral') as PaywallReason) : null
}

export const PAYWALL_EVENT = 'autobil:paywall'
export const openPaywall = (reason: PaywallReason) => window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: reason }))

// Onde a pessoa conclui a assinatura. Enquanto o pagamento online não estiver
// ligado (Asaas / Mercado Pago), fica vazio e o paywall mostra o contato abaixo.
export const CHECKOUT_URL: Record<'monthly' | 'yearly', string> = { monthly: '', yearly: '' }
export const SALES_CONTACT = { whatsapp: '', email: 'oi@autobil.online' }
