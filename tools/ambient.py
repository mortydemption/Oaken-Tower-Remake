"""Lo-fi arrangement of VENI EMMANUEL (Hymnal Noted II, 1856, no. 65).
See https://www.hymnologyarchive.com/bone-jesu-dulcis-cunctis
Run from the repository root with NumPy, SciPy and ffmpeg.
"""
import subprocess
import numpy as np
from scipy.signal import oaconvolve, butter, sosfilt

# Modal melody, elongated cadences, two contrasting orchestrations.
phrases = [
 ([52,55,59,59,59,57,60,59,57,55],[40,43,45,40]),
 ([57,59,55,52,55,57,54,52,50,52],[38,40,35,40]),
 ([57,57,52,52,54,55,54,52,50,52],[45,40,38,40]),
 ([55,57,59,59,59,57,60,59,57,55],[43,40,45,43]),
 ([62,62,59,59,59,57,60,59,57,55],[38,40,45,43]),
 ([57,59,55,52,55,57,54,52,50,52],[45,40,35,40])
]
rate=24000
rng=np.random.default_rng(1856)
bar=5.92
span=48*bar
mix=np.zeros((round((span+32)*rate),2),np.float32)

def voice(note,at,length,kind,amp,pan=0):
    start=round(at*rate)
    t=np.arange(round((length+5)*rate))/rate
    f=440*2**((note-69)/12)
    phi=2*np.pi*f*(t+.00034*np.sin(2.2*t+at)+.000048*np.sin(13*t))
    for ear in range(2):
        side=2*ear-1
        w=phi*(1+side*.00095)
        if kind=='bow':
            # Muted low strings and breathy upper partials
            x=sum(np.sin(w*k+.22*np.sin(t*(1+k)+k))*a for k,a in enumerate([0,1,.43,.22,.14,.07,.05]))
            env=(1-np.exp(-t*.95))*np.exp(-np.maximum(0,t-length)*.95)
        elif kind=='reed':
            x=np.sin(w+.15*np.sin(28*t))+.19*np.sin(2*w)+.095*np.sin(3*w)
            x+=.065*sosfilt(butter(2,[450,1450],fs=rate,btype='bandpass',output='sos'),rng.normal(size=len(t)))
            env=(1-np.exp(-t*3.8))*np.exp(-np.maximum(0,t-length*.69)*1.52)
        else:
            x=sum(np.sin(w*k*(1+.00026*k*k))*np.exp(-t*k*.58)/k for k in range(1,9))
            env=(1-np.exp(-t*63))*np.exp(-t*.24)
        mix[start:start+len(t),ear]+=x*amp*env*np.sqrt(.5+.46*side*pan)

for cycle in range(2):
    for i,(melody,roots) in enumerate(phrases):
        start=bar*(24*cycle+4*i)
        for j,root in enumerate(roots):
            at=start+j*bar
            voice(root,at,bar,'bow',.25,-.16)
            voice(root+7,at+.36,bar,'bow',.118,.41)
            voice(root+12,at,bar,'pluck',.21,-.42)
            voice(root+19,at+bar*.5,bar,'pluck',.14,.48)
            if cycle:
                voice(root+24,at+bar*.75,bar,'pluck',.067,-.28)
        for j,n in enumerate(melody):
            beat=[0,1,2,4,5,6,7,8,9,10][j]
            at=start+beat*bar/3+rng.uniform(.01,.08)
            length=bar/3*(2 if j in (2,9) else 1)
            voice(n,at,length,'reed' if cycle else 'pluck',.235 if cycle else .39,.09)
            if (i+cycle)%2==1:
                voice(n+12,at+.055,length,'pluck',.102,.32)
            if j in [2,7,9]:
                voice(n,at+.2,length,'bow',.124,-.45)
size=round(rate*span)
for ch in (0,1):
    t=np.arange(rate*10)/rate
    ir=rng.normal(size=len(t))*np.exp(-t*.61)*np.minimum(1,t*12)
    ir=sosfilt(butter(2,2800,fs=rate,output='sos'),ir)
    wet=oaconvolve(mix[:,ch],ir/np.linalg.norm(ir))
    x=.72*mix[:,ch]+.46*wet[:len(mix)]
    x[:len(x)-size]+=x[size:]
    # Tape saturation, softened top, hiss and low drum-like muted string accents.
    x=np.tanh(1.4*x)+rng.normal(0,.002,len(x))
    mix[:,ch]=sosfilt(butter(2,[42,3300],fs=rate,btype='bandpass',output='sos'),x)
mix=mix[:size]
mix*=.72/np.abs(mix).max()
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','112k','public/dusk.mp3'],input=mix.tobytes(),check=True)
