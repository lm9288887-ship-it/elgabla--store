# دليل منتجات متجر الجبلاوي

البيانات الحالية موجودة داخل مصفوفة `products` في `index.html`. يوجد حاليًا أربعة هوديز، وكل قطعة لها مساران لصورتين بصيغة WebP:

| المنتج | التصنيف الحالي | صورة الأمام | صورة الخلف |
|---|---|---|---|
| Heather Grey Oversized Hoodie | رجالي | `assets/hoodies/heather-grey-front.webp` | `assets/hoodies/heather-grey-back.webp` |
| Royal Blue Oversized Hoodie | رجالي | `assets/hoodies/royal-blue-front.webp` | `assets/hoodies/royal-blue-back.webp` |
| Mauve / Dusty Rose Oversized Hoodie | رجالي | `assets/hoodies/mauve-rose-front.webp` | `assets/hoodies/mauve-rose-back.webp` |
| Forest Green Oversized Hoodie | رجالي | `assets/hoodies/forest-green-front.webp` | `assets/hoodies/forest-green-back.webp` |

## قواعد تعديل المنتجات

- كل منتج يحتاج `id` فريدًا، و`name`، و`cat`، و`price`، و`desc`، و`image`.
- استخدم `backImage` عند توفر صورة خلفية فعلية.
- السعر الحالي `null` عمدًا؛ لا تستبدله برقم قبل اعتماد السعر الحقيقي.
- الصور محفوظة داخل `assets/hoodies/` ويجب استخدام مسارات نسبية تبدأ بـ`./assets/hoodies/` حتى تعمل تحت مسار GitHub Pages الخاص بالمستودع.
- التصنيفات الأخرى موجودة كفلاتر واجهة، لكن لا توجد لها منتجات مؤكدة في بيانات المشروع الحالية؛ لا تضف منتجات غير مزودة ببيانات وصور حقيقية.

## السلة والطلبات

السلة والمفضلة محفوظتان في `localStorage` داخل متصفح الزائر. إرسال الطلب عبر WhatsApp غير متاح حتى إضافة أسعار مؤكدة ورقم المتجر في `STORE_CONFIG.whatsapp`. لا توجد قاعدة بيانات أو مخزون مركزي أو دفع إلكتروني.
