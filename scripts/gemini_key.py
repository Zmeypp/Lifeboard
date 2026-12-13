"""Read or replace the Gemini key for the current Raspberry Pi user."""

import getpass
import os
from pathlib import Path
import sys
import tempfile


def key_file():
    return Path.home() / ".config" / "lifeboard" / "gemini.key"


def load_gemini_key():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        try:
            key = key_file().read_text(encoding="utf-8").strip()
        except FileNotFoundError:
            pass
    if not key:
        raise RuntimeError("Clé Gemini manquante. Depuis le dossier LifeBoard, lance python3 scripts/gemini_key.py.")
    return key


def save_gemini_key(key):
    if not key or not all(33 <= ord(character) <= 126 for character in key):
        raise ValueError("La clé est vide ou contient des caractères invalides.")
    target = key_file()
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent, mode="w", encoding="utf-8", delete=False) as handle:
        temporary = Path(handle.name)
        try:
            handle.write(key + "\n")
            handle.close()
            temporary.replace(target)
        finally:
            temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    if not sys.stdin.isatty():
        sys.exit("Ouvre un terminal interactif sur le Raspberry (ou une session SSH).")
    try:
        save_gemini_key(getpass.getpass("Colle ta nouvelle clé Gemini puis appuie sur Entrée : ").strip())
    except (EOFError, KeyboardInterrupt):
        sys.exit("\nConfiguration annulée.")
    except ValueError as error:
        sys.exit(str(error))
    print("Clé enregistrée. Elle sera utilisée à la prochaine génération.")
