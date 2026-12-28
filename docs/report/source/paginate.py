"""Reads report.pdf and index.json, writes pages.json with displayed body page numbers."""
import json, re, subprocess, sys
pdf, idx = sys.argv[1], json.load(open(sys.argv[2]))
n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout).group(1))
pages = [subprocess.run(['pdftotext', '-layout', '-f', str(i), '-l', str(i), pdf, '-'], capture_output=True, text=True).stdout for i in range(1, n + 1)]
norm = lambda t: re.sub(r'\s+', ' ', t).strip()
lines = [[norm(l) for l in pg.splitlines() if l.strip()] for pg in pages]
start = next(i for i, ls in enumerate(lines) if any(l == 'CHAPTER 1' for l in ls))
out, missing = {}, []
def find(pred, key):
    for i in range(start, n):
        if any(pred(l) for l in lines[i]):
            out[key] = i - start + 1; return
    missing.append(key)
ch = 0
for h in idx['headings']:
    if h['level'] == 0:
        ch += 1; c = ch
        find(lambda l, c=c: l == f'CHAPTER {c}', h['key'])
    else:
        target = norm(f"{h['num']} {h['title']}")
        find(lambda l, t=target: l.startswith(t[:60]), h['key'])
for f in idx['figures']:
    find(lambda l, t=f"Fig {f['n']}:": l.startswith(t), f['key'])
for t in idx['tables']:
    find(lambda l, tt=f"Table {t['n']}:": l.startswith(tt), t['key'])
find(lambda l: l == 'REFERENCES', 'refs')
json.dump(out, open('pages.json', 'w'), indent=1)
print('body starts at pdf page', start + 1, '; body pages', n - start, '; missing', missing)
