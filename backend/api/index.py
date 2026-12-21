import os
import sys
from pathlib import Path

# Add backend/ to sys.path so `app.*` imports resolve in Vercel's Python runtime
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.setdefault("SIMULATOR_ENABLED", "false")

from app.main import app  # noqa: E402, F401
