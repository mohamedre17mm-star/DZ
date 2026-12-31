import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, generateDocId } from './firebase';

const VISIT_SESSION_KEY = 'dz_booking_visit_logged';
const INSTALL_STORAGE_KEY = 'dz_booking_pwa_install_logged';

export async function recordVisitOncePerSession(): Promise<void> {
  try {
    if (sessionStorage.getItem(VISIT_SESSION_KEY) === '1') return;
    sessionStorage.setItem(VISIT_SESSION_KEY, '1');
    const id = generateDocId('vis');
    await setDoc(doc(db, 'analyticsEvents', id), {
      type: 'visit',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Silent telemetry failure should never interrupt visitors
  }
}

export async function recordPwaInstallOnce(): Promise<void> {
  try {
    if (localStorage.getItem(INSTALL_STORAGE_KEY) === '1') return;
    localStorage.setItem(INSTALL_STORAGE_KEY, '1');
    const id = generateDocId('pwa');
    await setDoc(doc(db, 'analyticsEvents', id), {
      type: 'pwa_install',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Silent telemetry failure should never interrupt visitors
  }
}
