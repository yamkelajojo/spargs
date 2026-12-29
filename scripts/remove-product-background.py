#!/usr/bin/env python3
"""Create the transparent catalogue cutout and its banner layout metadata."""
import json
import sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

source = Path(sys.argv[1])
target = Path(sys.argv[2])
model_name = sys.argv[3] if len(sys.argv) > 3 else 'u2net'
session = new_session(model_name)
image = Image.open(source).convert('RGBA')
cutout = remove(image, session=session, post_process_mask=True, alpha_matting=False).convert('RGBA')
alpha = cutout.getchannel('A')
bounds = alpha.point(lambda value: 255 if value > 18 else 0).getbbox()
if bounds is None:
    raise RuntimeError('No foreground subject was detected in this image.')
cutout = cutout.crop(bounds)
if cutout.width < 24 or cutout.height < 24:
    raise RuntimeError('The cutout is too small. Upload a clearer product photo.')
cutout.thumbnail((620, 620), Image.Resampling.LANCZOS)
target.parent.mkdir(parents=True, exist_ok=True)
cutout.save(target, 'WEBP', quality=92, method=6)
metadata = {
    'width': cutout.width,
    'height': cutout.height,
    'aspect_ratio': round(cutout.width / cutout.height, 4),
    'footprint_ratio': 0.76,
    'color': '#d9d4ca',
    'cutout_method': f'rembg:{model_name}',
}
print(json.dumps(metadata))
