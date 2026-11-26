# Изображения, знак и шрифты

Визуалы созданы встроенным ImageGen для этого проекта. Они иллюстрируют виды техники. Все файлы размещены локально в `public/images/`, сжаты в WebP и используются с адаптивными размерами.

| Файл             | Размер     | Происхождение                              |
| ---------------- | ---------- | ------------------------------------------ |
| hero.webp        | 1600 × 900 | Встроенный ImageGen                        |
| tow-truck.webp   | 960 × 640  | Встроенный ImageGen                        |
| dump-truck.webp  | 960 × 640  | Встроенный ImageGen                        |
| manipulator.webp | 960 × 640  | Встроенный ImageGen                        |
| excavator.webp   | 960 × 640  | Встроенный ImageGen                        |
| social-card.webp | 1200 × 630 | Кадрирование `hero.webp` для превью ссылок |

Текстовый логотип и векторный знак созданы для СпецХода. Фирменное название и знак требуют проверки перед коммерческим использованием.

Inter и Manrope подключаются локально из пакетов Fontsource. Кириллица включена в файлы шрифтов. Тексты лицензий SIL Open Font License входят в пакеты и доступны в `node_modules/@fontsource-variable/inter/LICENSE` и `node_modules/@fontsource-variable/manrope/LICENSE`.

### Промпты изображений

#### hero.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Wide 16:9 photographic landing page hero. Full-sized orange tracked excavator, correct industrial physics, seen from a low three-quarter front view, occupying the right-hand half and right middle, parked on a paved industrial lot at blue hour. Bucket resting low. Dark graphite concrete warehouse and open shadow at left for white headline over the picture. Keep the full machine and bucket inside the right two thirds, with crop room above and below. Understated cinematic light glancing against orange paint, desaturated shadows, real texture, high-end documentary commercial photography. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### tow-truck.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. An unmistakable modern graphite flatbed tilt-and-slide vehicle recovery truck with warm amber marker lights, orange side panels, a dark unbranded compact car secured on its flatbed with wheels on the deck, seen fully in a strong three-quarter profile on an empty industrial access road. Mechanically realistic wheel placement and proportions. Blue-hour graphite tones with restrained orange light. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### dump-truck.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. Full graphite and orange large three-axle rigid dump truck with a deep steel open tipper body lowered in its normal driving position, on a gravel material yard. Truck facing camera left from a three-quarter view, wheels and truck body fully visible, subtle stone and aggregate stockpiles behind. Blue-hour industrial commercial photography, low-key graphite tones, warm orange accents. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### manipulator.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. Orange and graphite flatbed rigid truck with a folded knuckle-boom loader crane mounted directly behind its cab and unobstructed flatbed behind the crane; no tow ramps. Full truck centered three-quarter side profile in a concrete logistics yard at blue hour, with a small stack of unbranded pallets set behind it. Accurate crane pivots and stowed outriggers, realistic commercial photography, soft graphite shadows and restrained warm rim light. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### excavator.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. View of a realistic full-size orange tracked excavator at a private construction site, low side angle, excavator loaded into the photo with the bucket grounded near a small partly dug trench, no truck or operator visible. Tracks, boom, arm, bucket and hydraulic lines mechanically coherent. Distinct image from a warehouse hero. Dark graphite backdrop, restrained late afternoon warm light and industrial commercial photography. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

Мобильные версии `hero-mobile-*` в AVIF и WebP собраны из исходного фото `hero.webp`. Браузер выбирает размер из `srcset`.
