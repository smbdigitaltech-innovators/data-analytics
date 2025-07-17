import { initializeApp } from "firebase/app"
import { getFirestore, collection, doc, setDoc } from "firebase/firestore"

// Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

// Sample sales data
const initialSalesData = [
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
  {
    id: "ORD0004",
    customerId: "CUST2584",
    category: "Print",
    productName: "City Vibes",
    saleDate: "2024-03-20",
    salePrice: 1233.51,
    quantity: 3,
    region: "North",
    salesChannel: "Online",
    customerSegment: "Corporate",
  },
  {
    id: "ORD0005",
    customerId: "CUST2291",
    category: "Print",
    productName: "City Vibes",
    saleDate: "2024-11-05",
    salePrice: 1469.7,
    quantity: 1,
    region: "West",
    salesChannel: "Online",
    customerSegment: "Corporate",
  },
  {
    id: "ORD0006",
    customerId: "CUST4733",
    category: "Mixed Media",
    productName: "Layered Emotions",
    saleDate: "2024-02-28",
    salePrice: 3217.47,
    quantity: 3,
    region: "South",
    salesChannel: "Online",
    customerSegment: "Consumer",
  },
  {
    id: "ORD0007",
    customerId: "CUST6977",
    category: "Print",
    productName: "Nature Wonders",
    saleDate: "2024-03-13",
    salePrice: 1317.4,
    quantity: 1,
    region: "West",
    salesChannel: "In-Store",
    customerSegment: "Corporate",
  },
  {
    id: "ORD0008",
    customerId: "CUST5010",
    category: "Sculpture",
    productName: "Bronze Warrior",
    saleDate: "2024-06-30",
    salePrice: 1205.63,
    quantity: 3,
    region: "North",
    salesChannel: "Online",
    customerSegment: "Small Business",
  },
  {
    id: "ORD0009",
    customerId: "CUST4752",
    category: "Sculpture",
    productName: "Bronze Warrior",
    saleDate: "2024-07-13",
    salePrice: 1495.75,
    quantity: 5,
    region: "South",
    salesChannel: "In-Store",
    customerSegment: "Consumer",
  },
  {
    id: "ORD0010",
    customerId: "CUST9179",
    category: "Painting",
    productName: "Still Life Delight",
    saleDate: "2024-07-24",
    salePrice: 1485.16,
    quantity: 2,
    region: "East",
    salesChannel: "Online",
    customerSegment: "Small Business",
  },
  {
    id: "ORD0011",
    customerId: "CUST3845",
    category: "Photography",
    productName: "Cape Town Sunset",
    saleDate: "2024-08-05",
    salePrice: 950.25,
    quantity: 1,
    region: "South",
    salesChannel: "Online",
    customerSegment: "Consumer",
  },
  {
    id: "ORD0012",
    customerId: "CUST7612",
    category: "Mixed Media",
    productName: "Township Life",
    saleDate: "2024-09-18",
    salePrice: 2850.75,
    quantity: 2,
    region: "East",
    salesChannel: "In-Store",
    customerSegment: "Corporate",
  },
  {
    id: "ORD0013",
    customerId: "CUST2198",
    category: "Painting",
    productName: "Drakensberg Majesty",
    saleDate: "2024-10-02",
    salePrice: 3750.5,
    quantity: 1,
    region: "North",
    salesChannel: "Online",
    customerSegment: "Small Business",
  },
  {
    id: "ORD0014",
    customerId: "CUST5423",
    category: "Sculpture",
    productName: "Zulu Warrior",
    saleDate: "2024-11-15",
    salePrice: 4250.0,
    quantity: 1,
    region: "South",
    salesChannel: "In-Store",
    customerSegment: "Corporate",
  },
  {
    id: "ORD0015",
    customerId: "CUST8901",
    category: "Print",
    productName: "Johannesburg Skyline",
    saleDate: "2024-12-10",
    salePrice: 875.3,
    quantity: 3,
    region: "North",
    salesChannel: "Online",
    customerSegment: "Consumer",
  },
]

// Function to seed the database
async function seedDatabase() {
  console.log("Starting to seed Firestore database with sample sales data...")

  try {
    // Get a reference to the sales collection
    const salesCollection = collection(db, "sales")

    // Add each sales record to Firestore
    for (const sale of initialSalesData) {
      await setDoc(doc(salesCollection, sale.id), sale)
      console.log(`Added sale record: ${sale.id}`)
    }

    console.log("Database seeding completed successfully!")
    console.log(`Total records added: ${initialSalesData.length}`)
  } catch (error) {
    console.error("Error seeding database:", error)
  }
}

// Execute the seeding function
seedDatabase()
