"""Charts for the report; every number comes from the committed benchmark exports (see report text)."""
import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

OUT = os.path.join(os.path.dirname(__file__), 'img', 'charts')
os.makedirs(OUT, exist_ok=True)
plt.rcParams.update({'font.family': 'serif', 'font.serif': ['Liberation Serif', 'Times New Roman'], 'font.size': 11,
                     'axes.spines.top': False, 'axes.spines.right': False, 'axes.grid': True, 'grid.alpha': 0.3,
                     'axes.axisbelow': True})
C_CPU, C_RB, C_DIR, C_LEG = '#1f4e9c', '#c0504d', '#2e7d32', '#9e9e9e'


def save(fig, name):
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, name + '.png'), dpi=220)
    plt.close(fig)


def labels(ax, bars, fmt='{:.1f}'):
    for b in bars:
        h = b.get_height()
        ax.annotate(fmt.format(h), (b.get_x() + b.get_width() / 2, h), ha='center', va='bottom', fontsize=9, xytext=(0, 2), textcoords='offset points')


# 1. full-chunk remesh, legacy vs bit-run code
fig, ax = plt.subplots(figsize=(6.4, 3.6))
modes = ['CPU greedy', 'GPU + readback', 'GPU direct']
leg = [101.87, 20.78, 7.77]
bit = [118.56, 13.36, 3.48]
x = range(3)
b1 = ax.bar([i - 0.2 for i in x], leg, 0.4, label='Earlier run, legacy merge (Chrome 152)', color=C_LEG)
b2 = ax.bar([i + 0.2 for i in x], bit, 0.4, label='Final code, bit-run merge (Chromium 155)', color=[C_CPU, C_RB, C_DIR])
labels(ax, b1); labels(ax, b2, '{:.2f}')
ax.set_xticks(list(x)); ax.set_xticklabels(modes)
ax.set_ylabel('Median full-chunk remesh (ms)')
ax.legend(frameon=False, fontsize=9)
save(fig, 'chart_remesh')

# 2. scaling: full meshing of the whole world
ch = [1, 4, 9, 16]
fig, ax = plt.subplots(figsize=(6.4, 3.6))
for ys, lab, c, m in [([120.6, 490.8, 1064.5, 1892.7], 'CPU greedy', C_CPU, 'o'), ([16.7, 59.7, 126.7, 231.5], 'GPU + readback', C_RB, 's'),
                      ([6.2, 17.3, 36.5, 61.6], 'GPU direct', C_DIR, '^')]:
    ax.plot(ch, ys, marker=m, color=c, label=lab, lw=2)
    for xx, yy in zip(ch, ys):
        ax.annotate(f'{yy:g}', (xx, yy), fontsize=8, xytext=(4, 4), textcoords='offset points')
ax.set_yscale('log'); ax.set_xticks(ch); ax.set_xticklabels(['1×1', '2×2', '3×3', '4×4'])
ax.set_xlabel('World size (chunks)'); ax.set_ylabel('Initial meshing of the world (ms, log)')
ax.legend(frameon=False)
save(fig, 'chart_scaling')

# 3. worst frame during the edit benchmark per world size
fig, ax = plt.subplots(figsize=(6.4, 3.4))
idx = range(4)
cpu = [116.7, 500.0, 500.0, 483.3]
gpu = [16.7, 16.7, 16.7, 16.7]
b1 = ax.bar([i - 0.2 for i in idx], cpu, 0.4, color=C_CPU, label='CPU greedy')
b2 = ax.bar([i + 0.2 for i in idx], gpu, 0.4, color=C_DIR, label='GPU direct')
labels(ax, b1); labels(ax, b2)
ax.axhline(16.67, color='#555', ls='--', lw=1); ax.text(0.6, 40, '60 Hz frame (16.7 ms)', ha='center', fontsize=9, color='#555')
ax.set_xticks(list(idx)); ax.set_xticklabels(['1×1', '2×2', '3×3', '4×4'])
ax.set_ylabel('Max frame time during 40 edits (ms)'); ax.legend(frameon=False, loc='upper left')
save(fig, 'chart_max_frame')

# 4. bytes moved per edit (1x1, radius 24)
fig, ax = plt.subplots(figsize=(6.4, 3.4))
cats = ['CPU greedy\n(up)', 'GPU + readback\n(up)', 'GPU + readback\n(down)', 'GPU direct\n(up)']
vals = [4122, 3333, 3298, 34.8]
bars = ax.bar(cats, vals, color=[C_CPU, C_RB, C_RB, C_DIR])
for b, t in zip(bars, ['4,122 KB', '3,333 KB', '3,298 KB', '34.8 KB']):
    ax.annotate(t, (b.get_x() + b.get_width() / 2, b.get_height()), ha='center', va='bottom', fontsize=9, xytext=(0, 2), textcoords='offset points')
ax.set_yscale('log'); ax.set_ylabel('KB per edit (log)')
save(fig, 'chart_bytes')

# 5. merge pass A/B
fig, ax = plt.subplots(figsize=(6.4, 3.4))
g = ['Laptop NVIDIA (Turing)', 'RX 5600 XT', 'RX 5600 XT (repeat)']
lg = [2.82, 6.30, 6.37]
br = [1.25, 2.23, 2.17]
b1 = ax.bar([i - 0.2 for i in range(3)], lg, 0.4, color=C_LEG, label='Legacy merge (cell by cell)')
b2 = ax.bar([i + 0.2 for i in range(3)], br, 0.4, color=C_DIR, label='Bit-run merge (whole words)')
labels(ax, b1, '{:.2f}'); labels(ax, b2, '{:.2f}')
for i, (a, b) in enumerate(zip(lg, br)):
    ax.text(i, max(a, b) + 0.6, f'{a / b:.1f}×', ha='center', fontweight='bold')
ax.set_xticks(range(3)); ax.set_xticklabels(g); ax.set_ylim(0, 8)
ax.set_ylabel('Merge pass GPU time (ms, median)'); ax.legend(frameon=False, loc='upper left', fontsize=9)
save(fig, 'chart_merge_ab')

# 6. GPU memory vs world size
chunks = [1, 4, 9, 16, 25, 36]
fig, ax = plt.subplots(figsize=(6.4, 3.4))
mem = [6, 24, 54, 96, 150, 216]
bars = ax.bar([str(c) for c in chunks], mem, color=C_DIR)
labels(ax, bars, '{:.0f} MiB')
ax.set_xlabel('Chunks in the world (1×1 … 6×6)'); ax.set_ylabel('Zero-copy vertex buffers (MiB)')
ax2 = ax.twinx(); ax2.plot([str(c) for c in chunks], [4.6, 18.5, 39.3, 68.7, 94.7, 128.7], color=C_CPU, marker='o', lw=2)
ax2.set_ylabel('GPU direct full mesh (ms)', color=C_CPU); ax2.grid(False); ax2.spines['right'].set_visible(True)
save(fig, 'chart_memory')

# 7. edit cost per world size
fig, ax = plt.subplots(figsize=(6.4, 3.4))
for ys, lab, c, m in [([103.2, 121.4, 223.0, 231.3], 'CPU greedy', C_CPU, 'o'), ([11.6, 13.8, 27.2, 29.9], 'GPU + readback', C_RB, 's'),
                      ([4.9, 5.7, 10.0, 11.2], 'GPU direct', C_DIR, '^')]:
    ax.plot(ch, ys, marker=m, color=c, label=lab, lw=2)
ax.set_yscale('log'); ax.set_xticks(ch); ax.set_xticklabels(['1×1', '2×2', '3×3', '4×4'])
ax.set_xlabel('World size (chunks)'); ax.set_ylabel('Median meshing time per edit (ms, log)')
ax.legend(frameon=False)
save(fig, 'chart_edit_ms')
print('ok', sorted(os.listdir(OUT)))
