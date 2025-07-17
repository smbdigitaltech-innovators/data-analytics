// This script creates demo users for testing the authentication system
// Run this script to create an admin user and a general user

import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth"
import { doc, setDoc } from "firebase/firestore"
import { auth, db } from "../lib/firebase"

async function createDemoUsers() {
  console.log("Creating demo users...")

  try {
    // Create admin user
    const adminCredential = await createUserWithEmailAndPassword(auth, "admin@demo.com", "admin123456")

    await updateProfile(adminCredential.user, {
      displayName: "Admin User",
    })

    await setDoc(doc(db, "users", adminCredential.user.uid), {
      uid: adminCredential.user.uid,
      email: "admin@demo.com",
      displayName: "Admin User",
      role: "admin",
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    })

    console.log("Admin user created successfully!")
    console.log("Email: admin@demo.com")
    console.log("Password: admin123456")

    // Create general user
    const userCredential = await createUserWithEmailAndPassword(auth, "user@demo.com", "user123456")

    await updateProfile(userCredential.user, {
      displayName: "General User",
    })

    await setDoc(doc(db, "users", userCredential.user.uid), {
      uid: userCredential.user.uid,
      email: "user@demo.com",
      displayName: "General User",
      role: "user",
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    })

    console.log("General user created successfully!")
    console.log("Email: user@demo.com")
    console.log("Password: user123456")

    console.log("Demo users created successfully!")
  } catch (error) {
    console.error("Error creating demo users:", error)
  }
}

createDemoUsers()
