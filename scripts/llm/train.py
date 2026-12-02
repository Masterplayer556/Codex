# Mini-GPT auf Zeichen-Ebene für Deutsch und Englisch (Codex, Stufe 2 der Erkennung).
import glob, json, math, os, random, re, struct, sys, time
import numpy as np
import torch, torch.nn as nn, torch.nn.functional as F

HERE = os.path.dirname(os.path.abspath(__file__))
# Korpus (nicht im Repo) unter corpus/de und corpus/en: je 20 Wikipedia-Artikel als .txt plus tatoeba.txt mit
# Alltagssätzen von Tatoeba (tatoeba.org, CC BY 2.0 FR). Trainiert mit 10000 Schritten: python train.py 10000
CORPUS = os.environ.get('CODEX_CORPUS', os.path.join(HERE, 'corpus'))
torch.manual_seed(1); random.seed(1); np.random.seed(1)
torch.set_num_threads(4)

# Zeichensatz: Kleinbuchstaben, Umlaute, Leerzeichen, Ziffer (alle → 0), wenige Satzzeichen, ? = unbekannt
VOCAB = list(" abcdefghijklmnopqrstuvwxyzäöüß0.,!?'\"-:;()") + ['\x01']  # \x01 = unbekannt
UNK = len(VOCAB) - 1
BOS = len(VOCAB)  # Textanfang
V = len(VOCAB) + 1
idx = {c: i for i, c in enumerate(VOCAB)}

def norm(text):
    t = text.lower().replace('ẞ', 'ß')
    t = re.sub(r'[0-9]', '0', t)
    t = re.sub(r'[\s]+', ' ', t)
    t = t.replace('„', '"').replace('“', '"').replace('”', '"').replace('‚', "'").replace('‘', "'").replace('’', "'").replace('–', '-').replace('—', '-')
    return t

def encode(t):
    return [idx.get(c, UNK) for c in t]

texts = []
for lang in ('de', 'en'):
    for f in sorted(glob.glob(os.path.join(CORPUS, lang, '*.txt'))):
        texts.append(norm(open(f, encoding='utf-8').read()))
random.shuffle(texts)
data = np.array(encode(' '.join(texts)), dtype=np.int64)
n = len(data)
split = int(n * 0.95)
train, val = data[:split], data[split:]
print('Zeichen', n, 'Vokabular', V, flush=True)

BLOCK = 96
D, H, L = 96, 4, 4

class Block(nn.Module):
    def __init__(s):
        super().__init__()
        s.ln1 = nn.LayerNorm(D); s.ln2 = nn.LayerNorm(D)
        s.qkv = nn.Linear(D, 3 * D); s.proj = nn.Linear(D, D)
        s.fc = nn.Linear(D, 4 * D); s.out = nn.Linear(4 * D, D)
    def forward(s, x):
        B, T, _ = x.shape
        q, k, v = s.qkv(s.ln1(x)).split(D, dim=2)
        q = q.view(B, T, H, D // H).transpose(1, 2); k = k.view(B, T, H, D // H).transpose(1, 2); v = v.view(B, T, H, D // H).transpose(1, 2)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True).transpose(1, 2).reshape(B, T, D)
        x = x + s.proj(y)
        return x + s.out(F.gelu(s.fc(s.ln2(x)), approximate='tanh'))

class GPT(nn.Module):
    def __init__(s):
        super().__init__()
        s.tok = nn.Embedding(V, D); s.pos = nn.Embedding(BLOCK, D)
        s.blocks = nn.ModuleList([Block() for _ in range(L)])
        s.lnf = nn.LayerNorm(D); s.head = nn.Linear(D, V)
    def forward(s, x):
        h = s.tok(x) + s.pos(torch.arange(x.shape[1]))
        for b in s.blocks: h = b(h)
        return s.head(s.lnf(h))

def batch(src, bs):
    ix = np.random.randint(0, len(src) - BLOCK, bs)
    seqs = []
    for i in ix:
        s = src[i:i + BLOCK - 1].copy()
        # Ein Teil ohne Leerzeichen (Chiffren entfernen oft Leerzeichen)
        if random.random() < 0.15:
            s2 = src[i:i + 3 * BLOCK]
            s2 = s2[s2 != 0][:BLOCK - 1]
            if len(s2) == BLOCK - 1: s = s2.copy()
        seqs.append(np.concatenate([[BOS], s]))
    x = torch.tensor(np.stack(seqs))
    y = torch.tensor(np.stack([np.concatenate([q[1:], [src[min(len(src) - 1, i + BLOCK - 1)]]]) for q, i in zip(seqs, ix)]))
    return x, y

model = GPT()
print('Parameter', sum(p.numel() for p in model.parameters()), flush=True)
STEPS = int(sys.argv[1]) if len(sys.argv) > 1 else 6000
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=0.05, betas=(0.9, 0.98))
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=STEPS, pct_start=0.05)

@torch.no_grad()
def evaluate():
    model.eval()
    losses = []
    for _ in range(20):
        x, y = batch(val, 64)
        losses.append(F.cross_entropy(model(x).reshape(-1, V), y.reshape(-1)).item())
    model.train()
    return sum(losses) / len(losses)

t0 = time.time()
for step in range(STEPS):
    x, y = batch(train, 64)
    loss = F.cross_entropy(model(x).reshape(-1, V), y.reshape(-1))
    opt.zero_grad(); loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    opt.step(); sched.step()
    if step % 250 == 0 or step == STEPS - 1:
        print(f'step {step} train {loss.item():.3f} val {evaluate():.3f} bpc {evaluate()/math.log(2):.3f} t {time.time()-t0:.0f}s', flush=True)

torch.save(model.state_dict(), os.path.join(HERE, 'minigpt.pt'))

# Export: int8 je Ausgabezeile (Gewichte), float32 (Biases, LayerNorm)
tensors = []
def add(name, t, quant):
    a = t.detach().numpy().astype(np.float32)
    tensors.append((name, a, quant))
add('tok', model.tok.weight, True); add('pos', model.pos.weight, True)
for i, b in enumerate(model.blocks):
    for nm, mod in (('ln1', b.ln1), ('ln2', b.ln2)):
        add(f'b{i}.{nm}.w', mod.weight, False); add(f'b{i}.{nm}.b', mod.bias, False)
    for nm, mod in (('qkv', b.qkv), ('proj', b.proj), ('fc', b.fc), ('out', b.out)):
        add(f'b{i}.{nm}.w', mod.weight, True); add(f'b{i}.{nm}.b', mod.bias, False)
add('lnf.w', model.lnf.weight, False); add('lnf.b', model.lnf.bias, False)
add('head.w', model.head.weight, True); add('head.b', model.head.bias, False)

meta = {'vocab': ''.join(VOCAB[:-1]), 'unk': UNK, 'bos': BOS, 'V': V, 'block': BLOCK, 'd': D, 'heads': H, 'layers': L, 'tensors': []}
blob = bytearray()
for name, a, quant in tensors:
    entry = {'name': name, 'shape': list(a.shape), 'offset': len(blob)}
    if quant and a.ndim == 2:
        scale = np.abs(a).max(axis=1) / 127.0 + 1e-12
        q = np.round(a / scale[:, None]).astype(np.int8)
        entry['type'] = 'int8'
        entry['scaleOffset'] = None
        blob += q.tobytes()
        while len(blob) % 4: blob += b'\0'
        entry['scaleOffset'] = len(blob)
        blob += scale.astype(np.float32).tobytes()
    else:
        entry['type'] = 'f32'
        blob += a.astype(np.float32).tobytes()
    meta['tensors'].append(entry)
    while len(blob) % 4: blob += b'\0'
head = json.dumps(meta).encode()
with open(os.path.join(HERE, 'minigpt.bin'), 'wb') as f:
    f.write(struct.pack('<I', len(head))); f.write(head)
    while (4 + len(head)) % 4: pass
    f.write(b'\0' * ((4 - (4 + len(head)) % 4) % 4))
    f.write(blob)
print('export', os.path.getsize(os.path.join(HERE, 'minigpt.bin')), 'bytes', flush=True)
