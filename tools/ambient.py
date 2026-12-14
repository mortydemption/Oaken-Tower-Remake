"""Ambient reduction of J.S. Bach BWV 846/I (Bach-Gesellschaft XIV, Kroll 1866).
Run from repository root. Requires numpy, scipy and ffmpeg. No sampled recording.
"""
import subprocess
import numpy as np
from scipy.signal import oaconvolve, butter, sosfilt

# Five voices per bar, reduced cadence. Repeated arpeggios become long
# overlapping bowed glass and a much quieter felt attack.
bars = [
 (48,52,55,60,64),(48,50,57,62,65),(47,50,55,62,65),(48,52,55,60,64),
 (48,52,57,64,69),(48,50,54,57,62),(47,50,55,62,67),(47,48,52,55,60),
 (45,48,52,55,60),(38,45,50,54,60),(43,47,50,55,59),(43,46,52,55,61),
 (41,45,50,57,62),(41,44,50,53,59),(40,43,48,55,60),(40,41,45,48,53),
 (38,41,45,48,53),(31,38,43,47,53),(36,40,43,48,52),(36,43,46,48,52),
 (41,45,48,53,57),(42,48,51,57,60),(44,41,47,50,53),(43,41,43,47,50),
 (43,40,43,48,52),(43,38,43,48,53),(43,38,43,47,53),(43,39,45,48,54),
 (43,40,43,48,55),(43,38,43,48,53),(43,38,43,47,53),(36,43,46,48,52),
 (36,41,45,48,53),(36,43,47,50,53),(36,43,48,52,60)
]
rate = 32000
rng = np.random.default_rng(846)
lengths = 7.6 + .5*np.sin(np.arange(len(bars))*.63)
lengths[-3:] = [9, 10, 12]
music = np.zeros((int((sum(lengths)+14)*rate),2),np.float32)
t = np.arange(rate*11)/rate
at = 2
for bar, duration in zip(bars,lengths):
    for j, index in enumerate([0,1,2,3,4,2,3,4]):
        freq = 440*2**((bar[index]-69)/12)
        start = int((at+j*duration/8+rng.uniform(-.023,.023))*rate)
        phase = 2*np.pi*freq*t
        pan = rng.uniform(.15, .85)
        weight = rng.uniform(.81,1.1)*[.85,.65,.55,.52,.48,.36,.33,.29][j]
        for ear in (0,1):
            x = phase*(1+(1-2*ear)*.00085)+.21*np.sin(2.5*t+ear)
            cloud = np.sin(x)+.31*np.sin(2*x+.2)+.112*np.sin(3*x)+.034*np.sin(5*x)
            air = cloud*(1-np.exp(-t*1.6))*np.exp(-t*.41)
            felt = (np.sin(phase)+.23*np.sin(phase*2.002)+.075*np.sin(phase*4.01))
            felt *= (1-np.exp(-t*36))*np.exp(-t*1.38)
            voice = (.48*felt+air)*np.sqrt(pan if ear else 1-pan)
            music[start:start+len(t),ear] += voice*weight*np.minimum(1,11-t)
    at += duration
for ear in (0,1):
    decay = np.arange(rate*7)/rate
    ir = rng.normal(size=len(decay))*np.exp(-decay*.92)*np.minimum(1,decay*22)
    ir = sosfilt(butter(2,3400,fs=rate,output="sos"),ir)
    ir /= np.linalg.norm(ir)
    wet = oaconvolve(music[:,ear],ir)[:len(music)]
    music[:,ear] = .73*music[:,ear]+.42*wet
music *= .76/np.abs(music).max()
subprocess.run(["ffmpeg","-loglevel","error","-y","-f","f32le","-ar",str(rate),"-ac","2","-i","-","-b:a","112k","public/valley.mp3"],input=music.tobytes(),check=True)
