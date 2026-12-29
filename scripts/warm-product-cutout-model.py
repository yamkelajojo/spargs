#!/usr/bin/env python3
"""Download and validate the configured rembg model before serving uploads."""
import os
import sys

from rembg import new_session

model_name = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('CUTOUT_MODEL', 'u2net')
new_session(model_name)
print(f'Product cutout model ready: {model_name}')
