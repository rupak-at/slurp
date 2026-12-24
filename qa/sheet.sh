#!/bin/bash
# contact sheet: qa/sheet.sh <view> <thumb width> <cols>x<rows>
cd "$(dirname "$0")/out" && ffmpeg -v error -y -pattern_type glob -i "$1-[0-9]*.png" -vf "scale=$2:-1,tile=$3:padding=8" -frames:v 1 "sheet-$1.png"
