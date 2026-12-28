#!/bin/sh
# Rebuilds the project review deck, its PDF and the speaking script.
# Needs: SKILL=<pptx skill folder>, NODE_PATH=<node_modules with pptxgenjs@3 react react-dom react-icons sharp jszip>
set -e
cd "$(dirname "$0")"
OUT=GPU-Accelerated-Voxel-Rendering-Project-Review
python3 assemble.py
node build-review.cjs
python3 fixpptx.py $OUT.pptx
python3 "$SKILL/scripts/office/validate.py" $OUT.pptx
mv $OUT.pptx ..
sh conv.sh "$(cd .. && pwd)/$OUT.pptx" "$(cd .. && pwd)/$OUT.pdf"
