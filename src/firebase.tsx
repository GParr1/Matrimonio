import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; // 1. Importa l'autenticazione

const firebaseConfig = {
    apiKey: "AIzaSyBmCMVTEpI_2W7CRnmZwqEI2lSIXg3QACQ",
    authDomain: "matrimonio-dce46.firebaseapp.com",
    projectId: "matrimonio-dce46",
    storageBucket: "matrimonio-dce46.firebasestorage.app",
    messagingSenderId: "794941746506",
    appId: "1:794941746506:web:4a66bab83104ae4b7a25b3",
    measurementId: "G-SE57E4E4Q3"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app); // 2. Esporta il modulo Auth
