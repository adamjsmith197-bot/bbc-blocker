"""Build the static directory and browser extension from the reviewed UK list."""
from pathlib import Path
from html import escape
from datetime import date
import json, zipfile, re
root=Path(__file__).resolve().parent
docs=root/'docs'
ext=root/'extension'
rows=json.loads((docs/'catalogue.json').read_text('utf8'))
cards=[]
ids=[]
for row in rows:
    title,year,credit,role,listing,source,checked=[escape(row[k]) for k in ('title','year','credit','role','listing','source','checked')]
    assert listing.startswith('https://www.justwatch.com/uk/') and source.startswith('https://')
    assert role in {'Commission','Broadcast','Production','Licensing'}
    assert date.fromisoformat(checked) and row['services']
    if 'Netflix' in row['services']:
        assert type(row['netflix']) is int and 1000000<=row['netflix']<=999999999
        ids.append(str(row['netflix']))
    services=''.join('<span>'+escape(v)+'</span>' for v in row['services'])
    cards.append(f'''<article data-role="{role}"><div><h3>{title} <small>{year}</small></h3><a href="{source}">{role} · {credit} ↗</a></div>
<div class="providers">{services}</div><div><a href="{listing}">UK listing ↗</a><time datetime="{checked}">Checked {date.fromisoformat(checked):%d %b %Y}</time></div></article>''')
assert len(ids)==len(set(ids)) and len(rows)>0
p=docs/'index.html'
s=p.read_text('utf8')
p.write_text(s.split('<!--TITLES-->')[0]+'<!--TITLES-->\n'+'\n'.join(cards)+'\n<!--END-->'+s.split('<!--END-->')[1],encoding='utf8')
for dest in [docs,ext]:(dest/'netflix-ids.json').write_text(json.dumps(sorted(ids))+'\n')
titles=[dict(id=str(r['netflix']),title=r['title'],year=r['year']) for r in rows if 'Netflix' in r['services']]
for dest in [docs,ext]:(dest/'netflix-titles.json').write_text(json.dumps(titles,indent=2)+'\n')
services={'prime':'Prime Video','disney':'Disney+','paramount':'Paramount+','now':'NOW','acorn':'Acorn TV','u':'U','sky':'Sky Go'}
streams={}
for key,service in services.items():
    streams[key]=[]
    seen=set()
    for row in rows:
        if service not in row['services']:continue
        keys=row.get('streamIds',{}).get(key,[])
        assert all(isinstance(x,str) and re.fullmatch(r'[A-Za-z0-9.-]{4,100}',x) for x in keys)
        assert len({x.lower() for x in keys})==len(keys)
        assert not seen.intersection(x.lower() for x in keys)
        seen.update(x.lower() for x in keys)
        streams[key].append(dict(title=row['title'],year=row['year'],id=row['listing'].rstrip('/').split('/')[-1],keys=keys))
for dest in [docs,ext]:(dest/'stream-titles.json').write_text(json.dumps(streams,indent=2)+'\n')
demo=(ext/'profiles.html').read_text('utf8')
demo=demo.replace('<link rel="stylesheet" href="profiles.css">','<style>'+(ext/'profiles.css').read_text('utf8')+'</style>')
demo=demo.replace('<script defer src="platforms.js"></script>','')
demo=demo.replace('<script defer src="profiles.js"></script>','')
demo=demo.replace('</body>','<script>'+(ext/'platforms.js').read_text('utf8')+';window.sampleShows='+json.dumps(dict(netflix=titles,**streams)).replace('<',r'\u003c')+';\n'+(ext/'profiles.js').read_text('utf8')+'</script></body>')
(docs/'netflix-demo.html').write_text(demo,'utf8')
(docs/'streaming-demo.html').write_text(demo,'utf8')
with zipfile.ZipFile(docs/'BBC-Blocker.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(ext.glob('*')):
        if f.suffix in ('.html','.js','.json','.css') and f.is_file():z.write(f,f.name)
print(len(rows),'shows /',len(ids),'Netflix IDs')
