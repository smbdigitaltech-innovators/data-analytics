"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
  updateProfile,
} from "firebase/auth"
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore"
import { auth, db } from "./firebase"
import { useToast } from "@/components/ui/use-toast"

export type UserRole = "admin" | "user"

export type UserProfile = {
  uid: string
  email: string
  displayName: string
  role: UserRole
  createdAt: string
  lastLogin: string
}

type AuthContextType = {
  user: User | null
  userProfile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string, role?: UserRole) => Promise<void>
  logout: () => Promise<void>
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user)

      if (user) {
        // Fetch user profile from Firestore
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid))
          if (userDoc.exists()) {
            const profile = userDoc.data() as UserProfile
            setUserProfile(profile)

            // Update last login
            await updateDoc(doc(db, "users", user.uid), {
              lastLogin: new Date().toISOString(),
            })
          } else {
            // Create default profile if it doesn't exist
            const defaultProfile: UserProfile = {
              uid: user.uid,
              email: user.email || "",
              displayName: user.displayName || "User",
              role: "user", // Default role
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
            }

            await setDoc(doc(db, "users", user.uid), defaultProfile)
            setUserProfile(defaultProfile)
          }
        } catch (error) {
          console.error("Error fetching user profile:", error)
          toast({
            title: "Error",
            description: "Failed to load user profile",
            variant: "destructive",
          })
        }
      } else {
        setUserProfile(null)
      }

      setLoading(false)
    })

    return unsubscribe
  }, [toast])

  const signIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
      toast({
        title: "Welcome back!",
        description: "You have successfully signed in.",
      })
    } catch (error: any) {
      console.error("Sign in error:", error)
      toast({
        title: "Sign in failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const signUp = async (email: string, password: string, displayName: string, role: UserRole = "user") => {
    try {
      // Validate email format before attempting to create user
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
      if (!emailRegex.test(email)) {
        throw new Error("Invalid email format")
      }

      const { user } = await createUserWithEmailAndPassword(auth, email, password)

      // Update the user's display name
      await updateProfile(user, { displayName })

      // Create user profile in Firestore
      const userProfile: UserProfile = {
        uid: user.uid,
        email: user.email || "",
        displayName,
        role,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
      }

      await setDoc(doc(db, "users", user.uid), userProfile)

      toast({
        title: "Account created!",
        description: "Your account has been successfully created.",
      })
    } catch (error: any) {
      console.error("Sign up error:", error)

      // Provide more specific error messages based on Firebase error codes
      let errorMessage = "Please try again."
      if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email format. Please check your email address."
      } else if (error.code === "auth/email-already-in-use") {
        errorMessage = "This email is already in use. Please use a different email."
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password is too weak. Please use a stronger password."
      } else if (error.message) {
        errorMessage = error.message
      }

      toast({
        title: "Sign up failed",
        description: errorMessage,
        variant: "destructive",
      })
      throw error
    }
  }

  const logout = async () => {
    try {
      await signOut(auth)
      setUser(null)
      setUserProfile(null)
      toast({
        title: "Signed out",
        description: "You have been successfully signed out.",
      })
    } catch (error: any) {
      console.error("Sign out error:", error)
      toast({
        title: "Sign out failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!user || !userProfile) return

    try {
      const updatedProfile = { ...userProfile, ...updates }
      await updateDoc(doc(db, "users", user.uid), updates)
      setUserProfile(updatedProfile)

      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      })
    } catch (error: any) {
      console.error("Profile update error:", error)
      toast({
        title: "Update failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const isAdmin = userProfile?.role === "admin"

  const value = {
    user,
    userProfile,
    loading,
    signIn,
    signUp,
    logout,
    updateUserProfile,
    isAdmin,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
