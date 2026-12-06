import { auth, db } from "./firebase";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export { auth, db };

export async function loginWithEmployeeId(employeeId, pin) {
  const cleanEmployeeId = String(employeeId).trim();

const email = cleanEmployeeId.includes("@")
  ? cleanEmployeeId
  : `${cleanEmployeeId}@kopikakpos.app`;
  const result = await signInWithEmailAndPassword(
    auth,
    email,
    pin
  );

  const userDoc = await getDoc(
    doc(db, "user", result.user.uid)
  );
console.log("DOKUMEN DITEMUKAN:", userDoc.exists());
console.log("ISI DOKUMEN:", userDoc.data());
console.log("UID LOGIN:", result.user.uid);
console.log("EMAIL LOGIN:", result.user.email);

  if (!userDoc.exists()) {
    await signOut(auth);
    throw new Error("Data pegawai tidak ditemukan.");
  }

  const profile = userDoc.data();

  if (profile.active !== true) {
    await signOut(auth);
    throw new Error("Akun pegawai sedang dinonaktifkan.");
  }

  return {
    uid: result.user.uid,
    name: profile.name,
    role: profile.role,
    employee_id: profile.employee_id
  };
}

export async function logoutUser() {
  await signOut(auth);
}