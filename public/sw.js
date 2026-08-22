self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: '🔔 Nuevo pedido online',
      body: 'Revisa el pedido',
      url: '/admin?section=pedidos',
    };
  }

  const notificationOptions = {
    body: payload.body || 'Revisa el pedido',
    icon: '/next.svg',
    badge: '/next.svg',
    tag: payload.tag || 'new-order',
    data: {
      url: payload.url || '/admin?section=pedidos',
    },
    requireInteraction: true,
    actions: [{ action: 'open', title: 'Revisa el pedido' }],
  };

  event.waitUntil(self.registration.showNotification(payload.title || '🔔 Nuevo pedido online', notificationOptions));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/admin?section=pedidos';
  const targetUrl = new URL(url, self.location.origin).toString();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if (client.url === targetUrl || client.url === `${targetUrl}/`) {
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    }),
  );
});
