#!/bin/sh
# usage: tools/review.sh <id> <outdir> [cam1=side] [cam2=front] [phases=0,0.2,0.4,0.55,0.8]
id=$1; out=$2; c1=${3:-side}; c2=${4:-front}; ph=${5:-0,0.2,0.4,0.55,0.8}
node tools/sheet.mjs $id "$out/$id-1" $c1 $ph >/dev/null && node tools/sheet.mjs $id "$out/$id-2" $c2 $ph >/dev/null && python tools/montage.py "$out/$id-1.json" "$out/$id-2.json" "$out/$id.png"
