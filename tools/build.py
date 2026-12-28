"""Package the offline viewer without ever opening camera files or the archive."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / 'editor/web/a7iii'
html = (src/'viewer.html').read_text()
html = html[:html.index('<div id="accepted"')] + html[html.index('<nav id="sets"'):]
html = html.replace('Local · M4 export','Offline · Read only').replace('<strong>Camset</strong>','<strong>Profile Manager</strong>')
html = html.replace('<p id="caption"></p>', '''<p id="caption">Inspect Sony α7 III memory files. Open one to four copies from PRIVATE/SONY/SETTING/7M3N.
No uploads or card writes. Reload to clear this session.</p>''')
html = html.replace('<div class="bar">','<div id="results" hidden><div class="bar">').replace('</details>\n<footer>', '</details></div>\n<footer>')
html = html.replace('across rounds','across batches')
js = (src/'compare.js').read_text()
js = js[:js.index('const profiles=')] + """const profiles=[], groups=[];
const defaults=new Map(Object.entries(""" + (root/'docs/factory.json').read_text() + """).map(([k,v])=>[Number(k),v]));
""" + js[js.index('const nameOf='):]
js = js.replace('const groups=[...new Set(profiles.map(p=>p.group))];','')
js = js[:js.index('for(const group of groups)')] + js[js.index('function cmpJump'):]
js = js[:js.index("  $('warn').textContent")] + js[js.index('  const header='):]
js = js[:js.index('    const customReading')] + js[js.index('    const time='):]
js = js.replace('active,customReading,','active,')
js = js[:js.index('// Keep the hash')] + js[js.index("$('load').onclick"):]
js = js[:js.index('    if(cmp.cols.length')] + """    const group='Batch '+(groups.length+1);
    groups.push(group);
    for(const p of opened.sort((a,b)=>a.slot-b.slot)) profiles.push({...p,group});
    $('sets').insertBefore(el('button',{'data-set':group,onclick:()=>showSet(group)},group),$('load'));
    $('results').hidden=false;
    $('msg').textContent='';
    showSet(group);
""" + js[js.index('  }catch(err)'):js.index("$('caption').textContent")]
js = js.replace('shown.every((p,i)=>p.group===g&&p.slot===i+1)','shown.every(p=>p.group===g)')
code = '\n'.join([(src/'helpers.js').read_text(), (src/'campro.js').read_text(), js])
assert all(x not in code for x in ('accepted51', 'createM4', 'link.download', 'fetch('))
assert 'archive[' not in code and 'archive.' not in code
(root/'viewer.html').write_text(html.replace('/* BUNDLE */', code).replace('LICENSE_TEXT',(root/'LICENSE').read_text()))
