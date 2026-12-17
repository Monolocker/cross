import { ArrowUpRight, ChevronRight, LoaderCircle, X } from 'lucide-react'
import { Dialog as Primitive } from 'radix-ui'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { safeIcon } from '../../features/wallet/eip1193'
import type { WalletState } from '../../features/wallet/useWallet'
import { walletOptions } from './walletOptions'

const row = 'h-14 w-full justify-start gap-3 rounded-panel bg-raised px-4 text-fg hover:border-primary-line'

export default function WalletPicker({ wallet }: { wallet: WalletState }) {
  const [selected, setSelected] = useState<string | null>(null)
  const choices = walletOptions(wallet.wallets)
  const pending = wallet.status === 'connecting'
  const installed = choices.some((item) => item.provider)

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) return
        // Ignore an extension response that arrives after the user cancels.
        if (pending || wallet.error) wallet.disconnect()
        setSelected(null)
      }}
    >
      <Primitive.Trigger asChild>
        <Button variant="primary">Connect wallet</Button>
      </Primitive.Trigger>
      <DialogContent
        className="w-[min(400px,calc(100vw-32px))] gap-5 p-5"
        onCloseAutoFocus={(event) => {
          // A successful connection replaces the trigger with the account menu.
          const account = document.querySelector<HTMLButtonElement>('[data-wallet-account]')
          if (!account) return
          event.preventDefault()
          account.focus({ preventScroll: true })
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <DialogTitle>Connect wallet</DialogTitle>
          <Primitive.Close asChild>
            <Button size="icon-sm" variant="ghost" aria-label="Close wallet picker">
              <X aria-hidden="true" />
            </Button>
          </Primitive.Close>
        </div>
        <div className="flex flex-col gap-2">
          {choices.map(({ rdns, name, url, provider }) => {
            const waiting = pending && selected === rdns
            const icon = provider && safeIcon(provider.icon)
            const label = (
              <>
                <img width={28} height={28} className="size-7 shrink-0" alt="" src={icon || `/wallets/${rdns}.svg`} />
                {name}
              </>
            )
            if (!provider) {
              return (
                <Button asChild key={rdns} className={row}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Get ${name} (opens in a new tab)`}>
                    {label}
                    <span className="ml-auto inline-flex items-center gap-1 text-sm text-fg-3">
                      Get wallet <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </span>
                  </a>
                </Button>
              )
            }
            return (
              <Button
                key={rdns}
                aria-label={`Connect ${name}`}
                aria-disabled={pending}
                className={row}
                onClick={() => {
                  if (pending) return
                  setSelected(rdns)
                  wallet.connect(provider.uuid)
                }}
              >
                {label}
                {waiting ? (
                  <LoaderCircle aria-hidden="true" className="ml-auto animate-spin text-primary-text motion-reduce:animate-none" />
                ) : (
                  <ChevronRight className="ml-auto text-fg-3" aria-hidden="true" />
                )}
              </Button>
            )
          })}
        </div>
        {wallet.error && <Callout role="alert" variant="error">{wallet.error}</Callout>}
        <DialogDescription aria-live="polite" className="text-sm text-pretty">
          {pending
            ? `Approve the connection in ${choices.find((item) => item.rdns === selected)?.name ?? 'your wallet'}.`
            : installed
              ? 'Connecting shares your public address. Trading requires a separate approval.'
              : 'Install or unlock a browser extension, then reload Cross to connect.'}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
