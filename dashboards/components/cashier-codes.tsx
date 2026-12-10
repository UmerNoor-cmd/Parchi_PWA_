"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { KeyRound, Loader2, RefreshCw, Search } from "lucide-react"
import {
  getCashierCodes,
  getCorporateMerchants,
  getMerchantBranches,
  CashierCodeEntry,
  CashierCodesResponse,
} from "@/lib/api-client"

type Scope = "branch" | "merchant" | "admin"

interface CashierCodesProps {
  /** branch: own branch only; merchant: own branches; admin: any merchant. */
  scope: Scope
  /** Required for the merchant scope (to list its branches). */
  merchantId?: string
  primaryColor?: string
}

const ALL = "all"
const PAGE_SIZE = 50

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** Start/end of a yyyy-mm-dd date in the browser's timezone, as ISO strings. */
function dayBoundsIso(date: string, end: boolean) {
  const d = new Date(`${date}T00:00:00`)
  if (end) d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

export function CashierCodes({ scope, merchantId, primaryColor = "#0069db" }: CashierCodesProps) {
  const [code, setCode] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [selectedMerchant, setSelectedMerchant] = useState<string>(ALL)
  const [selectedBranch, setSelectedBranch] = useState<string>(ALL)
  const [merchants, setMerchants] = useState<{ id: string; name: string }[]>([])
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([])
  const [page, setPage] = useState(1)
  const [data, setData] = useState<CashierCodesResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Admin: merchants on the Cashier Code method.
  useEffect(() => {
    if (scope !== "admin") return
    getCorporateMerchants()
      .then((res) =>
        setMerchants(
          (res.data || [])
            .filter((m) => m.redemptionMethod === "cashier_code")
            .map((m) => ({ id: m.id, name: m.businessName })),
        ),
      )
      .catch(() => setMerchants([]))
  }, [scope])

  // Branch list for merchant scope, or for the merchant picked by an admin.
  const branchSourceMerchant = scope === "merchant" ? merchantId : selectedMerchant !== ALL ? selectedMerchant : undefined
  useEffect(() => {
    setSelectedBranch(ALL)
    if (scope === "branch" || !branchSourceMerchant) {
      setBranches([])
      return
    }
    getMerchantBranches(branchSourceMerchant)
      .then((list) =>
        setBranches(
          list.map((b) => {
            const anyB = b as unknown as { branchName?: string; branch_name?: string }
            return { id: b.id, name: anyB.branchName ?? anyB.branch_name ?? b.name }
          }),
        ),
      )
      .catch(() => setBranches([]))
  }, [scope, branchSourceMerchant])

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await getCashierCodes({
        code: code.trim() || undefined,
        merchantId: scope === "admin" && selectedMerchant !== ALL ? selectedMerchant : undefined,
        branchId: scope !== "branch" && selectedBranch !== ALL ? selectedBranch : undefined,
        from: from ? dayBoundsIso(from, false) : undefined,
        to: to ? dayBoundsIso(to, true) : undefined,
        page,
        limit: PAGE_SIZE,
      })
      setData(res)
    } catch (e: any) {
      setError(e?.message || "Failed to load cashier codes")
    } finally {
      setIsLoading(false)
    }
  }, [code, from, to, page, scope, selectedMerchant, selectedBranch])

  // Reload on filter changes (code search is debounced).
  useEffect(() => {
    const t = setTimeout(load, code ? 300 : 0)
    return () => clearTimeout(t)
  }, [load, code])

  const resetPage = () => setPage(1)
  const items: CashierCodeEntry[] = data?.items ?? []
  const showBranchColumn = scope !== "branch"
  const showMerchantColumn = scope === "admin"

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2" style={{ color: primaryColor }}>
              <KeyRound className="w-5 h-5" />
              Cashier Codes
            </CardTitle>
            <CardDescription>
              Codes students read out at the counter. Each code matches one redemption. Search a code to check it.
            </CardDescription>
          </div>
          <Button variant="outline" size="icon" onClick={load} disabled={isLoading} aria-label="Refresh">
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="space-y-1 lg:col-span-2">
            <Label htmlFor="cashier-code-search">Code</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="cashier-code-search"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase())
                  resetPage()
                }}
                placeholder="e.g. K7M2Q"
                maxLength={10}
                className="pl-9 font-mono tracking-widest uppercase"
                autoComplete="off"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cashier-code-from">From</Label>
            <Input id="cashier-code-from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); resetPage() }} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="cashier-code-to">To</Label>
            <Input id="cashier-code-to" type="date" value={to} onChange={(e) => { setTo(e.target.value); resetPage() }} />
          </div>
          {scope === "admin" && (
            <div className="space-y-1">
              <Label>Merchant</Label>
              <Select value={selectedMerchant} onValueChange={(v) => { setSelectedMerchant(v); resetPage() }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All merchants</SelectItem>
                  {merchants.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {scope !== "branch" && branches.length > 0 && (
            <div className="space-y-1">
              <Label>Branch</Label>
              <Select value={selectedBranch} onValueChange={(v) => { setSelectedBranch(v); resetPage() }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All branches</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {data && (
          <p className="text-sm text-muted-foreground">
            {data.pagination.total} code{data.pagination.total === 1 ? "" : "s"}
          </p>
        )}

        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : isLoading && !data ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            {code ? `No redemption with code "${code}".` : "No cashier codes yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Date &amp; time</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Offer</TableHead>
                  {showBranchColumn && <TableHead>Branch</TableHead>}
                  {showMerchantColumn && <TableHead>Merchant</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((r) => (
                  <TableRow key={r.redemptionId}>
                    <TableCell className="font-mono font-bold tracking-widest text-base">{r.code}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(r.createdAt)}</TableCell>
                    <TableCell>
                      <div className="font-medium">{r.student.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{r.student.parchiId}</div>
                    </TableCell>
                    <TableCell>
                      <div>{r.offer?.title ?? "—"}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        {r.offer?.formattedDiscount}
                        {r.isBonusApplied && <Badge variant="secondary" className="text-[10px]">Bonus</Badge>}
                      </div>
                    </TableCell>
                    {showBranchColumn && <TableCell>{r.branch.branchName}</TableCell>}
                    {showMerchantColumn && <TableCell>{r.merchant.businessName}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1 || isLoading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.pagination.totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
