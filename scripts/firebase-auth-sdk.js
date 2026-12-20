// Bundle only the browser app and email/password authentication APIs.
// This development entry point is not loaded by the application directly.
export {initializeApp} from 'firebase/app';
export {
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  reload,
  signOut,
  connectAuthEmulator,
} from 'firebase/auth';
