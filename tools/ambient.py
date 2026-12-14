"""Greensleeves, an instrumental reduction of the traditional air after
Chappell, Popular Music of the Olden Time (1859). Harp and cello recordings
are CC0 instruments from VSCO 2 CE. Run with Python, scipy, numpy and ffmpeg.
"""
from pathlib import Path
from functools import lru_cache

from urllib.parse import quote
import subprocess
import tempfile
import numpy as np
from scipy.io.wavfile import read
from scipy.signal import butter, sosfilt, oaconvolve, resample_poly

rev = "440300901dfe9275fd84e0b7763af1f8443ae62e"
base = f"https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{rev}/Strings/"
folder = Path(tempfile.gettempdir()) / "runosvet-vsco"
folder.mkdir(exist_ok=True)
rate = 32000
rng = np.random.default_rng(1859)
harp = {38:"D2",41:"F2",45:"A2",48:"C3",52:"E3",55:"G3",59:"B3",62:"D4",65:"F4",69:"A4",72:"C5"}
cello = {36:"C1",43:"G1",47:"B1",50:"D2",53:"F2",57:"A2",60:"C3"}

@lru_cache(None)
def source(key, bowed):
    path = ("Cello Section/susvib/susvib_"+cello[key]+"_v1_1.wav" if bowed
            else "Harp/KSHarp_"+harp[key]+"_mf.wav")
    file = folder / Path(path).name
    if not file.exists():
        file.write_bytes(subprocess.check_output(["curl","-fsSL","--retry","3",base+quote(path)]))
    sr, data = read(file)
    data = data.astype(float)
    if data.ndim == 1:
        data = np.column_stack([data,data])
    data = resample_poly(data,rate,sr,axis=0)
    onset = np.flatnonzero(np.abs(data).max(axis=1)>np.max(np.abs(data))*.018)[0]
    data = data[max(0,onset-320):]
    return data / np.sqrt(np.mean(data[:rate*2]**2))

# Durations in eighths, with pickup carried across phrase boundaries.
a = [[(60,2),(62,1),(64,1.5),(65,.5),(64,1)],
     [(62,2),(59,1),(55,1.5),(57,.5),(59,1)]]
b = [[(67,3),(67,1.5),(65,.5),(64,1)],a[1]]
half = [[(60,2),(57,1),(57,1.5),(56,.5),(57,1)],
        [(59,2),(56,1),(52,2),(57,1)]]
end = [[(60,1.5),(59,.5),(57,1),(56,1.5),(54,.5),(56,1)],
       [(57,6)]]

def strain(high):
    head = b if high else a
    return head + half + head + end

unit=.766
span=64*6*unit
frames=round(span*rate)
mix=np.zeros((frames+rate*22,2),np.float32)

def play(note,at,dur,level,bowed=False,pan=0):
    key=min(cello if bowed else harp,key=lambda n:abs(n-note))
    data=source(key,bowed)
    ratio=2**((note-key)/12)
    pos=np.arange(0,min(len(data)-1,rate*ratio*(dur+3.8)),ratio)
    t=np.arange(len(pos))/rate
    attack=.95 if bowed else .018
    env=(1-np.exp(-t/attack))*np.exp(-np.maximum(t-dur,0)*(1.8 if bowed else 1.05))
    env*=np.clip((t[-1]-t)*4,0,1)
    offset=round((at%span)*rate)
    for ear in range(2):
        v=np.interp(pos,np.arange(len(data)),data[:,ear])
        mix[offset:offset+len(pos),ear]+=level*env*v*(1+pan*(2*ear-1))

roots=[45,43,45,40,45,43,45,45]
for repeat in range(8):
    high=repeat%2
    for index,bar in enumerate(strain(high)):
        at=(repeat*8+index)*6*unit
        bass=48 if high and index in [0,4] else roots[index]
        play(bass,at,3.4,.115,False,-.21)
        if repeat in [1,2,5,6] or index in [0,4]:
            play(bass,at-.35,3.99,.065,True,.14)
        if index!=7:
            play(40 if index==6 else bass+7,at+unit*2.96,2.1,.073,False,.25)
        cursor=at
        for pitch,beats in bar:
            length=unit*beats
            if index!=7 or repeat%4!=3:
                play(pitch,cursor+rng.uniform(.022,.11),length*1.14,
                     rng.uniform(.122,.165),False,.08)
            if repeat in [4,5] and beats>=2:
                play(pitch-12,cursor-.22,length,.052,True,-.13)
            cursor+=length
        if index==7 and high:
            play(57,at+5*unit,1.5,.118)
for ear in range(2):
    t=np.arange(rate*8)/rate
    ir=rng.normal(size=len(t))*np.exp(-t*.85)*np.minimum(1,t*15)
    ir=sosfilt(butter(2,2300,fs=rate,output='sos'),ir)
    wet=oaconvolve(mix[:,ear],ir/np.linalg.norm(ir))[:len(mix)]
    dry=sosfilt(butter(2,[48,3050],fs=rate,btype='bandpass',output='sos'),mix[:,ear])
    x=dry+.31*wet
    x[:len(x)-frames]+=x[frames:]
    mix[:frames,ear]=x[:frames]
mix=mix[:frames]
mix*=.75/np.max(np.abs(mix))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-af','loudnorm=I=-20:TP=-4:LRA=8','-ar',str(rate),'-b:a','128k','public/grove.mp3'],input=mix.tobytes(),check=True)
