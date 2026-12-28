# Volumen (LUFS), pico, apertura estéreo y balance de frecuencias de los WAV que deja audio.js. Necesita ffmpeg y numpy
import sys,wave,subprocess,re,os,numpy as np
def lufs(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    t=o[o.rindex('Summary'):]
    return float(re.search(r'I:\s+(-?[\d.]+|-inf)',t)[1]),float(re.search(r'Peak:\s+(-?[\d.]+|-inf)',t)[1])
def bandas(f):
    w=wave.open(f);x=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32768;L=x.mean(1);S=np.abs(np.fft.rfft(L))**2;fr=np.fft.rfftfreq(len(L),1/44100);t=S.sum()+1e-12
    b=[(20,60),(60,120),(120,300),(300,800),(800,2500),(2500,6000),(6000,18000)]
    return [10*np.log10(S[(fr>=a)&(fr<z)].sum()/t+1e-9) for a,z in b], np.corrcoef(x[:,0],x[:,1])[0,1] if x.std()>0 else 1
for f in sys.argv[1:]:
    i,p=lufs(f);b,c=bandas(f)
    print(os.path.basename(f)[:-4].ljust(18),f'{i:6.1f} LUFS  pico {p:5.1f}  corr {c:4.2f}  bandas',' '.join(f'{v:4.0f}' for v in b))
