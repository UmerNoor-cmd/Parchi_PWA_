import type { CreateOfferRequest } from "@/lib/api-client"

type OfferDiscount = {
  discountType: string
  discountValue: number
  additionalItem?: string | null
}

/**
 * A "deal" is a bundle at a set price. discountValue is the price the student
 * pays and additionalItem lists what's included, one item per line.
 */
export function splitDealItems(additionalItem?: string | null): string[] {
  return (additionalItem ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export const formatDealPrice = (price?: number) => `PKR ${Number(price || 0).toLocaleString("en-US")}`

/** Short label for an offer's reward: "20% off", "Rs. 500 off", the item, or the deal. */
export function formatOfferDiscount(offer: OfferDiscount): string {
  switch (offer.discountType) {
    case "percentage":
      return `${offer.discountValue}% off`
    case "item":
      return offer.additionalItem || "Free item"
    case "deal": {
      const items = splitDealItems(offer.additionalItem)
      const price = formatDealPrice(offer.discountValue)
      return items.length ? `${items.join(" + ")} for ${price}` : price
    }
    default:
      return `Rs. ${offer.discountValue} off`
  }
}

/** Returns the problem to show the user, or null when the reward is filled in. */
export function getOfferRewardError(form: Partial<CreateOfferRequest>): string | null {
  const hasValue = Number(form.discountValue) > 0
  if (form.discountType === "item") {
    return form.additionalItem?.trim() ? null : "Please fill in the free item"
  }
  if (form.discountType === "deal") {
    return hasValue && splitDealItems(form.additionalItem).length > 0
      ? null
      : "Please fill in the deal price and at least one included item"
  }
  return hasValue ? null : "Please enter a discount value"
}

/**
 * Form changes for switching discount type. The old value never carries over
 * (20% is not PKR 20). Deals used to be typed as one free-item sentence, so
 * "1 Pizza + 1 Drink in PKR 750" is split into items and a price.
 */
export function changeDiscountType(
  form: Partial<CreateOfferRequest>,
  discountType: CreateOfferRequest["discountType"],
): Partial<CreateOfferRequest> {
  const next = { ...form, discountType, discountValue: 0, additionalItem: undefined, maxDiscountAmount: undefined }

  if (discountType === "deal" && form.discountType === "item" && form.additionalItem) {
    const match = form.additionalItem.match(/^(.*?)\s*(?:\b(?:in|for|at|@)\s*)?(?:PKR|Rs\.?)\s*([\d,]+)\s*$/i)
    return {
      ...next,
      additionalItem: (match ? match[1] : form.additionalItem).split("+").map((s) => s.trim()).filter(Boolean).join("\n"),
      discountValue: match ? Number(match[2].replace(/,/g, "")) : 0,
    }
  }
  return next
}
