# Paty Cars

3D гра з машинками для Telegram (Mini App).

Гра: https://lexar522.github.io/paty-cars/

## Моделі машинок

Кузови машинок моделюються скриптом у Blender (`blender/`) і лежать у `models/*.glb`.
Перезібрати всі моделі (і за бажанням зробити прев'ю):

```bash
blender --background --python blender/build_cars.py -- --out models --preview previews
```

Якщо модель не завантажилась, гра будує кузов кодом, як раніше.

Декор карти «Дитяча кімната» (`models/map_toys.glb`) збирається так:

```bash
blender --background --python blender/build_rooms.py -- --out models
```
