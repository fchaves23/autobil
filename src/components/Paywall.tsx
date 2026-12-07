import { useState } from 'react'
import { Check, Crown, Mail, MessageCircle } from 'lucide-react'
import { brl } from '../lib/format'
import { CHECKOUT_URL, PAYWALL_COPY, PLAN_FEATURES, PRICES, SALES_CONTACT, YEARLY_PER_MONTH, YEARLY_SAVING, type PaywallReason } from '../lib/plans'
import { Sheet } from './ui'

export function Paywall({ reason, isOwner = true, onClose }: { reason: PaywallReason; isOwner?: boolean; onClose: () => void }) {
  const [choice, setChoice] = useState<'yearly' | 'monthly'>('yearly')
  const [showContact, setShowContact] = useState(false)
  const copy = PAYWALL_COPY[reason]
  const paidOnly = PLAN_FEATURES.filter((f) => f.free !== f.paid)

  function subscribe() {
    const url = CHECKOUT_URL[choice]
    if (url) window.location.href = url
    else setShowContact(true)
  }

  const message = `Olá! Quero assinar o Autobil no plano ${choice === 'yearly' ? 'Anual (R$ 99/ano)' : 'Mensal (R$ 19,90/mês)'}.`

  return (
    <Sheet title="" onClose={onClose}>
      <div className="paywall stack">
        <div className="paywall-hero">
          <span className="paywall-crown">
            <Crown size={26} />
          </span>
          <h2>{copy.title}</h2>
          <p>{isOwner ? copy.text : `${copy.text} Peça ao dono do carro para assinar e liberar para todos.`}</p>
        </div>

        <ul className="paywall-list">
          {paidOnly.map((f) => (
            <li key={f.label}>
              <Check size={16} />
              <span>
                {f.label}
                {typeof f.paid === 'string' && <em> · {f.paid.toLowerCase()}</em>}
              </span>
            </li>
          ))}
        </ul>

        <div className="paywall-plans" role="radiogroup" aria-label="Plano">
          <button type="button" role="radio" aria-checked={choice === 'yearly'} className="paywall-plan" onClick={() => setChoice('yearly')}>
            <span className="paywall-tag">Economize {YEARLY_SAVING}%</span>
            <strong>Anual</strong>
            <span className="paywall-price num">{brl(PRICES.yearly)}</span>
            <span className="hint">por ano · {brl(YEARLY_PER_MONTH)}/mês</span>
          </button>
          <button type="button" role="radio" aria-checked={choice === 'monthly'} className="paywall-plan" onClick={() => setChoice('monthly')}>
            <strong>Mensal</strong>
            <span className="paywall-price num">{brl(PRICES.monthly)}</span>
            <span className="hint">por mês</span>
          </button>
        </div>

        {isOwner &&
          (showContact ? (
            <div className="invite-box">
              <span className="label">Falta pouco!</span>
              <p className="hint">O pagamento direto no app está chegando. Para assinar agora, fale com a gente e liberamos na hora:</p>
              <div className="share-actions">
                {SALES_CONTACT.whatsapp && (
                  <a className="btn btn-sm" href={`https://wa.me/${SALES_CONTACT.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={16} /> WhatsApp
                  </a>
                )}
                <a className="btn btn-sm btn-ghost" href={`mailto:${SALES_CONTACT.email}?subject=${encodeURIComponent('Quero assinar o Autobil')}&body=${encodeURIComponent(message)}`}>
                  <Mail size={16} /> {SALES_CONTACT.email}
                </a>
              </div>
            </div>
          ) : (
            <button className="btn btn-block paywall-cta" onClick={subscribe}>
              <Crown size={18} /> Assinar o plano {choice === 'yearly' ? 'Anual' : 'Mensal'}
            </button>
          ))}
        <button type="button" className="link" style={{ alignSelf: 'center', color: 'var(--muted)' }} onClick={onClose}>
          Agora não
        </button>
      </div>
    </Sheet>
  )
}
