#!/bin/sh
# сборка: three (npm) + файлы этой папки → vendor/city-N.js
cd "$(dirname "$0")"; NODE_PATH=${1:-/home/claude/gh/three/node_modules} ${1:-/home/claude/gh/three/node_modules}/.bin/esbuild main.js --bundle --minify --format=iife --global-name=MakonCity --target=safari15 --legal-comments=none --outfile=${2:-/home/claude/gh/three/city.js}
