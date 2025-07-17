"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Search, Save, Plus, Trash2, Loader2, RefreshCw, Database, Download } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useFirebase, type SalesDataItem } from "@/lib/firebase-context"
import { doc, setDoc, deleteDoc, updateDoc, db } from "@/lib/firebase"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { importRandomSalesToFirebase } from "@/lib/generate-sales-data"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"

// Add these imports at the top of the file
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DatabaseIcon, FileUp, Server, AlertCircle, CheckCircle2 } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"

export function DataManagement() {
  const { salesData, loading, error, refreshData } = useFirebase()
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [editingRow, setEditingRow] = useState<SalesDataItem | null>(null)
  const [localSalesData, setLocalSalesData] = useState<SalesDataItem[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [showGenerateDialog, setShowGenerateDialog] = useState(false)
  const [recordCount, setRecordCount] = useState(100)
  const { toast } = useToast()
  const itemsPerPage = 10

  // Add these state variables inside the DataManagement component, after the existing state declarations
  const [importSource, setImportSource] = useState<"database" | "csv" | "api">("database")
  const [connectionString, setConnectionString] = useState("")
  const [importQuery, setImportQuery] = useState("SELECT * FROM sales LIMIT 100")
  const [apiEndpoint, setApiEndpoint] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [csvData, setCsvData] = useState<string | null>(null)
  const [previewData, setPreviewData] = useState<any[]>([])
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [fieldMapping, setFieldMapping] = useState({
    id: "id",
    customerId: "customer_id",
    category: "category",
    productName: "product_name",
    saleDate: "sale_date",
    salePrice: "sale_price",
    quantity: "quantity",
    region: "region",
    salesChannel: "sales_channel",
    customerSegment: "customer_segment",
  })
  const [validateData, setValidateData] = useState(true)
  const [importError, setImportError] = useState<string | null>(null)
  const [importSuccess, setImportSuccess] = useState<string | null>(null)

  // Update local state when Firebase data changes
  useEffect(() => {
    if (salesData) {
      console.log(`Setting local sales data with ${salesData.length} records`)
      setLocalSalesData(salesData)
    }
  }, [salesData])

  // Filter data based on search term
  const filteredData = localSalesData.filter(
    (item) =>
      item.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.customerId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Calculate pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage)

  // Handle manual refresh
  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refreshData()
    setTimeout(() => {
      setIsRefreshing(false)
      toast({
        title: "Data refreshed",
        description: `Loaded ${salesData.length} records from the database.`,
      })
    }, 1000)
  }

  // Handle editing a row
  const handleEdit = (item: SalesDataItem) => {
    setEditingRow({ ...item })

    // Mark the row as being edited
    setLocalSalesData(localSalesData.map((row) => (row.id === item.id ? { ...row, isEditing: true } : row)))
  }

  // Handle saving edits
  const handleSave = async () => {
    if (!editingRow) return

    setIsSaving(true)

    try {
      // Update the document in Firestore
      const salesRef = doc(db, "sales", editingRow.id)

      // Remove isEditing field before saving to Firestore
      const { isEditing, ...dataToSave } = editingRow

      await updateDoc(salesRef, dataToSave)

      // Update local state
      setLocalSalesData(
        localSalesData.map((row) => (row.id === editingRow.id ? { ...editingRow, isEditing: false } : row)),
      )

      setEditingRow(null)

      toast({
        title: "Changes saved",
        description: "Your changes have been successfully saved to the database.",
      })
    } catch (error) {
      console.error("Error saving changes:", error)
      toast({
        title: "Error saving changes",
        description: "There was a problem saving your changes. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle canceling edits
  const handleCancel = () => {
    setLocalSalesData(localSalesData.map((row) => (row.isEditing ? { ...row, isEditing: false } : row)))
    setEditingRow(null)
  }

  // Handle input changes
  const handleInputChange = (field: keyof SalesDataItem, value: string | number) => {
    if (!editingRow) return

    setEditingRow({
      ...editingRow,
      [field]: value,
    })
  }

  // Handle adding a new row
  const handleAddRow = () => {
    // Generate a new ID
    const newId = `ORD${(localSalesData.length + 1).toString().padStart(4, "0")}`

    const newRow: SalesDataItem = {
      id: newId,
      customerId: `CUST${Math.floor(1000 + Math.random() * 9000)}`,
      category: "",
      productName: "",
      saleDate: new Date().toISOString().split("T")[0],
      salePrice: 0,
      quantity: 1,
      region: "",
      salesChannel: "",
      customerSegment: "",
      isEditing: true,
    }

    setLocalSalesData([...localSalesData, newRow])
    setEditingRow(newRow)
    setCurrentPage(Math.ceil((localSalesData.length + 1) / itemsPerPage))
  }

  // Handle saving a new row
  const handleSaveNew = async () => {
    if (!editingRow) return

    setIsSaving(true)

    try {
      // Remove isEditing field before saving to Firestore
      const { isEditing, ...dataToSave } = editingRow

      // Add the document to Firestore
      await setDoc(doc(db, "sales", editingRow.id), dataToSave)

      // Update local state
      setLocalSalesData(
        localSalesData.map((row) => (row.id === editingRow.id ? { ...editingRow, isEditing: false } : row)),
      )

      setEditingRow(null)

      toast({
        title: "New record added",
        description: "The new sales record has been successfully added to the database.",
      })

      // Refresh data to ensure we have the latest
      refreshData()
    } catch (error) {
      console.error("Error adding new record:", error)
      toast({
        title: "Error adding record",
        description: "There was a problem adding the new record. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle deleting a row
  const handleDeleteRow = async (id: string) => {
    try {
      // Delete the document from Firestore
      await deleteDoc(doc(db, "sales", id))

      // Update local state
      setLocalSalesData(localSalesData.filter((row) => row.id !== id))

      if (editingRow && editingRow.id === id) {
        setEditingRow(null)
      }

      toast({
        title: "Record deleted",
        description: "The sales record has been successfully deleted from the database.",
      })
    } catch (error) {
      console.error("Error deleting record:", error)
      toast({
        title: "Error deleting record",
        description: "There was a problem deleting the record. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Handle generating random sales data
  const handleGenerateRandomSales = async () => {
    setIsGenerating(true)
    setGenerationProgress(0)

    try {
      const result = await importRandomSalesToFirebase(recordCount, (progress) => {
        setGenerationProgress(progress)
      })

      toast({
        title: "Random sales data generated",
        description: `Successfully added ${result.success} out of ${result.total} random sales records to the database.`,
      })

      // Refresh data to show the new records
      await refreshData()
    } catch (error) {
      console.error("Error generating random sales data:", error)
      toast({
        title: "Error generating data",
        description: "There was a problem generating random sales data. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
      setShowGenerateDialog(false)
    }
  }

  // Export data to CSV
  const exportToCSV = () => {
    // Create CSV content
    const headers = [
      "Order ID",
      "Customer ID",
      "Product Category",
      "Product Name",
      "Sale Date",
      "Sale Price",
      "Quantity",
      "Region",
      "Sales Channel",
      "Customer Segment",
    ].join(",")

    const rows = localSalesData.map((item) =>
      [
        item.id,
        item.customerId,
        item.category,
        `"${item.productName}"`, // Wrap in quotes to handle commas in names
        item.saleDate,
        item.salePrice,
        item.quantity,
        item.region,
        item.salesChannel,
        item.customerSegment,
      ].join(","),
    )

    const csvContent = [headers, ...rows].join("\n")

    // Create a blob and download link
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `art_sales_data_${new Date().toISOString().split("T")[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: "Data exported",
      description: `Exported ${localSalesData.length} sales records to CSV.`,
    })
  }

  // Add these handler functions before the return statement
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setCsvData(event.target?.result as string)
    }
    reader.readAsText(file)
  }

  const handlePreviewData = async () => {
    setIsPreviewLoading(true)
    setImportError(null)

    try {
      // Simulate fetching preview data
      await new Promise((resolve) => setTimeout(resolve, 1500))

      // Generate mock preview data based on the selected source
      const mockData = Array(5)
        .fill(null)
        .map((_, i) => ({
          id: `EXTORD${(i + 1).toString().padStart(4, "0")}`,
          customer_id: `CUST${Math.floor(1000 + Math.random() * 9000)}`,
          category: ["Painting", "Sculpture", "Print", "Photography", "Mixed Media"][Math.floor(Math.random() * 5)],
          product_name: "Imported Product " + (i + 1),
          sale_date: new Date(Date.now() - Math.random() * 31536000000).toISOString().split("T")[0],
          sale_price: Math.round(Math.random() * 5000 * 100) / 100,
          quantity: Math.floor(Math.random() * 5) + 1,
          region: ["North", "South", "East", "West"][Math.floor(Math.random() * 4)],
          sales_channel: Math.random() > 0.5 ? "Online" : "In-Store",
          customer_segment: ["Corporate", "Small Business", "Consumer"][Math.floor(Math.random() * 3)],
        }))

      setPreviewData(mockData)
      setImportSuccess("Successfully connected and retrieved preview data.")
    } catch (error: any) {
      console.error("Error fetching preview data:", error)
      setImportError(`Failed to fetch preview data: ${error.message}`)
      setPreviewData([])
    } finally {
      setIsPreviewLoading(false)
    }
  }

  const handleImportData = async () => {
    if (previewData.length === 0) {
      setImportError("Please preview data before importing.")
      return
    }

    setIsImporting(true)
    setImportProgress(0)
    setImportError(null)

    try {
      // Map the preview data to our schema
      const mappedData = previewData.map((item) => {
        const mappedItem: Record<string, any> = {}

        Object.entries(fieldMapping).forEach(([ourField, theirField]) => {
          mappedItem[ourField] = item[theirField]
        })

        return mappedItem as SalesDataItem
      })

      // Simulate importing data with progress
      const totalItems = mappedData.length
      let successCount = 0

      for (let i = 0; i < totalItems; i++) {
        // Simulate processing delay
        await new Promise((resolve) => setTimeout(resolve, 300))

        try {
          const sale = mappedData[i]

          // Validate data if option is enabled
          if (validateData) {
            if (!sale.id || !sale.category || !sale.saleDate || !sale.salePrice) {
              throw new Error(`Validation failed for record ${i + 1}`)
            }
          }

          // Add to Firebase
          await setDoc(doc(db, "sales", sale.id), sale)
          successCount++

          // Update progress
          setImportProgress(Math.round(((i + 1) / totalItems) * 100))
        } catch (error) {
          console.error(`Error importing record ${i + 1}:`, error)
        }
      }

      setImportSuccess(`Successfully imported ${successCount} out of ${totalItems} records.`)

      // Refresh data to show the new records
      await refreshData()
    } catch (error: any) {
      console.error("Error importing data:", error)
      setImportError(`Failed to import data: ${error.message}`)
    } finally {
      setIsImporting(false)
    }
  }

  const handleFieldMappingChange = (ourField: string, theirField: string) => {
    setFieldMapping((prev) => ({
      ...prev,
      [ourField]: theirField,
    }))
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading sales data...</p>
      </div>
    )
  }

  // Replace the entire return statement with this updated version that includes tabs
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Sales Data Management</CardTitle>
          <CardDescription>View, edit, and import your sales data</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="manage" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="manage">Manage Data</TabsTrigger>
              <TabsTrigger value="import">Import External Data</TabsTrigger>
            </TabsList>

            <TabsContent value="manage" className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search orders..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                    {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    <span className="ml-2 hidden sm:inline">Refresh Data</span>
                  </Button>

                  <Button variant="outline" onClick={exportToCSV}>
                    <Download className="h-4 w-4" />
                    <span className="ml-2 hidden sm:inline">Export CSV</span>
                  </Button>

                  <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
                    <DialogTrigger asChild>
                      <Button variant="secondary">
                        <Database className="h-4 w-4 mr-2" />
                        Generate Data
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Generate Random Sales Data</DialogTitle>
                        <DialogDescription>
                          This will generate random sales records from 2024-2025 and add them to your database.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="py-4">
                        <div className="flex items-center space-x-4">
                          <label htmlFor="record-count" className="text-sm font-medium">
                            Number of records:
                          </label>
                          <Select
                            value={recordCount.toString()}
                            onValueChange={(value) => setRecordCount(Number.parseInt(value))}
                          >
                            <SelectTrigger id="record-count" className="w-32">
                              <SelectValue placeholder="Select count" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="50">50 records</SelectItem>
                              <SelectItem value="100">100 records</SelectItem>
                              <SelectItem value="200">200 records</SelectItem>
                              <SelectItem value="500">500 records</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {isGenerating && (
                          <div className="mt-4 space-y-2">
                            <Progress value={generationProgress} className="h-2" />
                            <p className="text-sm text-center text-muted-foreground">
                              Generating {recordCount} records: {generationProgress}% complete
                            </p>
                          </div>
                        )}
                      </div>

                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowGenerateDialog(false)} disabled={isGenerating}>
                          Cancel
                        </Button>
                        <Button onClick={handleGenerateRandomSales} disabled={isGenerating}>
                          {isGenerating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>Generate Records</>
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  {editingRow ? (
                    <>
                      <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
                        Cancel
                      </Button>
                      <Button
                        onClick={
                          editingRow.id.startsWith("ORD") && !salesData.some((item) => item.id === editingRow.id)
                            ? handleSaveNew
                            : handleSave
                        }
                        disabled={isSaving}
                      >
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Save className={`${isSaving ? "hidden" : "mr-2"} h-4 w-4`} />
                        Save Changes
                      </Button>
                    </>
                  ) : (
                    <Button onClick={handleAddRow}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add New Order
                    </Button>
                  )}
                </div>
              </div>

              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="border rounded-md overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer ID</TableHead>
                      <TableHead>Product Category</TableHead>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Sale Date</TableHead>
                      <TableHead>Sale Price</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead>Sales Channel</TableHead>
                      <TableHead>Customer Segment</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                          {searchTerm ? "No matching records found" : "No sales data available. Add your first record."}
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedData.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                value={editingRow?.id || ""}
                                onChange={(e) => handleInputChange("id", e.target.value)}
                                className="w-24"
                              />
                            ) : (
                              item.id
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                value={editingRow?.customerId || ""}
                                onChange={(e) => handleInputChange("customerId", e.target.value)}
                                className="w-28"
                              />
                            ) : (
                              item.customerId
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Select
                                value={editingRow?.category || ""}
                                onValueChange={(value) => handleInputChange("category", value)}
                              >
                                <SelectTrigger className="w-32">
                                  <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Painting">Painting</SelectItem>
                                  <SelectItem value="Sculpture">Sculpture</SelectItem>
                                  <SelectItem value="Print">Print</SelectItem>
                                  <SelectItem value="Photography">Photography</SelectItem>
                                  <SelectItem value="Mixed Media">Mixed Media</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              item.category
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                value={editingRow?.productName || ""}
                                onChange={(e) => handleInputChange("productName", e.target.value)}
                                className="w-36"
                              />
                            ) : (
                              item.productName
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                type="date"
                                value={editingRow?.saleDate || ""}
                                onChange={(e) => handleInputChange("saleDate", e.target.value)}
                                className="w-32"
                              />
                            ) : (
                              new Date(item.saleDate).toLocaleDateString()
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                type="number"
                                value={editingRow?.salePrice || 0}
                                onChange={(e) => handleInputChange("salePrice", Number.parseFloat(e.target.value))}
                                className="w-24"
                              />
                            ) : (
                              `R${item.salePrice.toFixed(2)}`
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Input
                                type="number"
                                value={editingRow?.quantity || 0}
                                onChange={(e) => handleInputChange("quantity", Number.parseInt(e.target.value))}
                                className="w-16"
                              />
                            ) : (
                              item.quantity
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Select
                                value={editingRow?.region || ""}
                                onValueChange={(value) => handleInputChange("region", value)}
                              >
                                <SelectTrigger className="w-24">
                                  <SelectValue placeholder="Region" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="North">North</SelectItem>
                                  <SelectItem value="South">South</SelectItem>
                                  <SelectItem value="East">East</SelectItem>
                                  <SelectItem value="West">West</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              item.region
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Select
                                value={editingRow?.salesChannel || ""}
                                onValueChange={(value) => handleInputChange("salesChannel", value)}
                              >
                                <SelectTrigger className="w-28">
                                  <SelectValue placeholder="Sales Channel" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Online">Online</SelectItem>
                                  <SelectItem value="In-Store">In-Store</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              item.salesChannel
                            )}
                          </TableCell>
                          <TableCell>
                            {item.isEditing ? (
                              <Select
                                value={editingRow?.customerSegment || ""}
                                onValueChange={(value) => handleInputChange("customerSegment", value)}
                              >
                                <SelectTrigger className="w-36">
                                  <SelectValue placeholder="Customer Segment" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Corporate">Corporate</SelectItem>
                                  <SelectItem value="Small Business">Small Business</SelectItem>
                                  <SelectItem value="Consumer">Consumer</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              item.customerSegment
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {item.isEditing ? (
                                <>
                                  <Button variant="outline" size="sm" onClick={handleCancel} disabled={isSaving}>
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={
                                      editingRow?.id === item.id && !salesData.some((data) => data.id === editingRow.id)
                                        ? handleSaveNew
                                        : handleSave
                                    }
                                    disabled={isSaving}
                                  >
                                    {isSaving && editingRow?.id === item.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      "Save"
                                    )}
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
                                    Edit
                                  </Button>
                                  <Button variant="destructive" size="sm" onClick={() => handleDeleteRow(item.id)}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <Pagination className="mt-4">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>

                    {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                      let pageNumber: number

                      if (totalPages <= 5) {
                        pageNumber = i + 1
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i
                      } else {
                        pageNumber = currentPage - 2 + i
                      }

                      return (
                        <PaginationItem key={i}>
                          <PaginationLink
                            onClick={() => setCurrentPage(pageNumber)}
                            isActive={currentPage === pageNumber}
                          >
                            {pageNumber}
                          </PaginationLink>
                        </PaginationItem>
                      )
                    })}

                    {totalPages > 5 && currentPage < totalPages - 2 && (
                      <>
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationLink onClick={() => setCurrentPage(totalPages)}>{totalPages}</PaginationLink>
                        </PaginationItem>
                      </>
                    )}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}

              <div className="mt-4 text-sm text-muted-foreground">
                Showing {filteredData.length > 0 ? startIndex + 1 : 0}-
                {Math.min(startIndex + itemsPerPage, filteredData.length)} of {filteredData.length} orders
              </div>
            </TabsContent>

            <TabsContent value="import" className="space-y-6">
              <div className="grid gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Import External Data</h3>
                  <p className="text-sm text-muted-foreground">
                    Import sales data from external databases, CSV files, or APIs. The data will be mapped to your
                    schema and validated before import.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">1. Select Data Source</h4>
                    <RadioGroup
                      value={importSource}
                      onValueChange={(value) => setImportSource(value as "database" | "csv" | "api")}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="database" id="database" />
                        <Label htmlFor="database" className="flex items-center gap-2 cursor-pointer">
                          <DatabaseIcon className="h-4 w-4" />
                          <span>External Database</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="csv" id="csv" />
                        <Label htmlFor="csv" className="flex items-center gap-2 cursor-pointer">
                          <FileUp className="h-4 w-4" />
                          <span>CSV File</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="api" id="api" />
                        <Label htmlFor="api" className="flex items-center gap-2 cursor-pointer">
                          <Server className="h-4 w-4" />
                          <span>API Endpoint</span>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium">2. Configure Data Source</h4>

                    {importSource === "database" && (
                      <div className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="connection-string">Connection String</Label>
                          <Input
                            id="connection-string"
                            placeholder="postgresql://username:password@localhost:5432/database"
                            value={connectionString}
                            onChange={(e) => setConnectionString(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            Enter the connection string for your external database.
                          </p>
                        </div>

                        <div className="grid gap-2">
                          <Label htmlFor="import-query">SQL Query</Label>
                          <Textarea
                            id="import-query"
                            placeholder="SELECT * FROM sales LIMIT 100"
                            value={importQuery}
                            onChange={(e) => setImportQuery(e.target.value)}
                            className="min-h-[100px]"
                          />
                          <p className="text-xs text-muted-foreground">
                            Enter the SQL query to fetch data from your external database.
                          </p>
                        </div>
                      </div>
                    )}

                    {importSource === "csv" && (
                      <div className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="csv-file">Upload CSV File</Label>
                          <Input id="csv-file" type="file" accept=".csv" onChange={handleFileUpload} />
                          <p className="text-xs text-muted-foreground">
                            Upload a CSV file containing your sales data. The first row should contain column headers.
                          </p>
                        </div>

                        {csvData && (
                          <div className="p-2 bg-muted rounded-md">
                            <p className="text-xs font-mono">
                              {csvData.split("\n").slice(0, 3).join("\n")}
                              {csvData.split("\n").length > 3 && "..."}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {importSource === "api" && (
                      <div className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="api-endpoint">API Endpoint</Label>
                          <Input
                            id="api-endpoint"
                            placeholder="https://api.example.com/sales"
                            value={apiEndpoint}
                            onChange={(e) => setApiEndpoint(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            Enter the URL of the API endpoint that returns sales data.
                          </p>
                        </div>

                        <div className="grid gap-2">
                          <Label htmlFor="api-key">API Key (Optional)</Label>
                          <Input
                            id="api-key"
                            type="password"
                            placeholder="Your API key"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            If the API requires authentication, enter your API key here.
                          </p>
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={handlePreviewData}
                      disabled={
                        isPreviewLoading ||
                        (importSource === "database" && !connectionString) ||
                        (importSource === "csv" && !csvData) ||
                        (importSource === "api" && !apiEndpoint)
                      }
                    >
                      {isPreviewLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Fetching Preview...
                        </>
                      ) : (
                        <>Preview Data</>
                      )}
                    </Button>
                  </div>

                  {importError && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Error</AlertTitle>
                      <AlertDescription>{importError}</AlertDescription>
                    </Alert>
                  )}

                  {importSuccess && !importError && (
                    <Alert variant="default" className="bg-green-50 border-green-200 text-green-800">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertTitle>Success</AlertTitle>
                      <AlertDescription>{importSuccess}</AlertDescription>
                    </Alert>
                  )}

                  {previewData.length > 0 && (
                    <>
                      <Separator />

                      <div className="space-y-4">
                        <h4 className="font-medium">3. Preview & Map Fields</h4>

                        <div className="border rounded-md overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                {Object.keys(previewData[0]).map((key) => (
                                  <TableHead key={key}>{key}</TableHead>
                                ))}
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {previewData.map((item, index) => (
                                <TableRow key={index}>
                                  {Object.values(item).map((value, i) => (
                                    <TableCell key={i}>{String(value)}</TableCell>
                                  ))}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="space-y-4">
                          <h4 className="font-medium">Field Mapping</h4>
                          <p className="text-sm text-muted-foreground">
                            Map the fields from your external data source to your sales data schema.
                          </p>

                          <div className="grid gap-4">
                            {Object.entries(fieldMapping).map(([ourField, theirField]) => (
                              <div key={ourField} className="grid grid-cols-3 items-center gap-4">
                                <div className="text-sm font-medium">{ourField}</div>
                                <div className="text-center">→</div>
                                <Select
                                  value={theirField}
                                  onValueChange={(value) => handleFieldMappingChange(ourField, value)}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select field" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Object.keys(previewData[0]).map((field) => (
                                      <SelectItem key={field} value={field}>
                                        {field}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch id="validate-data" checked={validateData} onCheckedChange={setValidateData} />
                          <Label htmlFor="validate-data">Validate data before importing</Label>
                        </div>

                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" onClick={() => setPreviewData([])}>
                            Cancel
                          </Button>
                          <Button onClick={handleImportData} disabled={isImporting}>
                            {isImporting ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Importing...
                              </>
                            ) : (
                              <>Import Data</>
                            )}
                          </Button>
                        </div>

                        {isImporting && (
                          <div className="space-y-2">
                            <Progress value={importProgress} className="h-2" />
                            <p className="text-xs text-center text-muted-foreground">
                              Importing data: {importProgress}% complete
                            </p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row gap-2 border-t pt-4">
          <div className="text-sm text-muted-foreground">
            Need more data for analysis? Use the "Generate Data" button to create random sales records or import from
            external sources.
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
