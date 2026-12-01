'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Landmark, RefreshCw, Wallet } from 'lucide-react'
import { NexButton, NexCard } from '@/components/ui/design-system'
import { useToast } from '@/context/toast-context'
import { ApiClientError, walletApi } from '@/lib/api'
import type { CustomerWalletData } from '@/lib/types'

interface NexCheckWalletCardProps {
  initialWallet?: CustomerWalletData | null
  compact?: boolean
}

export function NexCheckWalletCard({
  initialWallet = null,
  compact = false,
}: NexCheckWalletCardProps) {
  const toast = useToast()
  const [wallet, setWallet] = useState<CustomerWalletData | null>(initialWallet)
  const [loading, setLoading] = useState(!initialWallet)
  const [refreshing, setRefreshing] = useState(false)
  const [copiedAcct, setCopiedAcct] = useState<string | null>(null)

  const loadWallet = useCallback(async () => {
    setLoading(true)
    try {
      const data = await walletApi.getMyWallet()
      setWallet(data)
    } catch {
      // Non-blocking on overview screens
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!initialWallet) {
      void loadWallet()
    }
  }, [initialWallet, loadWallet])

  async function handleRefreshProvision() {
    setRefreshing(true)
    try {
      const updated = await walletApi.provisionWallet()
      setWallet(updated)
      if (updated.status === 'ACTIVE') {
        toast.success('Your NexCheck wallet account is active.', 'Wallet Ready')
      } else {
        toast.info(
          updated.statusReason || 'Wallet status refreshed. Dedicated account activation is pending.',
          'Wallet Status'
        )
      }
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to refresh wallet status.')
    } finally {
      setRefreshing(false)
    }
  }

  async function copyAccount(acct: string) {
    try {
      await navigator.clipboard.writeText(acct)
      setCopiedAcct(acct)
      toast.success('Wallet account number copied to clipboard.')
      setTimeout(() => setCopiedAcct(null), 2000)
    } catch {
      toast.warning('Copy the account number manually.')
    }
  }

  if (loading) {
    return (
      <NexCard title="NexCheck Wallet" subtitle="Dedicated NGN funding & settlement account">
        <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
      </NexCard>
    )
  }

  if (!wallet) return null

  const formattedBalance = new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: wallet.currencyCode || 'NGN',
  }).format(wallet.availableBalance)

  return (
    <NexCard
      title="NexCheck Wallet"
      subtitle="Dedicated NGN virtual account provisioned automatically for your NexCheck account."
      action={
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              wallet.status === 'ACTIVE'
                ? 'border-[#00B16A]/25 bg-[#00B16A]/10 text-[#008751]'
                : wallet.status === 'SUSPENDED'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {wallet.status === 'ACTIVE'
              ? 'Active'
              : wallet.status === 'SUSPENDED'
                ? 'Suspended'
                : 'Activation Pending'}
          </span>
          {wallet.status !== 'ACTIVE' && (
            <NexButton
              type="button"
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              loading={refreshing}
              onClick={() => void handleRefreshProvision()}
            >
              Activate
            </NexButton>
          )}
        </div>
      }
    >
      <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        <div className="rounded-lg border border-slate-200 bg-[#031E49] p-3.5 text-white">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
            <span>Available Balance</span>
            <Wallet className="h-3.5 w-3.5 text-[#00B16A]" />
          </div>
          <div className="mt-1.5 text-xl font-bold tracking-tight">{formattedBalance}</div>
          <div className="mt-1 font-mono text-[10px] text-slate-300">
            Ref: {wallet.accountReference}
          </div>
        </div>

        <div
          className={`rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 ${
            compact ? '' : 'sm:col-span-2'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Landmark className="h-3.5 w-3.5 text-[#031E49]" />
            Dedicated Bank Account
          </div>
          {wallet.status === 'ACTIVE' && wallet.accountNumber ? (
            <div className="mt-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-base font-bold text-[#031E49]">
                    {wallet.accountNumber}
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    {wallet.bankName} · {wallet.accountName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void copyAccount(wallet.accountNumber!)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#031E49] transition hover:bg-slate-50"
                >
                  {copiedAcct === wallet.accountNumber ? (
                    <>
                      <Check className="h-3 w-3 text-[#00B16A]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              {wallet.accounts.length > 1 && (
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                  {wallet.accounts.slice(1).map((acct) => (
                    <span
                      key={`${acct.bankCode}-${acct.accountNumber}`}
                      className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono border border-slate-200"
                    >
                      {acct.bankName}: <strong>{acct.accountNumber}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-2">
              <div className="text-xs font-semibold text-[#031E49]">{wallet.accountName}</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                {wallet.statusReason ||
                  'Your dedicated virtual account is reserved and will display your account number as soon as bank settlement activates.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </NexCard>
  )
}
