const CACHE_NAME = 'nasab-cache-v1.1'; // تم تغيير الإصدار لضمان التحديث
// قائمة الأصول الأساسية التي يجب تخزينها مؤقتاً
const urlsToCache = [
    './', // يشير إلى ملف index.html
    'manifest.json',
    // الأصول الخارجية الأساسية لعمل التطبيق
    'https://cdn.tailwindcss.com',
    'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap',
    'https://fonts.gstatic.com/s/amiri/v27/HDN_JmZH_WkRmwF7H6C_t8XwE2uI0R8.woff2', // رابط خط Amiri الفعلي
    'https://fonts.gstatic.com/s/amiri/v27/HDN_JmZH_WkRmwF7H6C_t8XwE2uI0Rs.woff2', 
    'https://fonts.gstatic.com/s/amiri/v27/HDN_JmZH_WkRmwF7H6C_t8XwE2uI0Rw.woff2', 
];

// حدث التثبيت: تخزين الأصول الأساسية
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache and cached files');
                return cache.addAll(urlsToCache);
            })
            .catch(err => {
                console.error('Failed to cache assets:', err);
            })
    );
    self.skipWaiting(); // تفعيل العامل الجديد فوراً
});

// حدث الجلب: استراتيجية Cache-First
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // 1. إذا كان العنصر موجوداً في الذاكرة المؤقتة، قم بتقديمه
                if (response) {
                    return response;
                }
                
                // 2. إذا لم يكن موجوداً، قم بجلبه من الشبكة
                return fetch(event.request)
                    .then(networkResponse => {
                        // حاول تخزين الاستجابة الجديدة مؤقتاً (للمحتوى الديناميكي أو العابر)
                        return caches.open(CACHE_NAME).then(cache => {
                            // التحقق من نوع الاستجابة ومن حالتها قبل التخزين
                            if (networkResponse.status === 200 && networkResponse.type === 'basic' || networkResponse.url.includes('fonts.gstatic.com')) {
                                cache.put(event.request, networkResponse.clone());
                            }
                            return networkResponse;
                        });
                    })
                    .catch(() => {
                        // يمكن هنا إرجاع صفحة خطأ مخصصة في حال فشل الجلب من الشبكة
                        console.log('Fetch failed, request not in cache.');
                    });
            })
    );
});

// حدث التفعيل: إزالة ملفات الذاكرة المؤقتة القديمة
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        // حذف الذاكرة المؤقتة غير المستخدمة
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    return self.clients.claim(); // التأكد من تفعيل العامل الجديد فوراً
});
