"""Stage an APK and the Luma update feed in a separate checkout. No network or git write."""
import argparse
import base64
import json
from pathlib import Path
import re
import shutil
import subprocess
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization.pkcs12 import load_key_and_certificates

parser = argparse.ArgumentParser()
parser.add_argument("apk", type=Path)
parser.add_argument("feed", type=Path)
parser.add_argument("keystore", type=Path)
parser.add_argument("password_file", type=Path)
args = parser.parse_args()

def run(*command):
    return subprocess.check_output(command, text=True)

info = run("aapt2", "dump", "badging", args.apk)
match = re.search(r"package: name='studio.luma' versionCode='(\d+)' versionName='(\d+[.]\d+(?:[.]\d+)?)'", info)
if not match or "application-debuggable" in info:
    raise SystemExit("Expected a non-debuggable Luma release.")
code, version = match.groups()
verified = run("apksigner", "verify", "--print-certs", args.apk)
key, certificate, _ = load_key_and_certificates(args.keystore.read_bytes(), args.password_file.read_bytes().strip())
if "certificate SHA-256 digest: " + certificate.fingerprint(hashes.SHA256()).hex() not in verified:
    raise SystemExit("APK signer differs from the feed signing key.")
manifest = args.feed / "latest.json"
if manifest.exists() and int(code) <= json.loads(manifest.read_text())["code"]:
    raise SystemExit("The version code must increase.")
payload = f"studio.luma|{code}|{version}".encode()
signature = key.sign(payload, padding.PKCS1v15(), hashes.SHA256())
certificate.public_key().verify(signature, payload, padding.PKCS1v15(), hashes.SHA256())
release = dict(code=int(code), version=version, signature=base64.b64encode(signature).decode())
args.feed.mkdir(exist_ok=True)
with (args.feed / f"Luma-{code}.apk").open("xb") as dest, args.apk.open("rb") as source:
    shutil.copyfileobj(source, dest)
manifest.write_text(json.dumps(release, indent=2) + "\n")
print(f"Staged Luma {version} ({code})")
