# دليل منتجات متجر الجبلاوي

بيانات المنتجات المعتمدة حاليًا موجودة داخل مصفوفة `products` في `index.html`. المجموعة الحالية تضم أربعة هوديز رجالي، ولكل قطعة صورة أمامية وخلفية فعلية بصيغة WebP.

| المنتج | المعرّف | التصنيف | صورة الأمام | صورة الخلف |
|---|---:|---|---|---|
| Heather Grey Oversized Hoodie | 101 | رجالي | `./assets/hoodies/heather-grey-front.webp` | `./assets/hoodies/heather-grey-back.webp` |
| Royal Blue Oversized Hoodie | 102 | رجالي | `./assets/hoodies/royal-blue-front.webp` | `./assets/hoodies/royal-blue-back.webp` |
| Mauve / Dusty Rose Oversized Hoodie | 103 | رجالي | `./assets/hoodies/mauve-rose-front.webp` | `./assets/hoodies/mauve-rose-back.webp` |
| Forest Green Oversized Hoodie | 104 | رجالي | `./assets/hoodies/forest-green-front.webp` | `./assets/hoodies/forest-green-back.webp` |

## قواعد تعديل المنتجات

- كل منتج يحتاج `id` فريدًا، و`name`، و`cat`، و`price`، و`desc`، و`image`.
- استخدم `backImage` عند توفر صورة خلفية حقيقية.
- كل المسارات تبدأ بـ`./assets/hoodies/`، مع الالتزام بحالة الأحرف تمامًا؛ GitHub Pages يعمل على خادم Linux حساس لحالة الأحرف.
- شريط المعاينة السريعة والـrack يعتمدان على مصفوفة المنتجات نفسها، لذلك لا تكرر بيانات المنتج داخل أكثر من مصدر.
- الضغط على قطعة من الشريط السريع أو بطاقة الـrack يفتح نافذة التفاصيل. اختيار المقاس والإضافة للسلة يتمان من نافذة التفاصيل لتقليل ازدحام بطاقات المعرض.
- السعر الحالي `null` عمدًا؛ لا تستبدله برقم قبل اعتماد السعر الحقيقي.
- لا تضف منتجًا جديدًا قبل توفير بياناته وصورتي الأمام والخلف إن توفرتا.

## السلة والطلبات

السلة والمفضلة محفوظتان في `localStorage` داخل متصفح الزائر. إرسال الطلب عبر WhatsApp غير متاح حتى إضافة أسعار مؤكدة ورقم المتجر في `STORE_CONFIG.whatsapp`. لا توجد قاعدة بيانات أو مخزون مركزي أو دفع إلكتروني.
