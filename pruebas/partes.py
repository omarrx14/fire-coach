# Volumen de cada parte de una canción renderizada (audio.js con "forma"). Recibe las rutas sin extensión
import sys,wave,json,os,numpy as np
for f in sys.argv[1:]:
    w=wave.open(f+'.wav');x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32768;m=json.load(open(f+'.json'));sr=44100;r=[]
    for (a,t),(b,u) in zip(m,m[1:]+[['fin',len(x)/sr]]):
        s=x[int(t*sr):int(u*sr)]; r.append(f'{a} {20*np.log10(np.sqrt((s**2).mean())+1e-9):.1f}')
    # huecos raros: medio segundo casi en silencio a media canción
    n=sr//2;e=np.array([np.abs(x[i:i+n]).max() for i in range(0,int(m[-1][1]*sr)-n,n)]);print(os.path.basename(f).ljust(11),'  '.join(r),'| huecos',int((e[1:]<.004).sum()),'| final',f'{len(x)/sr-m[-1][1]:.1f} s, último medio segundo {np.abs(x[-n:]).max():.4f}')
