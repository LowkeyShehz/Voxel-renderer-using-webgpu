# CT dataset: Visible Human Project (male)

**Courtesy of the U.S. National Library of Medicine.**

| | |
|---|---|
| Source | Visible Human Project, male, CT after freezing: `Male-Images/PNG_format/radiological/frozenCT` on <https://data.lhncbc.nlm.nih.gov/public/Visible-Human/> |
| Downloaded | 28 December 2026: every third slice, 626 slices (`cvm1006f.png` to `cvm2881f.png`), plus the matching scanner headers |
| Format | 512 × 512, 16-bit greyscale PNG; value = Hounsfield units + 1024; slices 3 mm apart |
| Terms | <https://www.nlm.nih.gov/databases/download/terms_and_conditions.html> |

NLM has not endorsed this project. The processed file made from this data may not reflect
the most current data available from NLM. For visualisation only, not for diagnosis.

`raw/` (about 150 MB) and `headers/` (about 13 MB) are not in Git. The app does not need them: it loads
`public/scenes/ct-bones.bin` (274 KB), which holds bone only.

## How `ct-bones.bin` is made (`python3 scripts/pack-ct-volume.py`)

1. Scale every slice to 3.26 mm voxels, using the pixel size in its header.
2. Apply the 30 mm view offset of the head slices (from the header).
3. Shift the feet (slices 2659 onwards) by −2, +11 voxels. The body was moved before that scan;
   the shift is the best match between the two neighbouring slices.
4. Keep only voxels of at least 176 HU (bone); everything softer becomes 0.
5. Remove the scanner table, two blocks lying by the knees, and small specks.
6. Store one byte per voxel (steps of 6 HU), 142 × 92 × 576 voxels, gzip-compressed.

Known gaps: the elbows are missing because they were outside the scanner's field of view.
