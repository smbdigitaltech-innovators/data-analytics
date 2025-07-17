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

console.log(`
To fix the "Missing or insufficient permissions" error, you need to update your Firebase security rules.

1. Go to the Firebase Console: https://console.firebase.google.com/
2. Select your project: ${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "your-project"}
3. In the left sidebar, click on "Firestore Database"
4. Click on the "Rules" tab
5. Replace the current rules with the following:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      // Allow read/write access for development
      // WARNING: These rules are insecure and should be updated before production use
      allow read, write: if true;
    }
  }
}

6. Click "Publish"

This will allow your application to read and write data to Firestore.
For production, you should implement proper authentication and more restrictive rules.
`)

console.log("\nAlternatively, you can use the sample data provided in the application for demonstration purposes.")
