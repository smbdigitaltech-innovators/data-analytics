"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { salesCollection, onSnapshot, query, orderBy, getDocs } from "./firebase"

// Define types for our sales data
export type SalesDataItem = {
  id: string
  customerId: string
  category: string
  productName: string
  saleDate: string
  salePrice: number
  quantity: number
  region: string
  salesChannel: string
  customerSegment: string
  isEditing?: boolean
}

// Define the context type
type FirebaseContextType = {
  salesData: SalesDataItem[]
  loading: boolean
  error: string | null
  refreshData: () => void
}

// Create the context
const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined)

// Provider component
export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [salesData, setSalesData] = useState<SalesDataItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSalesData = () => {
    setLoading(true)
    setError(null)

    try {
      console.log("Fetching sales data from Firebase...")
      // Create a query against the collection ordered by date
      const q = query(salesCollection, orderBy("saleDate", "desc"))

      // Set up real-time listener
      const unsubscribe = onSnapshot(
        q,
        (querySnapshot) => {
          const sales: SalesDataItem[] = []
          querySnapshot.forEach((doc) => {
            const data = doc.data() as Omit<SalesDataItem, "id">
            sales.push({
              id: doc.id,
              ...data,
              isEditing: false,
            })
          })
          console.log(`Loaded ${sales.length} sales records from Firebase`)
          setSalesData(sales)
          setLoading(false)
        },
        (err) => {
          console.error("Error in real-time listener:", err)
          setError(`Failed to load sales data: ${err.message}. Please check your Firebase security rules.`)
          setLoading(false)

          // If we can't fetch data with real-time listener, try one-time fetch
          fallbackToOneTimeFetch()
        },
      )

      // Return the unsubscribe function
      return unsubscribe
    } catch (err: any) {
      console.error("Error setting up real-time listener:", err)
      setError(`Failed to connect to the database: ${err.message}. Please check your connection.`)
      setLoading(false)

      // If we can't set up real-time listener, try one-time fetch
      fallbackToOneTimeFetch()

      return () => {}
    }
  }

  const fallbackToOneTimeFetch = async () => {
    try {
      console.log("Attempting one-time fetch as fallback...")
      const q = query(salesCollection, orderBy("saleDate", "desc"))
      const querySnapshot = await getDocs(q)

      const sales: SalesDataItem[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data() as Omit<SalesDataItem, "id">
        sales.push({
          id: doc.id,
          ...data,
          isEditing: false,
        })
      })

      console.log(`Loaded ${sales.length} sales records via one-time fetch`)
      setSalesData(sales)
      setLoading(false)

      if (sales.length === 0) {
        setError("No sales data found. Please run the import script.")
      } else {
        setError(null)
      }
    } catch (err: any) {
      console.error("Error in one-time fetch:", err)
      setError(`Failed to load sales data: ${err.message}. Using sample data instead.`)
      provideSampleData()
    }
  }

  const provideSampleData = () => {
    // Provide sample data for demo purposes when Firebase connection fails
    const sampleData: SalesDataItem[] = [
      {
        id: "ORD0001",
        customerId: "CUST9935",
        category: "Painting",
        productName: "Sunset Bliss",
        saleDate: "2025-01-14",
        salePrice: 1520.14,
        quantity: 2,
        region: "South",
        salesChannel: "Online",
        customerSegment: "Small Business",
      },
      {
        id: "ORD0002",
        customerId: "CUST4257",
        category: "Painting",
        productName: "Urban Dreams",
        saleDate: "2024-01-17",
        salePrice: 343.03,
        quantity: 2,
        region: "South",
        salesChannel: "Online",
        customerSegment: "Small Business",
      },
      {
        id: "ORD0003",
        customerId: "CUST7924",
        category: "Mixed Media",
        productName: "Layered Emotions",
        saleDate: "2024-04-22",
        salePrice: 2356.2,
        quantity: 3,
        region: "North",
        salesChannel: "Online",
        customerSegment: "Small Business",
      },
      // Add more sample data as needed
    ]

    setSalesData(sampleData)
    setLoading(false)
    setError("Using sample data. Firebase connection failed. Please check your Firebase security rules.")
  }

  useEffect(() => {
    const unsubscribe = fetchSalesData()
    return () => {
      unsubscribe()
    }
  }, [])

  const refreshData = () => {
    fetchSalesData()
  }

  const value = {
    salesData,
    loading,
    error,
    refreshData,
  }

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>
}

// Custom hook to use the Firebase context
export function useFirebase() {
  const context = useContext(FirebaseContext)
  if (context === undefined) {
    throw new Error("useFirebase must be used within a FirebaseProvider")
  }
  return context
}
