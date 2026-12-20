'use strict';

(() => {
  // Firebase's public web configuration identifies this project, not an admin credential.
  const firebaseConfig = {
    apiKey: 'AIzaSyDxyMDCH8mw7pur9yhrgrYgaBolDeMRXMI',
    authDomain: 'spincup.firebaseapp.com',
    projectId: 'spincup',
    storageBucket: 'spincup.firebasestorage.app',
    messagingSenderId: '1042117243575',
    appId: '1:1042117243575:web:e845d496c9887b6f3f1332',
  };

  const el = id => document.getElementById(id);
  const dialog = el('accountDialog');
  const summary = el('accountSummary');
  const openButton = el('openAccount');
  const form = el('accountForm');
  const mail = el('accountEmail');
  const password = el('accountPassword');
  const confirmation = el('accountConfirmPassword');
  const submit = el('accountSubmit');
  const message = el('accountStatus');
  const connectivity = el('accountConnectivity');
  const sdk = window.DoMiaryFirebaseSDK;
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const localTest = localHost && ['http:', 'https:'].includes(location.protocol);
  const hosted = location.origin === 'https://domiary.web.app';
  const actionSettings = hosted ? {url: 'https://domiary.web.app/'} : undefined;

  // Only serve the account form on loopback or the dedicated HTTPS hosting site.
  if ((!localTest && !hosted) || !sdk) {
    if (location.protocol === 'file:') {
      summary.textContent = 'Aby przetestować konto, otwórz DoMiary! przez localhost.';
    } else if (localTest || hosted) {
      summary.textContent = 'Konto jest niedostępne.';
    } else {
      el('accountSection').hidden = true;
    }
    return;
  }

  let auth;
  let user = null;
  let mode = 'login';
  let ready = false;
  let busy = false;

  function showMessage(text = '', error = false) {
    message.textContent = text;
    message.hidden = !text;
    message.classList.toggle('account-error', error);
  }

  function clearPasswords() {
    password.value = '';
    confirmation.value = '';
  }

  function errorMessage(error) {
    switch (error?.code) {
      case 'auth/invalid-email': return 'Podaj poprawny adres e-mail.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Nieprawidłowy e-mail lub hasło.';
      case 'auth/email-already-in-use':
        return 'Jeśli masz już konto, zaloguj się lub odzyskaj hasło.';
      case 'auth/weak-password': return 'Wybierz silniejsze hasło.';
      case 'auth/network-request-failed': return 'Nie udało się połączyć. Sprawdź dostęp do internetu.';
      case 'auth/too-many-requests': return 'Za dużo prób. Spróbuj ponownie później.';
      case 'auth/user-disabled': return 'Konto jest niedostępne.';
      case 'auth/user-token-expired':
      case 'auth/invalid-user-token': return 'Sesja wygasła. Zaloguj się ponownie.';
      default: return 'Nie udało się wykonać operacji na koncie. Spróbuj ponownie.';
    }
  }

  function render() {
    const signedIn = !!user;
    const verified = !!user?.emailVerified;
    const online = navigator.onLine;
    openButton.disabled = !ready || busy;
    openButton.textContent = signedIn ? 'Zarządzaj kontem' : 'Zaloguj się';
    summary.textContent = !ready ? 'Sprawdzanie sesji…'
      : signedIn ? user.email + (verified ? '' : ' · E-mail niepotwierdzony')
      : 'Kalkulator działa również bez konta.';

    form.hidden = signedIn;
    el('accountDetails').hidden = !signedIn;
    el('accountSignedInEmail').textContent = user?.email ?? '';
    el('accountVerified').textContent = verified ? 'Adres e-mail potwierdzony.' : 'Potwierdź adres e-mail, korzystając z linku w wiadomości.';
    el('accountVerifyActions').hidden = verified;
    el('accountTitle').textContent = signedIn ? 'Konto sędziego' : ({
      login: 'Logowanie',
      register: 'Załóż konto',
      reset: 'Odzyskaj hasło',
    })[mode];
    el('accountPasswordLabel').hidden = mode === 'reset';
    password.required = mode !== 'reset';
    password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    password.minLength = mode === 'register' ? 8 : 0;
    el('accountConfirmLabel').hidden = mode !== 'register';
    confirmation.required = mode === 'register';
    submit.textContent = ({login: 'Zaloguj się', register: 'Załóż konto', reset: 'Wyślij link'})[mode];
    el('accountGoRegister').hidden = mode !== 'login';
    el('accountGoReset').hidden = mode !== 'login';
    el('accountGoLogin').hidden = mode === 'login';
    connectivity.hidden = online;
    submit.disabled = busy || !online || !ready;
    el('accountResend').disabled = busy || !online;
    el('accountCheckVerification').disabled = busy || !online;
    el('accountSignOut').disabled = busy;
    for (const id of ['accountGoRegister', 'accountGoReset', 'accountGoLogin']) el(id).disabled = busy;
  }

  function setMode(next) {
    mode = next;
    clearPasswords();
    showMessage();
    render();
  }

  async function perform(action) {
    if (busy) return;
    busy = true;
    showMessage();
    render();
    try {
      await action();
    } catch (error) {
      showMessage(errorMessage(error), true);
    } finally {
      clearPasswords();
      busy = false;
      render();
    }
  }

  openButton.onclick = () => {
    setMode('login');
    dialog.showModal();
  };
  el('closeAccount').onclick = () => dialog.close();
  dialog.addEventListener('close', clearPasswords);
  el('accountGoRegister').onclick = () => setMode('register');
  el('accountGoReset').onclick = () => setMode('reset');
  el('accountGoLogin').onclick = () => setMode('login');
  window.addEventListener('online', render);
  window.addEventListener('offline', render);

  form.onsubmit = event => {
    event.preventDefault();
    if (busy || !ready || !navigator.onLine || user) return;
    const email = mail.value.trim();
    const secret = password.value;
    if (mode === 'register' && secret !== confirmation.value) {
      showMessage('Hasła muszą być jednakowe.', true);
      confirmation.focus();
      return;
    }
    void perform(async () => {
      if (mode === 'reset') {
        try {
          await sdk.sendPasswordResetEmail(auth, email, actionSettings);
        } catch (error) {
          if (error?.code !== 'auth/user-not-found') throw error;
        }
        showMessage('Jeśli konto istnieje, otrzymasz e-mail z linkiem do zmiany hasła.');
      } else if (mode === 'register') {
        const credential = await sdk.createUserWithEmailAndPassword(auth, email, secret);
        user = credential.user;
        try {
          await sdk.sendEmailVerification(user, actionSettings);
          showMessage('Konto utworzone. Wysłaliśmy wiadomość z linkiem potwierdzającym.');
        } catch {
          showMessage('Konto utworzone. Nie udało się wysłać wiadomości. Użyj przycisku „Wyślij ponownie”.', true);
        }
      } else {
        const credential = await sdk.signInWithEmailAndPassword(auth, email, secret);
        user = credential.user;
        showMessage('Zalogowano.');
      }
    });
  };

  el('accountResend').onclick = () => void perform(async () => {
    if (!user || !navigator.onLine) return;
    await sdk.sendEmailVerification(user, actionSettings);
    showMessage('Wysłano wiadomość z linkiem potwierdzającym.');
  });
  el('accountCheckVerification').onclick = () => void perform(async () => {
    if (!user || !navigator.onLine) return;
    await sdk.reload(user);
    user = auth.currentUser;
    showMessage(user?.emailVerified ? 'Adres e-mail został potwierdzony.' : 'Adres e-mail nadal oczekuje na potwierdzenie.');
  });
  el('accountSignOut').onclick = () => void perform(async () => {
    await sdk.signOut(auth);
    user = null;
    mail.value = '';
    mode = 'login';
    showMessage('Wylogowano.');
  });

  try {
    // The test emulator uses a separate demo project and only accepts a loopback connection.
    const useEmulator = localTest && new URLSearchParams(location.search).get('auth-emulator') === '1';
    const config = useEmulator ? {
      apiKey: 'demo-domiary-key',
      projectId: 'demo-domiary',
      authDomain: 'demo-domiary.firebaseapp.com',
    } : firebaseConfig;
    const app = sdk.initializeApp(config);
    auth = sdk.initializeAuth(app, {
      persistence: [sdk.indexedDBLocalPersistence, sdk.browserLocalPersistence, sdk.browserSessionPersistence],
    });
    if (useEmulator) sdk.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
    auth.languageCode = 'pl';
    sdk.onAuthStateChanged(auth, nextUser => {
      user = nextUser;
      ready = true;
      render();
    });
  } catch {
    summary.textContent = 'Konto jest niedostępne. Kalkulator nadal działa lokalnie.';
  }
})();
