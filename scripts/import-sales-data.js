import { initializeApp } from "firebase/app"
import { getFirestore, collection, doc, setDoc } from "firebase/firestore"
import * as dotenv from "dotenv"

// Load environment variables
dotenv.config()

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

// Parse the sales data
const rawData = `Order ID	Customer ID	Product Category	Product Name	Sale Date	Sale Price	Quantity	Region	Sales Channel	Customer Segment
ORD0001	CUST9935	Painting	Sunset Bliss	2025-01-14	1520.14	2	South	Online	Small Business
ORD0002	CUST4257	Painting	Urban Dreams	2024-01-17	343.03	2	South	Online	Small Business
ORD0003	CUST7924	Mixed Media	Layered Emotions	2024-04-22	2356.2	3	North	Online	Small Business
ORD0004	CUST2584	Print	City Vibes	2024-03-20	1233.51	3	North	Online	Corporate
ORD0005	CUST2291	Print	City Vibes	2024-11-05	1469.7	1	West	Online	Corporate
ORD0006	CUST4733	Mixed Media	Layered Emotions	2025-02-28	3217.47	3	South	Online	Consumer
ORD0007	CUST6977	Print	Nature Wonders	2025-03-13	1317.4	1	West	In-Store	Corporate
ORD0008	CUST5010	Sculpture	Bronze Warrior	2024-06-30	1205.63	3	North	Online	Small Business
ORD0009	CUST4752	Sculpture	Bronze Warrior	2024-07-13	1495.75	5	South	In-Store	Consumer
ORD0010	CUST9179	Painting	Still Life Delight	2024-07-24	1485.16	2	East	Online	Small Business
ORD0011	CUST8019	Photography	Desert Mirage	2024-08-22	885.78	2	South	In-Store	Small Business
ORD0012	CUST2796	Mixed Media	Layered Emotions	2024-07-04	1252.74	2	West	Online	Consumer
ORD0013	CUST8668	Sculpture	Stone Serenity	2024-03-22	4001.98	4	North	In-Store	Corporate
ORD0014	CUST6573	Mixed Media	Layered Emotions	2024-10-10	4331.74	1	North	In-Store	Small Business
ORD0015	CUST2743	Painting	Still Life Delight	2024-08-10	959.16	1	East	Online	Small Business
ORD0016	CUST9689	Print	Abstract Forms	2024-09-16	3123.06	2	East	Online	Small Business
ORD0017	CUST4946	Painting	Still Life Delight	2024-09-07	293.49	3	East	Online	Consumer
ORD0018	CUST8787	Mixed Media	Fusion Fantasy	2024-02-13	3713.16	1	South	Online	Small Business
ORD0019	CUST4295	Mixed Media	Fusion Fantasy	2024-05-15	2732.83	5	West	Online	Small Business
ORD0020	CUST4681	Print	City Vibes	2024-12-09	3319.41	4	West	Online	Consumer
ORD0021	CUST1964	Painting	Still Life Delight	2024-01-11	3023.88	2	South	Online	Consumer
ORD0022	CUST8953	Sculpture	Marble Grace	2024-01-17	4326.25	1	South	In-Store	Small Business
ORD0023	CUST7669	Sculpture	Stone Serenity	2024-03-08	3672.09	5	West	Online	Corporate
ORD0024	CUST1887	Sculpture	Marble Grace	2024-02-19	3363.12	3	West	In-Store	Corporate
ORD0025	CUST9786	Painting	Sunset Bliss	2024-07-25	3695.43	1	South	Online	Consumer
ORD0026	CUST2604	Photography	Mountain Peaks	2024-08-04	1080.74	4	South	Online	Corporate
ORD0027	CUST8886	Painting	Sunset Bliss	2024-02-17	4646.56	2	South	In-Store	Corporate
ORD0028	CUST5673	Sculpture	Bronze Warrior	2024-01-31	990.26	1	West	In-Store	Corporate
ORD0029	CUST5861	Photography	Desert Mirage	2025-01-09	4978.03	5	West	Online	Consumer
ORD0030	CUST8811	Sculpture	Marble Grace	2024-10-23	3731.54	1	East	Online	Consumer
ORD0031	CUST2113	Mixed Media	Fusion Fantasy	2024-01-30	4811.74	1	South	Online	Small Business
ORD0032	CUST2343	Sculpture	Bronze Warrior	2024-03-02	4719.66	5	South	Online	Small Business
ORD0033	CUST6147	Photography	Desert Mirage	2024-10-25	2913.09	3	East	Online	Small Business
ORD0034	CUST1152	Sculpture	Bronze Warrior	2024-07-21	828.22	3	West	In-Store	Consumer
ORD0035	CUST6718	Photography	Desert Mirage	2024-10-15	4981.26	1	South	In-Store	Consumer
ORD0036	CUST5905	Painting	Abstract Motion	2024-07-08	1567.94	4	East	Online	Small Business
ORD0037	CUST4450	Painting	Abstract Motion	2024-05-15	754.06	1	South	In-Store	Corporate
ORD0038	CUST2512	Print	Nature Wonders	2024-12-17	3244.34	3	West	In-Store	Consumer
ORD0039	CUST8239	Photography	City Lights	2024-01-23	217.02	2	East	Online	Small Business
ORD0040	CUST3426	Mixed Media	Layered Emotions	2024-10-14	246.41	1	South	Online	Corporate
ORD0041	CUST5088	Photography	Mountain Peaks	2024-01-22	1679.64	1	East	Online	Small Business
ORD0042	CUST3900	Painting	Still Life Delight	2025-02-03	2887.44	4	South	Online	Consumer
ORD0043	CUST3608	Photography	Mountain Peaks	2024-04-01	3735.51	3	West	Online	Corporate
ORD0044	CUST6728	Painting	Urban Dreams	2025-03-22	385.88	4	South	Online	Corporate
ORD0045	CUST2137	Print	Nature Wonders	2024-04-24	313.59	2	West	In-Store	Corporate
ORD0046	CUST5279	Print	City Vibes	2024-11-24	2645.15	5	East	Online	Consumer
ORD0047	CUST6139	Sculpture	Stone Serenity	2024-05-15	383.63	5	West	In-Store	Small Business
ORD0048	CUST8144	Photography	Desert Mirage	2024-09-18	755.1	5	South	In-Store	Consumer
ORD0049	CUST5920	Painting	Abstract Motion	2024-07-05	2270.23	3	East	Online	Small Business
ORD0050	CUST7888	Mixed Media	Layered Emotions	2024-12-07	2160.29	4	East	Online	Consumer`

// Function to parse the tab-separated data
function parseTabSeparatedData(data) {
  const lines = data.trim().split("\n")
  const headers = lines[0].split("\t")

  return lines.slice(1).map((line) => {
    const values = line.split("\t")
    const record = {}

    headers.forEach((header, index) => {
      let value = values[index] ? values[index].trim() : ""

      // Convert numeric values
      if (header === "Sale Price") {
        value = Number.parseFloat(value)
      } else if (header === "Quantity") {
        value = Number.parseInt(value, 10)
      }

      // Convert header to camelCase for consistency with existing code
      let key = header.replace(/\s(.)/g, ($1) => $1.toUpperCase()).replace(/\s/g, "")
      key = key.charAt(0).toLowerCase() + key.slice(1)

      // Map the headers to the expected field names in Firestore
      const fieldMap = {
        orderID: "id",
        customerID: "customerId",
        productCategory: "category",
        productName: "productName",
        saleDate: "saleDate",
        salePrice: "salePrice",
        quantity: "quantity",
        region: "region",
        salesChannel: "salesChannel",
        customerSegment: "customerSegment",
      }

      record[fieldMap[key] || key] = value
    })

    return record
  })
}

// Parse the data
const salesData = parseTabSeparatedData(rawData)

// Function to import data to Firestore
async function importToFirestore() {
  console.log("Starting to import sales data to Firestore...")

  try {
    // Get a reference to the sales collection
    const salesCollection = collection(db, "sales")

    // Add each sales record to Firestore
    for (const sale of salesData) {
      await setDoc(doc(salesCollection, sale.id), sale)
      console.log(`Added sale record: ${sale.id}`)
    }

    console.log("Data import completed successfully!")
    console.log(`Total records added: ${salesData.length}`)
  } catch (error) {
    console.error("Error importing data:", error)
    console.error("Error details:", error.message)

    if (error.code === "permission-denied") {
      console.error("\n*** PERMISSION DENIED ERROR ***")
      console.error("You need to update your Firebase security rules to allow write access.")
      console.error("Please run: node scripts/update-firebase-rules.js")
      console.error("This will provide instructions on how to update your Firebase security rules.")
    }
  }
}

// Execute the import function
importToFirestore()
