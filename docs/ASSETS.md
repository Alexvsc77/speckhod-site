# Изображения, знак и шрифты

Визуалы созданы встроенным ImageGen для этого проекта. Они иллюстрируют виды техники. Все файлы размещены локально в `public/images/`, сжаты в WebP и используются с адаптивными размерами.

| Файл             | Размер     | Происхождение                                     |
| ---------------- | ---------- | ------------------------------------------------- |
| hero-tow.webp    | 1600 × 900 | Встроенный ImageGen                               |
| tow-truck.webp   | 960 × 640  | Встроенный ImageGen                               |
| dump-truck.webp  | 960 × 640  | Встроенный ImageGen                               |
| manipulator.webp | 960 × 640  | Встроенный ImageGen                               |
| excavator.webp   | 960 × 640  | Встроенный ImageGen                               |
| social-card.webp | 1200 × 630 | Кадрирование предыдущей обложки для превью ссылок |

Текстовый логотип и векторный знак созданы для СпецХода. Фирменное название и знак требуют проверки перед коммерческим использованием.

Inter и Manrope подключаются локально из пакетов Fontsource. Кириллица включена в файлы шрифтов. Тексты лицензий SIL Open Font License входят в пакеты и доступны в `node_modules/@fontsource-variable/inter/LICENSE` и `node_modules/@fontsource-variable/manrope/LICENSE`.

### Промпты изображений

#### hero-tow.webp

Use case: precise-object-edit. Create a photorealistic 16:9 Speckhod homepage background from the original blue-hour industrial warehouse photograph and the tow-truck service photo. Preserve the dark space on the left for the real heading, wet reflective asphalt, blue slate sky and warm amber accents. Replace the excavator with a realistic graphite-and-orange flatbed tow truck in the right half. A dark compact car sits on the platform, secured with straps. Keep the photograph free of UI, text, logos, people and equipment beyond the tow truck.

#### hero-tow-mobile-*

Use case: ads-marketing. Recompose the same scene as a 9:16 photograph. Keep the upper half quiet and dark for the heading. Put the full tow truck with its orange flatbed and secured car in the lower half, with enough space around the truck to read the silhouette on a narrow screen. Retain the wet asphalt, blue hour and amber lights. Generate only the photograph.

#### tow-truck.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. An unmistakable modern graphite flatbed tilt-and-slide vehicle recovery truck with warm amber marker lights, orange side panels, a dark unbranded compact car secured on its flatbed with wheels on the deck, seen fully in a strong three-quarter profile on an empty industrial access road. Mechanically realistic wheel placement and proportions. Blue-hour graphite tones with restrained orange light. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### dump-truck.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. Full graphite and orange large three-axle rigid dump truck with a deep steel open tipper body lowered in its normal driving position, on a gravel material yard. Truck facing camera left from a three-quarter view, wheels and truck body fully visible, subtle stone and aggregate stockpiles behind. Blue-hour industrial commercial photography, low-key graphite tones, warm orange accents. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### manipulator.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. Orange and graphite flatbed rigid truck with a folded knuckle-boom loader crane mounted directly behind its cab and unobstructed flatbed behind the crane; no tow ramps. Full truck centered three-quarter side profile in a concrete logistics yard at blue hour, with a small stack of unbranded pallets set behind it. Accurate crane pivots and stowed outriggers, realistic commercial photography, soft graphite shadows and restrained warm rim light. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

#### excavator.webp

Use case: ads-marketing. Asset type: original photographic imagery for Speckhod, a Moscow-region special-equipment dispatch web platform. Horizontal 3:2 website service photo. View of a realistic full-size orange tracked excavator at a private construction site, low side angle, excavator loaded into the photo with the bucket grounded near a small partly dug trench, no truck or operator visible. Tracks, boom, arm, bucket and hydraulic lines mechanically coherent. Distinct image from a warehouse hero. Dark graphite backdrop, restrained late afternoon warm light and industrial commercial photography. Center-weighted subject with crop room. No text, brand, logo, visible number plate, watermark, blur filter, drawn lines, impossible mechanical parts or extra wheels. Realistic generated illustration of the service, no suggestion of an owned fleet.

Мобильное кадрирование `hero-tow-mobile-*` создано встроенным ImageGen на основе `hero-tow.webp` и сохранено в AVIF и WebP. Браузер выбирает размер из `srcset`.
