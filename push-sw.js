/*
 * Background notifications. Loaded by the app's service worker (workbox importScripts).
 *
 * A push from the server carries no text. When it arrives this decides what to show from a tiny hint the app stored on
 * this phone (the language, and the moments a medicine reminder is due: times only, never names). So the lock screen
 * says "a reminder is due", not which medicine, and the push service never sees any of it.
 */
const HINT_CACHE = 'angel-hint';
const DUE_WINDOW_MS = 12 * 60 * 1000;

const TEXT = {
  en: {
    title: 'littleAngel',
    dueTitle: '💊 Reminder',
    dueBody: 'A reminder is due. Open littleAngel to see which.',
    care: [
      'Awake in the quiet hours? You are not alone. You are doing a good job. 💗',
      'The night feels long, but it does pass. Morning is coming.',
      'Tired is not failing. Drink some water and be gentle with yourself tonight.',
      'If it all feels too heavy, it is okay to ask someone for help.',
      'You are doing the hardest shift, and doing it with love. Thank you.',
      'Rest your eyes when the baby sleeps. Sleep is a kind of care.',
    ],
  },
  ar: {
    title: 'littleAngel',
    dueTitle: '💊 تذكير',
    dueBody: 'موعد تذكير. افتح littleAngel لتعرف التفاصيل.',
    care: [
      'مستيقظة في ساعات الهدوء؟ لستِ وحدك، وأنتِ تقومين بعمل رائع. 💗',
      'الليل يبدو طويلاً لكنه يمرّ. قريباً يأتي الصباح.',
      'التعب ليس فشلاً. اشربي ماء وكوني لطيفة مع نفسك الليلة.',
      'إن بدا كل شيء ثقيلاً، فلا بأس أن تطلبي المساعدة من أحد.',
      'أنتِ في أصعب مناوبة وتؤدينها بحب. شكراً لكِ.',
      'أغمضي عينيك حين ينام الطفل. النوم نوع من الرعاية.',
    ],
  },
};

async function readHint() {
  try {
    const cache = await caches.open(HINT_CACHE);
    const res = await cache.match('hint');
    return res ? await res.json() : {};
  } catch {
    return {};
  }
}

async function show() {
  const hint = await readHint();
  const lang = hint.lang === 'ar' ? 'ar' : 'en';
  const t = TEXT[lang];
  const now = Date.now();
  const dues = Array.isArray(hint.dues) ? hint.dues : [];
  const due = dues.some((x) => typeof x === 'number' && Math.abs(now - x) <= DUE_WINDOW_MS);
  const options = {
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    data: { url: './' },
  };
  if (due) {
    await self.registration.showNotification(t.dueTitle, { ...options, body: t.dueBody, tag: 'due' });
  } else {
    await self.registration.showNotification(t.title, { ...options, body: t.care[Math.floor(now / 3600000) % t.care.length], tag: 'care' });
  }
}

self.addEventListener('push', (event) => {
  // every push must show something (browsers require it); never throw
  event.waitUntil(show().catch(() => self.registration.showNotification('littleAngel', { body: '💗', tag: 'care' })));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    }),
  );
});
