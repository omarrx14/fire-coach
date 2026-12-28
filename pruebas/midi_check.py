# Lee los .mid con mido, una librería ajena a la app, y revisa que estén bien formados.
# python3 midi_check.py [carpeta] [-v]. Sin carpeta, los que deja midi.test.js
import mido, sys, glob, os, tempfile
NOM='Do Do# Re Mib Mi Fa Fa# Sol Lab La Sib Si'.split()
mal=0
carpeta=next((x for x in sys.argv[1:] if os.path.isdir(x)),os.path.join(tempfile.gettempdir(),'fire-coach','mid'))
for f in sorted(glob.glob(os.path.join(carpeta,'*.mid'))):
    m=mido.MidiFile(f); g=os.path.basename(f)[:-4]; canales=[]; info=[]
    assert m.type==1 and m.ticks_per_beat==480
    largos=set()
    for i,tr in enumerate(m.tracks):
        t=0; on={}; n=0; vel=[]; ch=set(); rango=[]
        for x in tr:
            t+=x.time
            if x.type=='note_on' and x.velocity>0:
                if (x.channel,x.note) in on: mal+=1; print('ENCIMADA',g,tr.name,x)
                on[(x.channel,x.note)]=t; n+=1; vel.append(x.velocity); ch.add(x.channel); rango.append(x.note)
            elif x.type=='note_off' or (x.type=='note_on' and x.velocity==0):
                a=on.pop((x.channel,x.note),None)
                if a is None or t<=a: mal+=1; print('APAGADO MAL',g,tr.name,x)
        if on: mal+=1; print('COLGADAS',g,tr.name,on)
        largos.add(t)
        if n: canales+=list(ch); info.append(f'{tr.name} ch{min(ch)+1} n{n} vel {min(vel)}-{max(vel)} notas {min(rango)}-{max(rango)}'); assert len(ch)==1
    assert len(canales)==len(set(canales)), g
    assert len(largos)==1, (g,largos)
    meta={x.type:x for x in m.tracks[0]}
    print(g.ljust(22), f"{mido.tempo2bpm(meta['set_tempo'].tempo):.1f} BPM", meta['time_signature'].numerator,'/',meta['time_signature'].denominator, meta.get('key_signature') and meta['key_signature'].key, f"{list(largos)[0]/1920:.0f} compases", m.tracks[0].name)
    if '-v' in sys.argv: print('    '+'\n    '.join(info))
print('MIDI: todo bien' if not mal else f'PROBLEMAS: {mal}')
