#!/usr/bin/env bash
# Simple script to encrypt image assets into encrypted_images/ using OpenSSL.
# Usage: IMAGE_KEY="your-password" ./encrypt_images.sh

set -euo pipefail

KEY=${IMAGE_KEY:-}
if [ -z "$KEY" ]; then
  echo "ERROR: Set IMAGE_KEY environment variable before running this script." >&2
  echo "Example: IMAGE_KEY=\"mysecret\" ./encrypt_images.sh" >&2
  exit 2
fi

mkdir -p encrypted_images

shopt -s nullglob
for f in "Relm of Shellz"/*.{jpg,jpeg,png,gif}; do
  [ -f "$f" ] || continue
  base=$(basename "$f")
  out="encrypted_images/${base}.enc"
  echo "Encrypting $f -> $out"
  openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -in "$f" -out "$out" -pass pass:"$KEY"
done

echo "All done. Encrypted files are in encrypted_images/"
