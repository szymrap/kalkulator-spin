'use strict';

(() => {
  const install = document.getElementById('installApp');
  const installSection = document.getElementById('installSection');
  const advice = document.getElementById('installAdvice');
  const instructions = document.getElementById('installInstructions');
  const status = document.getElementById('pwaStatus');
  const version = document.querySelector('meta[name="application-version"]').content;
  if (location.protocol === 'file:' || !('serviceWorker' in navigator)) return;

  const standalone = matchMedia('(display-mode: standalone)');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const safariMac = !ios && /Mac/.test(navigator.platform)
    && /Version\/(?:1[7-9]|[2-9]\d)\b.*Safari\//.test(navigator.userAgent)
    && !/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);
  const manual = ios || safariMac;
  let deferredPrompt;
  let installed = false;
  let registration;
  let checking = false;
  let updateAvailable = false;

  function isStandalone() {
    return standalone.matches || navigator.standalone === true;
  }

  function showInstall() {
    const available = !installed && !isStandalone() && (deferredPrompt || manual);
    installSection.hidden = !available;
    install.hidden = !available;
    advice.hidden = !available;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    showInstall();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = undefined;
    showInstall();
  });
  standalone.addEventListener?.('change', showInstall);

  install.addEventListener('click', async () => {
    if (deferredPrompt) {
      const prompt = deferredPrompt;
      deferredPrompt = undefined;
      install.disabled = true;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') installed = true;
      } catch {
        // The browser may have already handled or dismissed this prompt.
      } finally {
        install.disabled = false;
        showInstall();
      }
      return;
    }
    if (!manual) return;
    document.getElementById('installSteps').textContent = ios
      ? 'Otwórz tę stronę w Safari, wybierz Udostępnij, następnie Dodaj do ekranu początkowego. Jeśli widzisz opcję Otwórz jako aplikację internetową, włącz ją i kliknij Dodaj.'
      : 'W Safari wybierz Plik → Dodaj do Docka, po czym zatwierdź instalację.';
    document.getElementById('installDataNote').textContent =
      'Jeśli masz zapisane zawody w przeglądarce, zakończ bieżący ranking przed przeniesieniem danych. Wyeksportuj archiwum JSON i wczytaj je w zainstalowanej aplikacji.';
    instructions.showModal();
  });
  showInstall();

  function showStatus(message) {
    if (updateAvailable) {
      status.textContent = 'Dostępna aktualizacja. Aby ją włączyć, zamknij wszystkie okna kalkulatora i otwórz go ponownie.';
    } else {
      status.textContent = message;
    }
    status.hidden = !status.textContent;
  }

  async function checkOffline() {
    if (checking) return;
    const worker = navigator.serviceWorker.controller;
    if (!worker) return;
    checking = true;
    const channel = new MessageChannel();
    try {
      const result = await new Promise(resolve => {
        const timeout = setTimeout(() => resolve(null), 30000);
        channel.port1.onmessage = event => {
          clearTimeout(timeout);
          resolve(event.data);
        };
        worker.postMessage({type: 'offline-status'}, [channel.port2]);
      });
      if (result?.ready && result.version === version) {
        showStatus('');
      } else {
        showStatus('Tryb offline nie jest gotowy. Otwórz kalkulator z dostępem do internetu.');
      }
    } catch {
      showStatus('Nie udało się potwierdzić gotowości do pracy offline.');
    } finally {
      channel.port1.close();
      checking = false;
      if (navigator.serviceWorker.controller !== worker) void checkOffline();
    }
  }

  function watch(worker) {
    if (!worker) return;
    const changed = () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        updateAvailable = true;
        showStatus('');
      } else if (worker.state === 'redundant' && !navigator.serviceWorker.controller) {
        showStatus('Nie udało się przygotować trybu offline. Spróbuj ponownie z dostępem do internetu.');
      }
    };
    worker.addEventListener('statechange', changed);
    changed();
  }

  async function checkUpdate() {
    if (!registration || !navigator.onLine) return;
    try {
      await registration.update();
    } catch {
      // The active version remains available when the network is interrupted.
    }
    void checkOffline();
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    updateAvailable = false;
    void checkOffline();
  });
  window.addEventListener('online', checkUpdate);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void checkUpdate();
  });

  async function register() {
    if (!navigator.serviceWorker.controller) showStatus('Przygotowywanie do pracy offline…');
    try {
      const existing = await navigator.serviceWorker.getRegistration();
      registration = existing?.scope === new URL('./', location.href).href
        ? existing
        : await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'});
      registration.addEventListener('updatefound', () => watch(registration.installing));
      watch(registration.installing);
      if (registration.waiting) watch(registration.waiting);
      void checkOffline();
      if (existing === registration) void checkUpdate();
    } catch {
      showStatus('Tryb offline jest niedostępny. Kalkulator nadal działa w przeglądarce.');
    }
  }

  void register();
})();
