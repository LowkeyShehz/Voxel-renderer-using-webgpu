# Removes the mid-paragraph <a:pPr ...><a:buNone/></a:pPr> pptxgenjs writes after a run,
# which cancels the bullet of lines that mix bold and regular runs.
import re, sys, zipfile, shutil
src = sys.argv[1]; tmp = src + '.tmp'
pat = re.compile(r'(</a:r>)<a:pPr indent="0" marL="0">(?:(?!</a:pPr>).)*?<a:buNone/></a:pPr>')
n = 0
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename.startswith('ppt/slides/slide') and item.filename.endswith('.xml'):
            text, k = pat.subn(r'\1', data.decode('utf-8')); n += k; data = text.encode('utf-8')
        zout.writestr(item, data)
shutil.move(tmp, src); print('removed', n)
