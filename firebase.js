// firebase.js (तुमच्या रूट फोल्डरमध्ये)
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // Firestore साठी
import { getDatabase } from "firebase/database"; // Realtime Database साठी
import { getStorage } from "firebase/storage"; // Storage साठी
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "firebase/auth";
// import AsyncStorage from "@react-native-async-storage/async-storage"; // Expo Web साठी याची गरज नाही

let app;
let db;
let auth;
let storage;
let rtdb; // Realtime Database साठी

// Firebase App आधीपासून इनिशियलाइझ झाले आहे की नाही ते तपासा
if (!getApps().length) {
  // तुमच्या दिलेल्या firebaseConfig चा वापर करत आहे
  const firebaseConfig = {
    apiKey: "AIzaSyAKIbhlRVHWw8WfVMIKfAbp5TtvDYyL5Dw",
    authDomain: "aaplishala-c67bc.firebaseapp.com",
    databaseURL: "https://aaplishala-c67bc-default-rtdb.firebaseio.com/",
    projectId: "aaplishala-c67bc",
    storageBucket: "aaplishala-c67bc.appspot.com",
    messagingSenderId: "449579921777",
    appId: "1:449579921777:android:455cdfb1dd906797e446d0",
  };
  app = initializeApp(firebaseConfig);
} else {
  app = getApp(); // आधीपासून इनिशियलाइझ झालेले ऍप मिळवा
}

// Firebase सेवा इनिशियलाइझ करा
db = getFirestore(app); // Firestore साठी
rtdb = getDatabase(app); // Realtime Database साठी
storage = getStorage(app); // Storage साठी
auth = getAuth(app); // Auth साठी

export { app, db, rtdb, storage, auth };
