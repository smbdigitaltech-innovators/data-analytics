// Utility function to generate random sales data
import { doc, setDoc, db } from "./firebase"

// Product categories and names
const categories = ["Painting", "Sculpture", "Print", "Photography", "Mixed Media"]
const productNames = {
  Painting: [
    "Sunset Bliss",
    "Urban Dreams",
    "Still Life Delight",
    "Abstract Motion",
    "Drakensberg Majesty",
    "Township Life",
    "Cape Town Harbor",
    "Karoo Landscape",
    "Johannesburg Skyline",
    "African Wildlife",
  ],
  Sculpture: [
    "Bronze Warrior",
    "Marble Grace",
    "Stone Serenity",
    "Zulu Warrior",
    "Metal Fusion",
    "Wooden Spirit",
    "Clay Expressions",
    "Copper Dreams",
    "Iron Strength",
    "Recycled Wonder",
  ],
  Print: [
    "City Vibes",
    "Nature Wonders",
    "Abstract Forms",
    "Johannesburg Skyline",
    "Tribal Patterns",
    "Wildlife Series",
    "Ocean Waves",
    "Mountain Silhouettes",
    "Urban Sketches",
    "Botanical Studies",
  ],
  Photography: [
    "Desert Mirage",
    "Mountain Peaks",
    "City Lights",
    "Cape Town Sunset",
    "Wildlife Portrait",
    "Township Stories",
    "Drakensberg Panorama",
    "Garden Route",
    "Kalahari Sunset",
    "Coastal Memories",
  ],
  "Mixed Media": [
    "Layered Emotions",
    "Fusion Fantasy",
    "Textured Dreams",
    "Cultural Blend",
    "Urban Fragments",
    "Natural Collage",
    "Historical Remix",
    "Fabric and Paint",
    "Paper and Metal",
    "Digital Fusion",
  ],
}

// Regions, sales channels, and customer segments
const regions = ["North", "South", "East", "West"]
const salesChannels = ["Online", "In-Store"]
const customerSegments = ["Corporate", "Small Business", "Consumer"]

// Function to generate a random date between start and end
function randomDate(start: Date, end: Date) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

// Function to generate a random number between min and max
function randomNumber(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min)
}

// Function to generate a random price with realistic values based on category
function randomPrice(category: string) {
  switch (category) {
    case "Painting":
      return Math.round(randomNumber(500, 5000) * 100) / 100
    case "Sculpture":
      return Math.round(randomNumber(800, 6000) * 100) / 100
    case "Print":
      return Math.round(randomNumber(200, 3500) * 100) / 100
    case "Photography":
      return Math.round(randomNumber(300, 5000) * 100) / 100
    case "Mixed Media":
      return Math.round(randomNumber(400, 5500) * 100) / 100
    default:
      return Math.round(randomNumber(300, 4000) * 100) / 100
  }
}

// Generate a single random sale record
export function generateRandomSale(index: number) {
  // Generate a random category
  const category = categories[Math.floor(Math.random() * categories.length)]

  // Generate a random product name from the selected category
  const productName =
    productNames[category as keyof typeof productNames][
      Math.floor(Math.random() * productNames[category as keyof typeof productNames].length)
    ]

  // Generate a random date between Jan 1, 2024 and Dec 31, 2025
  const saleDate = randomDate(new Date(2024, 0, 1), new Date(2025, 11, 31))

  // Format the date as YYYY-MM-DD
  const formattedDate = saleDate.toISOString().split("T")[0]

  // Generate other random fields
  const region = regions[Math.floor(Math.random() * regions.length)]
  const salesChannel = salesChannels[Math.floor(Math.random() * salesChannels.length)]
  const customerSegment = customerSegments[Math.floor(Math.random() * customerSegments.length)]
  const quantity = randomNumber(1, 5)
  const salePrice = randomPrice(category)

  // Generate order ID and customer ID
  const orderId = `ORD${(index + 1).toString().padStart(4, "0")}`
  const customerId = `CUST${randomNumber(1000, 9999)}`

  // Return the sale record
  return {
    id: orderId,
    customerId,
    category,
    productName,
    saleDate: formattedDate,
    salePrice,
    quantity,
    region,
    salesChannel,
    customerSegment,
  }
}

// Generate multiple random sale records
export function generateRandomSales(count: number) {
  const sales = []
  for (let i = 0; i < count; i++) {
    sales.push(generateRandomSale(i))
  }
  return sales
}

// Import random sales data to Firebase
export async function importRandomSalesToFirebase(count: number, onProgress?: (progress: number) => void) {
  const sales = generateRandomSales(count)
  let successCount = 0

  for (let i = 0; i < sales.length; i++) {
    try {
      const sale = sales[i]
      await setDoc(doc(db, "sales", sale.id), sale)
      successCount++

      // Report progress
      if (onProgress) {
        onProgress(Math.round(((i + 1) / sales.length) * 100))
      }
    } catch (error) {
      console.error(`Error adding sale record ${sales[i].id}:`, error)
    }
  }

  return {
    total: sales.length,
    success: successCount,
    failed: sales.length - successCount,
  }
}
