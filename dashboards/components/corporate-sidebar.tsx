"use client"

import { useState } from "react"
import { LayoutDashboard, Ticket, Store, BarChart3, LogOut, Loader2, User, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"

import { DASHBOARD_COLORS } from "@/lib/colors"

interface CorporateSidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
  onLogout: () => void
  /** Show the Cashier Codes tab (merchant on the Cashier Code method). */
  showCashierCodes?: boolean
}

export function CorporateSidebarContent({ activeTab, onTabChange, onLogout, showCashierCodes }: CorporateSidebarProps) {
  const colors = DASHBOARD_COLORS("corporate")
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await onLogout()
    } finally {
      setIsLoggingOut(false)
    }
  }
  const menuItems = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      id: "offers",
      label: "Manage Offers",
      icon: Ticket,
    },
    {
      id: "branches",
      label: "Branches",
      icon: Store,
    },
    {
      id: "reports",
      label: "Reports",
      icon: BarChart3,
    },
    ...(showCashierCodes
      ? [{ id: "cashier-codes", label: "Cashier Codes", icon: KeyRound }]
      : []),
    {
      id: "profile",
      label: "Profile",
      icon: User,
    },
  ]

  return (
    <div className="flex flex-col h-full bg-white text-foreground">
      <div className="p-6 border-b border-border">
        <img src="/ParchiFullTextNewBlue.svg" alt="Parchi" className="h-8 w-auto mb-2" />
        <p className="text-xs text-muted-foreground mt-1">Corporate Dashboard</p>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-left ${activeTab === item.id ? "bg-primary text-white" : "text-foreground hover:bg-muted"
                }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border mt-auto">
        <Button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full gap-2 text-white hover:opacity-90 transition-opacity"
          style={{ backgroundColor: colors.primary }}
        >
          {isLoggingOut ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Logging out...
            </>
          ) : (
            <>
              <LogOut className="w-4 h-4" />
              Logout
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

export function CorporateSidebar(props: CorporateSidebarProps) {
  return (
    <aside className="hidden md:flex sticky top-0 w-64 h-screen border-r border-border flex-col overflow-y-auto bg-white">
      <CorporateSidebarContent {...props} />
    </aside>
  )
}
