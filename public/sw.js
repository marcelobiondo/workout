// Never cache private API, login pages or user images. The app requires connectivity.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// A push must always be user-visible. Payloads never execute code.
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const title=typeof data.title==='string'?data.title:'Workout';
 const body=typeof data.body==='string'?data.body:'Você tem um novo lembrete.';
 let url='/';try{const u=new URL(data.url||'/',self.location.origin);if(u.origin===self.location.origin)url=u.pathname+u.search}catch{}
 event.waitUntil(self.registration.showNotification(title,{body,icon:'/icon-192.png',badge:'/icon-192.png',tag:typeof data.tag==='string'?data.tag:'notification',data:{url}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  let url=new URL('/',self.location.origin);try{const candidate=new URL(event.notification.data?.url||'/',self.location.origin);if(candidate.origin===self.location.origin)url=candidate}catch{}
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const current=windows.find(c=>new URL(c.url).origin===self.location.origin);
  if(current){if(current.url!==url.href)await current.navigate(url.href);return current.focus()}
  return self.clients.openWindow(url.href)
 })());
});
