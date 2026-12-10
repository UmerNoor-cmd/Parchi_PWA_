"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Building2, MoreHorizontal, AlertCircle, Loader2, RefreshCw, Edit, X, Image as ImageIcon, GripVertical, Key, Copy, Eye, EyeOff, Check } from "lucide-react"
import { TestMerchantAlert } from "./test-merchant-alert"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useMerchants } from "@/hooks/use-merchants"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { updateCorporateMerchant, toggleCorporateMerchant, deleteCorporateMerchant, adminResetPassword, CorporateMerchant, getBrands, setFeaturedBrands, setRestaurantListPin, Brand, FeaturedBrand, RedemptionMethod } from "@/lib/api-client"
import { SupabaseStorageService } from "@/lib/storage"
import { useToast } from "@/hooks/use-toast"
import { PakistaniPhoneInput } from "@/components/pakistani-phone-input"
import { MERCHANT_CATEGORIES, getSubcategoriesForCategory } from "@/lib/merchant-categories"
import { useCategories, buildCategoryMap } from "@/hooks/use-categories"

export function AdminMerchants() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [merchantType, setMerchantType] = useState<"corporate" | "branch">("corporate")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const { merchants, loading, error, refetch } = useMerchants(debouncedSearch)
  const { toast } = useToast()

  const { categories: dbCategories } = useCategories()
  const categoryMap = buildCategoryMap(dbCategories)
  const activeCategories = dbCategories.length > 0 ? Object.keys(categoryMap) : MERCHANT_CATEGORIES
  const getSubcategories = (cat: string) => {
    if (dbCategories.length > 0) {
      return categoryMap[cat] || []
    }
    return getSubcategoriesForCategory(cat)
  }

  // Debounce search query
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Edit Modal State
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingMerchant, setEditingMerchant] = useState<CorporateMerchant | null>(null)
  const [editForm, setEditForm] = useState({
    businessName: "",
    email: "",
    contactPhone: "",
    contactEmail: "",
    businessRegistrationNumber: "",
    logoPath: "",
    category: "",
    subCategory: "",
    bannerUrl: "",
    termsAndConditions: "",
    redemptionFee: 0,
    redemptionMethod: "standard" as RedemptionMethod,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [isLogoUploading, setIsLogoUploading] = useState(false)
  const [isBannerUploading, setIsBannerUploading] = useState(false)

  // Password Reset Modal State
  const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(false)
  const [resettingMerchant, setResettingMerchant] = useState<CorporateMerchant | null>(null)
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: "",
  })
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [credentialsDialog, setCredentialsDialog] = useState<{
    accountName: string
    email: string
    password: string
  } | null>(null)
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [merchantToDelete, setMerchantToDelete] = useState<CorporateMerchant | null>(null)
  const [savingPinFor, setSavingPinFor] = useState<string | null>(null)
  const [isDeletingMerchant, setIsDeletingMerchant] = useState(false)

  // Merchants are already filtered server-side based on searchQuery
  const filteredMerchants = merchants

  // Get status badge variant based on isActive only
  const getStatusVariant = (isActive: boolean | null) => {
    return isActive ? "default" : "secondary"
  }

  // Get status display text based on isActive only
  const getStatusText = (isActive: boolean | null) => {
    return isActive ? "Active" : "Inactive"
  }

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email)
    setCopiedEmail(email)
    toast({ title: "Copied", description: "Email address copied to clipboard" })
    setTimeout(() => setCopiedEmail(null), 2000)
  }

  const handleCopyCredentials = () => {
    if (!credentialsDialog) return
    const text = `Login Email: ${credentialsDialog.email}\nPassword: ${credentialsDialog.password}`
    navigator.clipboard.writeText(text)
    toast({ title: "Copied", description: "Credentials copied to clipboard" })
  }

  const openEditModal = (merchant: CorporateMerchant) => {
    setEditingMerchant(merchant)
    setEditForm({
      businessName: merchant.businessName,
      email: merchant.email || "",
      contactPhone: merchant.contactPhone,
      contactEmail: merchant.contactEmail,
      businessRegistrationNumber: merchant.businessRegistrationNumber || "",
      logoPath: merchant.logoPath || "",
      category: merchant.category || "",
      subCategory: merchant.subCategory || "",
      bannerUrl: merchant.bannerUrl || "",
      termsAndConditions: merchant.termsAndConditions || "",
      redemptionFee: merchant.redemptionFee || 0,
      redemptionMethod: merchant.redemptionMethod || "standard",
    })
    setIsEditOpen(true)
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsLogoUploading(true)
    try {
      // Use a temporary name if business name is empty
      const businessName = editForm.businessName || "temp-upload"
      const url = await SupabaseStorageService.uploadCorporateLogo(file, businessName)

      setEditForm(prev => ({
        ...prev,
        logoPath: url
      }))
    } catch (error) {
      console.error("Error uploading logo:", error)
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "Failed to upload logo. Please try again.",
      })
    } finally {
      setIsLogoUploading(false)
    }
  }

  const handleRemoveLogo = () => {
    setEditForm(prev => ({ ...prev, logoPath: "" }))
  }

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsBannerUploading(true)
    try {
      // Use a temporary name if business name is empty
      const businessName = editForm.businessName || "temp-upload"
      const url = await SupabaseStorageService.uploadCorporateBanner(file, businessName)

      setEditForm(prev => ({
        ...prev,
        bannerUrl: url
      }))
    } catch (error) {
      console.error("Error uploading banner:", error)
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "Failed to upload banner. Please try again.",
      })
    } finally {
      setIsBannerUploading(false)
    }
  }

  const handleRemoveBanner = () => {
    setEditForm(prev => ({ ...prev, bannerUrl: "" }))
  }

  const handleUpdate = async () => {
    if (!editingMerchant) return
    try {
      setIsSaving(true)
      setIsSaving(true)

      // Convert empty strings to null for optional fields
      const updateData = {
        ...editForm,
        email: editForm.email.trim() || undefined,
        businessRegistrationNumber: editForm.businessRegistrationNumber || null,
        logoPath: editForm.logoPath || null,
        category: editForm.category || null,
        subCategory: editForm.subCategory || null,
        bannerUrl: editForm.bannerUrl || null,
        termsAndConditions: editForm.termsAndConditions || null,
        redemptionFee: Number(editForm.redemptionFee),
      }

      await updateCorporateMerchant(editingMerchant.id, updateData)
      toast({ title: "Success", description: "Merchant updated successfully" })
      setIsEditOpen(false)
      refetch()
    } catch (error) {
      toast({ title: "Error", description: "Failed to update merchant", variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleStatus = async (merchant: CorporateMerchant) => {
    try {
      await toggleCorporateMerchant(merchant.id)
      toast({
        title: "Success",
        description: `Merchant ${merchant.isActive ? 'deactivated' : 'activated'} successfully`
      })
      refetch()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update merchant status",
        variant: "destructive"
      })
    }
  }

  const handleSaveRestaurantListPin = async (
    merchant: CorporateMerchant,
    rawValue: string,
  ) => {
    const trimmed = rawValue.trim()
    const position = trimmed === "" ? null : parseInt(trimmed, 10)
    if (trimmed !== "" && (isNaN(position!) || position! < 1)) {
      toast({
        title: "Invalid position",
        description: "Enter a positive number or leave blank to clear",
        variant: "destructive",
      })
      return
    }
    if (position === merchant.restaurantListPinnedPosition) return

    try {
      setSavingPinFor(merchant.id)
      await setRestaurantListPin(merchant.id, position)
      toast({
        title: "Pin updated",
        description: position
          ? `${merchant.businessName} pinned at position ${position}`
          : `Pin cleared for ${merchant.businessName}`,
      })
      refetch()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update pin position",
        variant: "destructive",
      })
    } finally {
      setSavingPinFor(null)
    }
  }

  const openPasswordResetModal = (merchant: CorporateMerchant) => {
    setResettingMerchant(merchant)
    setPasswordForm({
      newPassword: "",
      confirmPassword: "",
    })
    setShowNewPassword(false)
    setShowConfirmPassword(false)
    setIsPasswordResetOpen(true)
  }

  const openDeleteModal = (merchant: CorporateMerchant) => {
    setMerchantToDelete(merchant)
    setIsDeleteOpen(true)
  }

  const handleDeleteMerchant = async () => {
    if (!merchantToDelete) return
    try {
      setIsDeletingMerchant(true)
      await deleteCorporateMerchant(merchantToDelete.id)
      toast({
        title: "Merchant Deleted",
        description: `${merchantToDelete.businessName} was deleted successfully.`,
      })
      setIsDeleteOpen(false)
      setMerchantToDelete(null)
      refetch()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete merchant",
        variant: "destructive",
      })
    } finally {
      setIsDeletingMerchant(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!resettingMerchant) return

    // Validation
    if (passwordForm.newPassword.length < 8) {
      toast({ title: "Error", description: "Password must be at least 8 characters long", variant: "destructive" })
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" })
      return
    }

    try {
      setIsResettingPassword(true)
      const newPassword = passwordForm.newPassword
      await adminResetPassword(resettingMerchant.userId, newPassword)
      setIsPasswordResetOpen(false)
      setPasswordForm({ newPassword: "", confirmPassword: "" })
      setCredentialsDialog({
        accountName: resettingMerchant.businessName,
        email: resettingMerchant.email || "N/A",
        password: newPassword,
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password",
        variant: "destructive"
      })
    } finally {
      setIsResettingPassword(false)
    }
  }

  // Featured Brands State
  const [isFeaturedBrandsOpen, setIsFeaturedBrandsOpen] = useState(false)
  const [allBrands, setAllBrands] = useState<Brand[]>([])
  const [featuredBrands, setFeaturedBrandsList] = useState<FeaturedBrand[]>([])
  const [isLoadingBrands, setIsLoadingBrands] = useState(false)
  const [isSavingFeatured, setIsSavingFeatured] = useState(false)

  // Load brands when featured brands dialog opens
  useEffect(() => {
    if (isFeaturedBrandsOpen) {
      loadBrands()
    }
  }, [isFeaturedBrandsOpen])

  const [draggedBrandId, setDraggedBrandId] = useState<string | null>(null)

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedBrandId(id)
    e.dataTransfer.effectAllowed = "move"
    // Set a transparent image or just use default ghost
    // e.dataTransfer.setDragImage(e.target as Element, 0, 0)
    e.dataTransfer.setData("text/plain", id)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    if (!draggedBrandId || draggedBrandId === targetId) return

    const currentIndex = featuredBrands.findIndex(b => b.brandId === draggedBrandId)
    const targetIndex = featuredBrands.findIndex(b => b.brandId === targetId)

    if (currentIndex === -1 || targetIndex === -1) return

    const updated = [...featuredBrands]
    // Remove from old index
    const [moved] = updated.splice(currentIndex, 1)
    // Insert at new index
    updated.splice(targetIndex, 0, moved)

    const reordered = updated.map((b, index) => ({
      ...b,
      order: index + 1
    }))

    setFeaturedBrandsList(reordered)
    setDraggedBrandId(null)
  }

  const loadBrands = async () => {
    setIsLoadingBrands(true)
    try {
      const brands = await getBrands()
      setAllBrands(brands)

      // Initialize featured brands from existing brands that have featured_order set
      const featured = brands
        .filter(b => b.featuredOrder !== null && b.featuredOrder !== undefined)
        .map(b => ({
          brandId: b.id,
          order: b.featuredOrder as number
        }))
        .sort((a, b) => a.order - b.order) // Sort by order
        // Normalize orders to be 1, 2, 3...
        .map((b, index) => ({
          ...b,
          order: index + 1
        }))

      setFeaturedBrandsList(featured)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load brands",
      })
      // Ensure featuredBrands is always an array even on error
      setFeaturedBrandsList([])
    } finally {
      setIsLoadingBrands(false)
    }
  }

  const handleAddFeaturedBrand = (brandId: string) => {
    if (featuredBrands.length >= 8) {
      toast({
        variant: "destructive",
        title: "Limit Reached",
        description: "You can only feature up to 8 brands",
      })
      return
    }

    if (featuredBrands.some(b => b.brandId === brandId)) {
      toast({
        variant: "destructive",
        title: "Already Added",
        description: "This brand is already in the featured list",
      })
      return
    }

    const newOrder = featuredBrands.length + 1
    setFeaturedBrandsList([...featuredBrands, { brandId, order: newOrder }])
  }

  const handleRemoveFeaturedBrand = (brandId: string) => {
    const updated = featuredBrands
      .filter(b => b.brandId !== brandId)
      .map((b, index) => ({ ...b, order: index + 1 })) // Reorder
    setFeaturedBrandsList(updated)
  }

  const handleReorderFeaturedBrand = (brandId: string, newOrder: number) => {
    if (newOrder < 1 || newOrder > 6) return

    const currentIndex = featuredBrands.findIndex(b => b.brandId === brandId)
    if (currentIndex === -1) return

    // Create a new array
    const updated = [...featuredBrands]
    // Remove the item
    const [moved] = updated.splice(currentIndex, 1)
    // Insert at new position (adjust for 0-based index)
    updated.splice(newOrder - 1, 0, moved)

    // Reassign orders to ensure they are sequential
    const reordered = updated.map((b, index) => ({
      ...b,
      order: index + 1
    }))

    setFeaturedBrandsList(reordered)
  }

  const handleSaveFeaturedBrands = async () => {
    if (featuredBrands.length === 0) {
      toast({
        variant: "destructive",
        title: "No Brands Selected",
        description: "Please select at least one brand to feature",
      })
      return
    }

    setIsSavingFeatured(true)
    try {
      await setFeaturedBrands({ brands: featuredBrands })
      toast({
        title: "Success",
        description: "Featured brands updated successfully",
      })
      setIsFeaturedBrandsOpen(false)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update featured brands",
      })
    } finally {
      setIsSavingFeatured(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Merchant Management</h2>
          <p className="text-muted-foreground">Create and manage corporate and branch accounts</p>
        </div>
      </div>

      {/* Featured Brands Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle>Featured Brands</CardTitle>
              <CardDescription>
                Customize which 8 brands appear on top for students
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={() => setIsFeaturedBrandsOpen(true)}
              className="w-full md:w-auto"
            >
              <Edit className="h-4 w-4 mr-2" />
              Manage Featured Brands
            </Button>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle>Corporate Merchants Directory</CardTitle>
              <CardDescription>
                A list of all registered corporate merchant accounts.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={loading}
              className="w-full md:w-auto"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex items-center py-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search merchants..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading merchants...</span>
            </div>
          ) : filteredMerchants.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {searchQuery ? 'No merchants found matching your search.' : 'No corporate merchants found.'}
            </div>
          ) : (
            <div className="rounded-md border">
              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Redemption Fee</TableHead>
                      <TableHead>All Restaurants Pin</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMerchants.map((merchant) => (
                      <TableRow key={merchant.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-blue-500" />
                            <div>
                              <div className="flex items-center gap-2">
                                {merchant.businessName}
                                <TestMerchantAlert merchantName={merchant.businessName} />
                              </div>
                              {merchant.businessRegistrationNumber && (
                                <div className="text-xs text-muted-foreground">
                                  Reg: {merchant.businessRegistrationNumber}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {merchant.email && (
                              <div className="truncate" title={merchant.email}>
                                <span className="text-xs text-muted-foreground">Login: </span>
                                {merchant.email}
                              </div>
                            )}
                            <div>
                              <span className="text-xs text-muted-foreground">Contact: </span>
                              {merchant.contactEmail}
                            </div>
                            <div className="text-muted-foreground">{merchant.contactPhone}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">
                            {merchant.category || 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">
                            PKR {merchant.redemptionFee ?? 0}
                          </span>
                          {merchant.redemptionMethod === 'cashier_code' && (
                            <Badge variant="secondary" className="ml-2">Cashier Code</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <Input
                              type="number"
                              min={1}
                              placeholder="—"
                              className="h-8 w-16"
                              defaultValue={merchant.restaurantListPinnedPosition ?? ""}
                              key={`${merchant.id}-${merchant.restaurantListPinnedPosition ?? "none"}`}
                              disabled={savingPinFor === merchant.id}
                              onBlur={(e) => handleSaveRestaurantListPin(merchant, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.currentTarget.blur()
                                }
                              }}
                            />
                            {savingPinFor === merchant.id && (
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(merchant.isActive)}>
                            {getStatusText(merchant.isActive)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => openEditModal(merchant)}>
                                <Edit className="mr-2 h-4 w-4" /> Edit Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openPasswordResetModal(merchant)}>
                                <Key className="mr-2 h-4 w-4 text-blue-600" /> Reset Password
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleToggleStatus(merchant)}
                              >
                                {merchant.isActive ? 'Deactivate' : 'Activate'}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => openDeleteModal(merchant)}
                              >
                                Delete Merchant
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y">
                {filteredMerchants.map((merchant) => (
                  <div key={merchant.id} className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-blue-500 flex-shrink-0" />
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {merchant.businessName}
                            <TestMerchantAlert merchantName={merchant.businessName} />
                          </div>
                          <div className="text-xs text-muted-foreground">{merchant.category || 'N/A'} • Fee: PKR {merchant.redemptionFee ?? 0}</div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => openEditModal(merchant)}>
                            <Edit className="mr-2 h-4 w-4" /> Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openPasswordResetModal(merchant)}>
                            <Key className="mr-2 h-4 w-4 text-blue-600" /> Reset Password
                          </DropdownMenuItem>
                          <DropdownMenuItem>View Dashboard</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleToggleStatus(merchant)}
                          >
                            {merchant.isActive ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => openDeleteModal(merchant)}
                          >
                            Delete Merchant
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <Badge variant={getStatusVariant(merchant.isActive)}>
                        {getStatusText(merchant.isActive)}
                      </Badge>
                      {merchant.businessRegistrationNumber && (
                        <span className="text-xs text-muted-foreground">Reg: {merchant.businessRegistrationNumber}</span>
                      )}
                    </div>

                    <div className="text-sm bg-muted/50 p-3 rounded-md space-y-1">
                      <div className="font-medium text-xs text-muted-foreground uppercase tracking-wider">Contact Info</div>
                      {merchant.email && (
                        <div className="truncate" title={merchant.email}>
                          <span className="text-xs text-muted-foreground">Login: </span>
                          {merchant.email}
                        </div>
                      )}
                      <div className="truncate">
                        <span className="text-xs text-muted-foreground">Contact: </span>
                        {merchant.contactEmail}
                      </div>
                      <div className="text-muted-foreground">{merchant.contactPhone}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Merchant Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Merchant Details</DialogTitle>
            <DialogDescription>Update corporate merchant information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {(editingMerchant?.businessName.toLowerCase() === 'test merchant' || editingMerchant?.businessName.toLowerCase() === 'tester merchant') && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Test Account Warning</AlertTitle>
                <AlertDescription>
                  This is a test merchant account. It is strictly for testing purposes and is NOT visible to students.
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label>Merchant UUID (Read Only)</Label>
              <div className="flex gap-2">
                <Input
                  value={editingMerchant?.id || ""}
                  readOnly
                  className="bg-muted font-mono text-xs cursor-default"
                />
                <Button
                  variant="outline"
                  size="icon"
                  type="button"
                  onClick={() => {
                    if (editingMerchant?.id) {
                      navigator.clipboard.writeText(editingMerchant.id)
                      toast({ title: "Copied!", description: "Merchant UUID copied to clipboard" })
                    }
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input
                value={editForm.businessName}
                onChange={(e) => setEditForm({ ...editForm, businessName: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Registration Number</Label>
                <Input
                  value={editForm.businessRegistrationNumber}
                  onChange={(e) => setEditForm({ ...editForm, businessRegistrationNumber: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={editForm.category}
                  onValueChange={(value) =>
                    setEditForm({
                      ...editForm,
                      category: value,
                      subCategory: "",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Subcategory</Label>
                <Select
                  value={editForm.subCategory}
                  onValueChange={(value) => setEditForm({ ...editForm, subCategory: value })}
                  disabled={!editForm.category}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={editForm.category ? "Select subcategory" : "Select category first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {getSubcategories(editForm.category).map((subCategory) => (
                      <SelectItem key={subCategory} value={subCategory}>
                        {subCategory}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Redemption Method</Label>
              <Select
                value={editForm.redemptionMethod}
                onValueChange={(value) => setEditForm({ ...editForm, redemptionMethod: value as RedemptionMethod })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard (branch approves QR scans)</SelectItem>
                  <SelectItem value="cashier_code">Cashier Code (auto-redeem, student tells cashier a 5-char code)</SelectItem>
                </SelectContent>
              </Select>
              {editForm.redemptionMethod === "cashier_code" && (
                <p className="text-xs text-muted-foreground">
                  Every QR scan at this merchant's branches is redeemed instantly. The student gets a code to read out; staff can check codes under Cashier Codes.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Redemption Fee (PKR)</Label>
              <Input
                type="number"
                value={editForm.redemptionFee}
                onChange={(e) => setEditForm({ ...editForm, redemptionFee: Number(e.target.value) })}
                placeholder="0"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Login Email</Label>
                <div className="flex gap-2">
                  {editForm.email && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      onClick={() => handleCopyEmail(editForm.email)}
                    >
                      {copiedEmail === editForm.email ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  <Input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    placeholder="login@parchipakistan.com"
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Used to sign in to the merchant dashboard</p>
              </div>
              <div className="space-y-2">
                <Label>Contact Email</Label>
                <Input
                  type="email"
                  value={editForm.contactEmail}
                  onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Phone</Label>
                <PakistaniPhoneInput
                  value={editForm.contactPhone}
                  onChange={(value) => setEditForm({ ...editForm, contactPhone: value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Business Logo</Label>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    id="logo-upload"
                    disabled={isLogoUploading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('logo-upload')?.click()}
                    disabled={isLogoUploading}
                    className="gap-2"
                  >
                    {isLogoUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4" />
                        Select Logo Image
                      </>
                    )}
                  </Button>
                  {editForm.logoPath && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:text-destructive/90"
                      onClick={handleRemoveLogo}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                {editForm.logoPath && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="relative w-20 h-20 rounded border overflow-hidden bg-muted flex-shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={editForm.logoPath}
                          alt="Logo preview"
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = "none"
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Label className="text-xs text-muted-foreground">Logo URL (or enter manually)</Label>
                        <Input
                          value={editForm.logoPath}
                          onChange={(e) => setEditForm({ ...editForm, logoPath: e.target.value })}
                          placeholder="https://example.com/logo.png"
                          className="text-xs mt-1"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Banner Image</Label>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="hidden"
                    id="banner-upload"
                    disabled={isBannerUploading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('banner-upload')?.click()}
                    disabled={isBannerUploading}
                    className="gap-2"
                  >
                    {isBannerUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4" />
                        Select Banner Image
                      </>
                    )}
                  </Button>
                  {editForm.bannerUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:text-destructive/90"
                      onClick={handleRemoveBanner}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                {editForm.bannerUrl && (
                  <div className="space-y-2">
                    <div className="relative w-full h-40 rounded border overflow-hidden bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={editForm.bannerUrl}
                        alt="Banner preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Banner URL (or enter manually)</Label>
                      <Input
                        type="url"
                        value={editForm.bannerUrl}
                        onChange={(e) => setEditForm({ ...editForm, bannerUrl: e.target.value })}
                        placeholder="https://example.com/banner.jpg"
                        className="text-xs mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Terms and Conditions</Label>
              <Textarea
                value={editForm.termsAndConditions}
                onChange={(e) => setEditForm({ ...editForm, termsAndConditions: e.target.value })}
                placeholder="Enter terms and conditions text here..."
                rows={6}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent >
      </Dialog >

      {/* Featured Brands Dialog */}
      <Dialog open={isFeaturedBrandsOpen} onOpenChange={setIsFeaturedBrandsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Featured Brands</DialogTitle>
            <DialogDescription>
              Select up to 8 brands to feature on top. Drag to reorder.
            </DialogDescription>
          </DialogHeader>

          {isLoadingBrands ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading brands...</span>
            </div>
          ) : (
            <div className="grid gap-4 py-4">
              {/* Featured Brands List */}
              <div className="space-y-2">
                <Label>Featured Brands (Top 8)</Label>
                <div className="border rounded-lg p-4 space-y-2 min-h-[200px]">
                  {!Array.isArray(featuredBrands) || featuredBrands.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No brands selected. Add brands from the list below.
                    </div>
                  ) : (
                    featuredBrands.map((featured) => {
                      const brand = allBrands.find(b => b.id === featured.brandId)
                      if (!brand) return null

                      return (
                        <div
                          key={featured.brandId}
                          draggable
                          onDragStart={(e) => handleDragStart(e, featured.brandId)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, featured.brandId)}
                          className={`flex items-center justify-between p-3 border rounded-lg bg-muted/50 transition-colors ${draggedBrandId === featured.brandId ? "opacity-50 border-dashed border-primary" : ""
                            }`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div className="cursor-grab active:cursor-grabbing hover:bg-muted p-1 rounded">
                              <GripVertical className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm">
                              {featured.order}
                            </div>
                            {brand.logoPath ? (
                              <div className="relative h-10 w-10 overflow-hidden rounded-full">
                                <img
                                  src={brand.logoPath}
                                  alt={brand.businessName}
                                  className="object-cover h-full w-full"
                                />
                              </div>
                            ) : (
                              <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium">
                                  {brand.businessName.substring(0, 2).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="font-medium">{brand.businessName}</div>
                              <div className="text-xs text-muted-foreground">
                                {brand.category || "General"}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Drag handle replaces Select for reordering */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 text-destructive hover:text-destructive/90"
                              onClick={() => handleRemoveFeaturedBrand(featured.brandId)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Available Brands List */}
              <div className="space-y-2">
                <Label>Available Brands</Label>
                <div className="border rounded-lg p-4 max-h-[300px] overflow-y-auto">
                  {allBrands.filter(b => !featuredBrands.some(fb => fb.brandId === b.id)).length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      All brands are featured or no brands available
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2">
                      {allBrands
                        .filter(b => !featuredBrands.some(fb => fb.brandId === b.id))
                        .map((brand) => (
                          <div
                            key={brand.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              {brand.logoPath ? (
                                <div className="relative h-10 w-10 overflow-hidden rounded-full">
                                  <img
                                    src={brand.logoPath}
                                    alt={brand.businessName}
                                    className="object-cover h-full w-full"
                                  />
                                </div>
                              ) : (
                                <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center">
                                  <span className="text-xs font-medium">
                                    {brand.businessName.substring(0, 2).toUpperCase()}
                                  </span>
                                </div>
                              )}
                              <div>
                                <div className="font-medium">{brand.businessName}</div>
                                <div className="text-xs text-muted-foreground">
                                  {brand.category || "General"}
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddFeaturedBrand(brand.id)}
                              disabled={featuredBrands.length >= 8}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add
                            </Button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFeaturedBrandsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveFeaturedBrands} disabled={isSavingFeatured || featuredBrands.length === 0}>
              {isSavingFeatured && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Featured Brands
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Create Merchant Dialog (Kept for reference, but functionality might be moved to Account Creation tab) */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Merchant</DialogTitle>
            <DialogDescription>
              Create a new corporate account or branch location.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Account Type</Label>
              <Select
                value={merchantType}
                onValueChange={(val: "corporate" | "branch") => setMerchantType(val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="corporate">Corporate Account</SelectItem>
                  <SelectItem value="branch">Branch Location</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {merchantType === "branch" && (
              <div className="space-y-2">
                <Label>Parent Corporation</Label>
                <Select disabled={loading || merchants.length === 0}>
                  <SelectTrigger>
                    <SelectValue placeholder={loading ? "Loading..." : merchants.length === 0 ? "No corporations available" : "Select corporation"} />
                  </SelectTrigger>
                  <SelectContent>
                    {merchants.map(corp => (
                      <SelectItem key={corp.id} value={corp.id}>
                        {corp.businessName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{merchantType === "corporate" ? "Business Name" : "Branch Name"}</Label>
              <Input placeholder={merchantType === "corporate" ? "e.g. Burger Hub" : "e.g. Downtown Branch"} />
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="contact@example.com" />
            </div>

            <div className="space-y-2">
              <Label>Phone</Label>
              <Input placeholder="+92 300 1234567" />
            </div>

            {merchantType === "branch" && (
              <>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input placeholder="Full address" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>City</Label>
                    <Input placeholder="City" />
                  </div>
                  <div className="space-y-2">
                    <Label>Coordinates (Optional)</Label>
                    <Input placeholder="Lat, Long" />
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => setIsCreateOpen(false)}>Create Account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Password Reset Modal */}
      <Dialog open={isPasswordResetOpen} onOpenChange={setIsPasswordResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Reset password for {resettingMerchant?.businessName}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Enter new password (min 8 characters)"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Must contain at least 8 characters. Existing passwords cannot be viewed — only reset.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Confirm Password</Label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPasswordResetOpen(false)}>Cancel</Button>
            <Button onClick={handlePasswordReset} disabled={isResettingPassword}>
              {isResettingPassword && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Credentials Dialog (shown once after password reset) */}
      <Dialog open={!!credentialsDialog} onOpenChange={(open) => !open && setCredentialsDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Credentials</DialogTitle>
            <DialogDescription>
              Password reset for {credentialsDialog?.accountName}. Save these credentials — the password will not be shown again.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Login Email</Label>
              <div className="font-mono text-sm bg-muted p-2 rounded">{credentialsDialog?.email}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">New Password</Label>
              <div className="font-mono text-sm bg-muted p-2 rounded">{credentialsDialog?.password}</div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredentialsDialog(null)}>Close</Button>
            <Button onClick={handleCopyCredentials}>
              <Copy className="mr-2 h-4 w-4" />
              Copy All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Merchant Modal */}
      <Dialog
        open={isDeleteOpen}
        onOpenChange={(open) => {
          setIsDeleteOpen(open)
          if (!open) {
            setMerchantToDelete(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Merchant</DialogTitle>
            <DialogDescription>
              This will permanently delete {merchantToDelete?.businessName}. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)} disabled={isDeletingMerchant}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteMerchant} disabled={isDeletingMerchant}>
              {isDeletingMerchant && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div >
  )
}
