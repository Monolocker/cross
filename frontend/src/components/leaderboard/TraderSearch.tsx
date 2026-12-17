import { ArrowRight, Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { readTraderLocation } from '../../features/trader/url'

// Open the same dashboard as a row link. The current ranking only
// contains the first 100 traders, so it cannot validate an address.
export default function TraderSearch({ onSelectTrader }: { onSelectTrader: (address: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [invalid, setInvalid] = useState(false)
  const [address, setAddress] = useState('')

  return (
    <form
      role="search"
      aria-label="Trader lookup"
      className="w-full min-w-0"
      onSubmit={(event) => {
        event.preventDefault()
        const params = new URLSearchParams({ trader: address.trim().toLowerCase() })
        const trader = readTraderLocation(params.toString())
        if (!trader) {
          setInvalid(true)
          input.current?.focus()
          return
        }
        onSelectTrader(trader.address)
      }}
    >
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-2 left-2 size-4 text-fg-3" />
        <Input
          ref={input}
          type="search"
          placeholder="Search trader address"
          aria-label="Search trader address"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          aria-invalid={invalid}
          aria-describedby={invalid ? 'trader-address-error' : undefined}
          className="pr-9 pl-8 font-mono text-sm placeholder:font-sans placeholder:text-base"
          value={address}
          onChange={(event) => {
            setAddress(event.target.value)
            setInvalid(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setAddress('')
              setInvalid(false)
            }
          }}
        />
        <Button
          type="submit"
          aria-label="Open trader dashboard"
          title="Open trader dashboard"
          size="icon-sm"
          variant="ghost"
          disabled={!address.trim()}
          className="absolute top-1 right-1 text-primary-text focus-visible:-outline-offset-2"
        >
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      {invalid && (
        <p id="trader-address-error" role="alert" className="mt-1 text-sm text-down-text">
          Enter 0x followed by 40 hexadecimal characters.
        </p>
      )}
    </form>
  )
}
