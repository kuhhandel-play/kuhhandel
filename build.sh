#!/bin/sh
# usage: ./build.sh YYYYMMDD-HHMM   (Cairo time) - stamps index.html, version.txt and sw.js, then builds app.js/app.css
set -e
STAMP=${1:?usage: ./build.sh YYYYMMDD-HHMM}
sed -i -E "s/20[0-9]{6}-[0-9]{4}/$STAMP/g" index.html version.txt
sed -i -E "s/kh-([0-9]{8}-[0-9]{4}|__STAMP__)/kh-$STAMP/g" sw.js
npx esbuild src/main.tsx --bundle --minify --jsx=transform --loader:.jpg=dataurl --loader:.mp3=dataurl --external:fonts/* --outfile=app.js
cp src/style.css app.css
grep -c "$STAMP" index.html version.txt sw.js
md5sum app.js app.css
