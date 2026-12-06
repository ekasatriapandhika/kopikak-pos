import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBzys7JOoIzR3GOx1l6Gpborh-RdhHAX1g",
  authDomain: "kopikak-b473e.firebaseapp.com",
  projectId: "kopikak-b473e",
  storageBucket: "kopikak-b473e.firebasestorage.app",
  messagingSenderId: "91551426798",
  appId: "1:91551426798:web:ee6e4c6af04eca56a82bff"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, "default");