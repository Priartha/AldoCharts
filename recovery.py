"""Verify public exchange history without inventing trades or changing stream fills."""
import math
import time
from collections import defaultdict
from contextlib import closing
import recorder

MINUTE = 60_000_000

def initialize(tape):
    with closing(tape.open()) as c, c:
        c.execute("""CREATE TABLE IF NOT EXISTS recovery_bars(
            k TEXT, stamp INT, o REAL, h REAL, l REAL, c REAL, volume REAL,
            PRIMARY KEY(k,stamp)) WITHOUT ROWID""")

def normalize_delta(key, raw):
    rows = []
    for trade in reversed(raw):
        if trade.get('symbol') != key[2:] or trade.get('buyer_role') not in ('maker','taker'):
            continue
        rows.append((int(trade['timestamp']),float(trade['price']),float(trade['size']),
                     trade['buyer_role']=='taker'))
    return rows

def restore(tape,key,candles,prints,now_us=None,source='R'):
    """Only add empty seconds in closed minutes. Provider OHLCV bounds every import."""
    if not recorder.valid(key) or key[0] not in 'DO' or source not in ('R','I'):
        raise ValueError('Unsupported market or source')
    cutoff = (now_us if now_us is not None else time.time_ns()//1000) - 5_000_000
    ref = {}
    for stamp,o,h,l,c,v in candles:
        if stamp%60 or (stamp+60)*1000000>cutoff: continue
        if not all(math.isfinite(x) for x in (o,h,l,c,v)) or not (0<l<=min(o,c)<=max(o,c)<=h and v>=0):
            continue
        ref[int(stamp)] = (o,h,l,c,v)
    groups=defaultdict(list)
    for us,px,size,buy in prints:
        if not isinstance(us,int) or us<=0 or type(buy) is not bool or not (0<px<1e16 and 0<size<1e16):raise ValueError('Invalid execution')
        groups[us//MINUTE*60].append((us,px,size,int(buy)))
    added=0
    with closing(tape.open()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        db.executemany('INSERT OR IGNORE INTO recovery_bars VALUES(?,?,?,?,?,?,?)',
                       [(key,stamp,*values) for stamp,values in ref.items()])
        for stamp,items in groups.items():
            if stamp not in ref:continue
            o,h,l,c,v=ref[stamp]
            existing=db.execute('SELECT us,size FROM fills WHERE k=? AND us>=? AND us<?',
                         (key,stamp*1000000,(stamp+60)*1000000)).fetchall()
            occupied={ts//1000000 for ts,_ in existing}
            candidates=[r for r in items if r[0]//1000000 not in occupied]
            if not candidates or any(not l<=px<=h for _,px,_,_ in candidates):continue
            total=sum(r[1] for r in existing)+sum(r[2] for r in candidates)
            if total>v+max(1e-8,1e-9*v):continue
            for i,(us,px,size,buy) in enumerate(sorted(candidates,key=lambda t:t[0])):
                added+=db.execute('INSERT OR IGNORE INTO fills VALUES (?,?,?,?,?,?)',
                    (key,us,source+str(i),px,size,buy)).rowcount
    return dict(added=added,minutes=len(ref),offered=len(prints))

def coverage(tape,key,end,limit=10000):
    if not recorder.valid(key):raise ValueError()
    with closing(tape.open()) as db:
        rows=db.execute("""SELECT stamp,o,h,l,c,volume FROM recovery_bars
          WHERE k=? AND stamp<? ORDER BY stamp DESC LIMIT ?""",(key,end,limit)).fetchall()
        count=db.execute("SELECT count(*) FROM fills WHERE k=? AND (uid LIKE 'R%' OR uid LIKE 'I%')",(key,)).fetchone()[0]
    return dict(rows=rows[::-1],recovered=count)
