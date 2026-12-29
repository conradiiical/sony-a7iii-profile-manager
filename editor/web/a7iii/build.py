"""Build a private offline comparison page from the local, hash-verified research archive."""
import base64, hashlib, json, re
from pathlib import Path

here = Path(__file__).resolve().parent
repo = here.parents[2]
root = repo.parent
log = (root / 'sony-a7iii-profile-research.md').read_text()
data = []
for group, slot, digest in re.findall(r'^\| (Original|[0-9]+) \| M([1-4]) \| [0-9:]+ \| `([0-9a-f]{64})`', log, re.M):
    label = 'Originals' if group == 'Original' else 'Round ' + group
    folder = 'Sony A7 III - ' + ('Original M1-M4 - *' if group == 'Original' else label + '/PRIVATE/SONY/SETTING/7M3N')
    path, = root.glob(folder + '/CAMPRO0' + slot + '.DAT')
    if not path.resolve().is_relative_to(root):
        raise ValueError('Archive must be local')
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(path)
    data.append([label, int(slot), base64.b64encode(raw).decode()])
if len(data) < 212 or len({(g,s) for g,s,_ in data}) != len(data):
    raise ValueError('Review the archive manifest')
# The controlled exporter uses this exact, camera-generated M4 as its template.
template, = [b for label,slot,b in data if label=='Round 50' and slot==4]
if hashlib.sha256(base64.b64decode(template)).hexdigest() != '489204def3915600bc55f427d2e660749bc9ac7322d39ce3eaae07e9b9decc7d':
    raise ValueError('Unexpected Round 50 M4 template')
tested51=(root/'Sony A7 III - Round 51 Test'/'CAMPRO04.DAT').read_bytes()
if hashlib.sha256(tested51).hexdigest() != '57fb1fd6787b9e9fabb6a5bc8b01d45df1f2e687c4bc76df75cd78f271fdc599':
    raise ValueError('Unexpected Round 51 camera-tested M4')
# Reconstruct the earlier camera-tested sample for comparison only.
from struct import pack
source, = [b for label,slot,b in data if label=='Round 23' and slot==4]
body=bytearray(base64.b64decode(source)[:4096])
body[0x197]=2
body[53]=97
sample=body+pack('<256H',*(65535-sum(body[i:i+32]) for i in range(0,4096,32)),
                 *(65535-sum(body[i::10]) for i in range(128)))
if hashlib.sha256(sample).hexdigest() != '85214c6781dbfc07ee1421200f0af5962d15e28d1d5f839e3498dace07cc8270':
    raise ValueError('M4 sample differs from verified card readback')
accepted=base64.b64encode(sample).decode()
# Only bundle the pure UI helpers needed here. Exclude all network, save and camera controls.
parts = [(here/'helpers.js').read_text(),
         (here/'campro.js').read_text(), 'const archive='+json.dumps(data)+';',
         'const accepted51='+json.dumps(base64.b64encode(tested51).decode())+';',
         'const acceptedM4='+json.dumps(accepted)+';', (here/'compare.js').read_text(), (here/'recipe.js').read_text()]
out = repo/'private'/'Camset A7 III.html'
out.parent.mkdir(exist_ok=True)
out.write_text((here/'viewer.html').read_text().replace('/* BUNDLE */','\n'.join(parts)).replace('LICENSE_TEXT',(repo/'LICENSE').read_text()))
print(len(data),'verified profiles',out)
