#!/usr/bin/env python3
# Gera assets/precache.json: lista dos arquivos pesados que o PWA baixa na 1ª abertura (modelos, armas, personagens, mapa). Rode após mudar assets/.
import os,json,hashlib
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(R)
fs=[]
for d in['assets','js/vendor']:
    for r,_,n in os.walk(d):
        for f in n:
            p=os.path.join(r,f).replace(os.sep,'/')
            if p.endswith('precache.json') or f.startswith('.'):continue
            fs.append(p)
for f in sorted(os.listdir('js/world')):
    if f.startswith('map-') or f in('ilha-ciclo.js','casa-blackridge.js','postes-ilha.js','veiculos.js'):fs.append('js/world/'+f)
fs=sorted(set(fs));tot=sum(os.path.getsize(f) for f in fs if f.startswith('assets/'))
h=hashlib.sha1(''.join('%s:%d'%(f,os.path.getsize(f)) for f in fs if f.startswith('assets/')).encode()).hexdigest()[:8]
json.dump({'v':h,'bytes':tot,'files':fs},open('assets/precache.json','w'))
print(len(fs),'arquivos',round(tot/1e6,1),'MB',h)
