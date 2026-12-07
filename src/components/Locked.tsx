import { Crown, Lock } from 'lucide-react'
import { PAYWALL_COPY, type PaywallReason } from '../lib/plans'

// Tela de recurso bloqueado no plano Gratuito
export function Locked({ reason, onUnlock }: { reason: PaywallReason; onUnlock: () => void }) {
  const copy = PAYWALL_COPY[reason]
  return (
    <div className="page">
      <div className="card locked-screen">
        <span className="paywall-crown">
          <Lock size={24} />
        </span>
        <h2>{copy.title}</h2>
        <p>{copy.text}</p>
        <button className="btn" onClick={onUnlock}>
          <Crown size={17} /> Ver planos
        </button>
      </div>
    </div>
  )
}
