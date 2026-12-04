#!/bin/sh
# Installs the latest release of tabby-places-manager into Tabby (Linux / macOS).
#   curl -fsSL https://raw.githubusercontent.com/Fires04/FireTabbyManager/main/get.sh | sh
# Another location: set TABBY_PLUGINS_DIR to Tabby's "plugins" folder first. Restart Tabby afterwards.
set -e
URL="https://github.com/Fires04/FireTabbyManager/releases/latest/download/tabby-places-manager.zip"

if [ -z "$TABBY_PLUGINS_DIR" ]; then
    if [ "$(uname)" = "Darwin" ]; then
        TABBY_PLUGINS_DIR="$HOME/Library/Application Support/tabby/plugins"
    else
        TABBY_PLUGINS_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/tabby/plugins"
    fi
fi
TARGET="$TABBY_PLUGINS_DIR/node_modules/tabby-places-manager"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL "$URL" -o "$TMP/plugin.zip"
unzip -q "$TMP/plugin.zip" -d "$TMP/x"
rm -rf "$TARGET"
mkdir -p "$(dirname "$TARGET")"
mv "$TMP/x" "$TARGET"
echo "tabby-places-manager installed to $TARGET - restart Tabby."
