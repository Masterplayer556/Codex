# Referenzwerte: Log-Wahrscheinlichkeit einiger Texte mit den int8-Gewichten (wie im Browser)
import json, os, sys, torch, numpy as np
sys.argv = [sys.argv[0], '1']
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'train.py')).read()
# Nur Klassen und Vokabular laden (ohne Training)
head = src.split("model = GPT()")[0]
head = head.replace("texts = []", "texts = ['x']").replace("for lang in ('de', 'en'):", "for lang in ():")
exec(head)
model = GPT()
model.load_state_dict(torch.load(os.path.join(HERE, 'minigpt.pt')))
# Gewichte so runden wie der Export
with torch.no_grad():
    for name, p in model.named_parameters():
        if p.ndim == 2:
            scale = p.abs().max(dim=1, keepdim=True).values / 127.0 + 1e-12
            p.copy_(torch.round(p / scale) * scale)
model.eval()
texts = ['Hallo Welt', 'The quick brown fox jumps over the lazy dog.', 'KDOOR ZHOW', 'treffpunkt morgen um acht uhr am bahnhof 2026']
out = {}
for t in texts:
    ids = encode(norm(t))
    total = 0.0
    for i in range(0, len(ids), BLOCK - 1):
        chunk = ids[i:i + BLOCK - 1]
        x = torch.tensor([[BOS] + chunk])
        with torch.no_grad():
            lp = torch.log_softmax(model(x), dim=-1)[0]
        total += sum(lp[k, chunk[k]].item() for k in range(len(chunk)))
    out[t] = total
print(json.dumps(out, ensure_ascii=False))
