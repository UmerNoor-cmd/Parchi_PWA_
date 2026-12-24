"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatDealPrice, splitDealItems } from "@/lib/offer-discount"

interface DealFieldsProps {
  title?: string
  price?: number
  items?: string
  onPriceChange: (price: number) => void
  onItemsChange: (items: string) => void
}

/** Inputs for a bundle deal, with a preview of the card students see in the app. */
export function DealFields({ title, price, items, onPriceChange, onItemsChange }: DealFieldsProps) {
  const itemList = splitDealItems(items)

  return (
    <div className="col-span-2 grid gap-4 sm:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="deal-items">What&apos;s included *</Label>
          <Textarea
            id="deal-items"
            rows={4}
            placeholder={"1 MyBox Pizza\n1 Side\n1 Drink"}
            value={items || ""}
            onChange={(e) => onItemsChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">One item per line. Leave the price out.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="deal-price">Deal Price (PKR) *</Label>
          <Input
            id="deal-price"
            type="number"
            min={1}
            placeholder="e.g. 750"
            value={price || ""}
            onChange={(e) => onPriceChange(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium leading-none">Preview in the app</p>
        <div className="rounded-xl bg-[#0069db] p-5 text-white">
          <p className="break-words text-lg font-bold leading-snug">{title || "Offer title"}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {(itemList.length ? itemList : ["Included items"]).map((item, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden>•</span>
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-2xl font-extrabold">{formatDealPrice(price)}</p>
        </div>
      </div>
    </div>
  )
}
