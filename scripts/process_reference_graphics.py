"""Crop reference UI artwork with Pillow; never redraw or synthesize it."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
REFERENCE_DIR = ROOT / "Референс frontend" / "Дополнительно"
SITE_REFERENCE_DIR = ROOT / "Референс frontend"
PUBLIC_IMAGES = ROOT / "public" / "images"


def save_crop(source_name: str, box: tuple[int, int, int, int], destination: Path) -> None:
    source_path = REFERENCE_DIR / source_name
    with Image.open(source_path) as source:
        crop = source.convert("RGB").crop(box)
        crop.save(destination, "WEBP", quality=94, method=6)


def save_site_crop(source_name: str, box: tuple[int, int, int, int], destination: Path) -> None:
    with Image.open(SITE_REFERENCE_DIR / source_name) as source:
        source.convert("RGB").crop(box).save(destination, "WEBP", quality=90, method=6)


def main() -> None:
    models_dir = PUBLIC_IMAGES / "models"
    references_dir = PUBLIC_IMAGES / "references"
    models_dir.mkdir(parents=True, exist_ok=True)
    references_dir.mkdir(parents=True, exist_ok=True)

    with Image.open(ROOT / "Референс frontend" / "Главная.png") as homepage:
        # The crop contains the original mark and wordmark, without the tagline/nav.
        homepage.convert("RGB").crop((40, 0, 800, 195)).save(
            PUBLIC_IMAGES / "brand-lockup.webp", "WEBP", quality=96, method=6
        )
        # Reuse supplied photographic material for the marketing page and video cards.
        homepage.convert("RGB").crop((810, 170, 1920, 1230)).save(PUBLIC_IMAGES / "hero-dance.webp", "WEBP", quality=90, method=6)
        homepage.convert("RGB").crop((380, 1525, 740, 1980)).save(PUBLIC_IMAGES / "video-1.webp", "WEBP", quality=90, method=6)
        homepage.convert("RGB").crop((795, 1525, 1200, 1980)).save(PUBLIC_IMAGES / "video-2.webp", "WEBP", quality=90, method=6)
        homepage.convert("RGB").crop((1250, 1525, 1610, 1980)).save(PUBLIC_IMAGES / "video-3.webp", "WEBP", quality=90, method=6)
        homepage.convert("RGB").crop((1230, 3630, 1690, 4180)).save(PUBLIC_IMAGES / "team-karolina.webp", "WEBP", quality=90, method=6)

    save_site_crop("Возможности и преимущества.png", (80, 480, 850, 940), PUBLIC_IMAGES / "editor-animation.webp")

    # Crop only the reference viewport: no invented avatar or replacement model.
    save_crop("КЛИЕНТ.png", (604, 163, 1400, 852), models_dir / "model-catalog.webp")
    # Crop the actual stage and animation canvases for product/tutorial previews.
    save_crop("Сцена.png", (200, 104, 1162, 740), references_dir / "scene-canvas.webp")
    save_crop("Анимация.png", (285, 104, 1138, 739), references_dir / "animation-canvas.webp")
    print(f"Cropped supplied reference viewports into {PUBLIC_IMAGES}")


if __name__ == "__main__":
    main()
