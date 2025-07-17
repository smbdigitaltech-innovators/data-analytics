// Firebase configuration and initialization
import { initializeApp } from "firebase/app"
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  enableIndexedDbPersistence,
} from "firebase/firestore"
import { getAuth } from "firebase/auth"

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDqHnz-18aoMKOE3HsMI93Gu2hdldj9EPI",
  authDomain: "analytics-f9137.firebaseapp.com",
  projectId: "analytics-f9137",
  storageBucket: "analytics-f9137.firebasestorage.app",
  messagingSenderId: "158774125825",
  appId: "1:158774125825:web:a1fc8006571354431f2700",
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)
const auth = getAuth(app)

// Enable offline persistence when possible (improves performance and reliability)
try {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === "failed-precondition") {
      console.warn("Multiple tabs open, persistence can only be enabled in one tab at a time.")
    } else if (err.code === "unimplemented") {
      console.warn("The current browser does not support all of the features required to enable persistence")
    }
  })
} catch (err) {
  console.warn("Error enabling offline persistence:", err)
}

// Collection references
const salesCollection = collection(db, "sales")

// Export Firebase services and references
export {
  db,
  app,
  auth,
  salesCollection,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
}
