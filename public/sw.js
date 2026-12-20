// Never cache private API, login pages or user images. The app requires connectivity.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
