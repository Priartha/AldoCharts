"""Local public-market recorder. No account or exchange credentials."""
from collections import Counter
from contextlib import closing
import json
import math
from pathlib import Path
import re
import sqlite3
import threading
import time

try:
    from websockets.sync.client import connect
except ImportError:
    connect = None

def valid(k):
    return isinstance(k,str) and bool(re.fullmatch(r'[DBOH]:[A-Z0-9._&-]{1,48}',k))

def now():
    return int(time.time()*1000)

def row(k,ms,price,size,buy,uid):
    if not valid(k) or type(buy)!=bool or not isinstance(uid,str) or not re.fullmatch(r'[0-9]{1,30}',uid):
        raise ValueError()
    if not all(type(v) in (int,float) and math.isfinite(v) and 0<v<1e16 for v in (ms,price,size)):
        raise ValueError()
    # Delta supplies microseconds but no execution ID. Keep distinct identical fills
    # within one microsecond by counting occurrences separately on each connection.
    return (k,round(ms*1000),uid,price,size,int(buy))

class Recorder:
    def __init__(self,folder):
        folder.mkdir(exist_ok=True,parents=True)
        self.db=folder/'tape.sqlite3'
        self.lock=threading.Lock()
        self.status={}
        self.workers={}
        self.error=''
        with closing(self.open()) as c:
            c.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS fills(
              k TEXT, us INTEGER, uid TEXT, price REAL, size REAL, buy INTEGER,
              UNIQUE(k,us,uid,price,size,buy));
            CREATE INDEX IF NOT EXISTS timeline ON fills(k,us);
            CREATE TABLE IF NOT EXISTS book(k TEXT, ms INTEGER, levels TEXT,
              PRIMARY KEY(k,ms)) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS price_rules(
              id TEXT PRIMARY KEY,k TEXT,op TEXT,target REAL,since INTEGER,last REAL,stamp INTEGER,fired INTEGER,price REAL);
            CREATE TABLE IF NOT EXISTS markets(k TEXT PRIMARY KEY,depth INTEGER);
            """)
            self.keys=dict(c.execute("SELECT k, depth FROM markets"))
            self.alert_keys={r[0] for r in c.execute("SELECT DISTINCT k FROM price_rules WHERE fired IS NULL")}
    def open(self):
        return sqlite3.connect(self.db,timeout=12)
    def write(self,trades,books=()):
        if not trades and not books:return
        with closing(self.open()) as c, c:
            before=c.execute("SELECT IFNULL(MAX(rowid),0) FROM fills").fetchone()[0]
            c.executemany('INSERT OR IGNORE INTO fills VALUES (?,?,?,?,?,?)',trades)
            if self.alert_keys and trades:
                moment=now()*1000
                latest={}
                for k,stamp,px in c.execute("SELECT k,us,price FROM fills WHERE rowid>? AND us BETWEEN ? AND ? ORDER BY us,rowid",(before,moment-15000000,moment+2000000)):
                    latest.setdefault(k,[]).append((stamp,px))
                for k,values in latest.items():
                    if k not in self.alert_keys:continue
                    rules=c.execute("SELECT id,op,target,since,last,stamp FROM price_rules WHERE k=? AND fired IS NULL",(k,)).fetchall()
                    for uid,op,target,since,prev,stamp in rules:
                        fired=price=None
                        for at,px in values:
                            if at<since or (stamp and at<stamp):continue
                            hit=(px>target if op=='Above' else px<target if op=='Below' else
                                 prev is not None and prev!=target and (prev-target)*(px-target)<=0)
                            prev,stamp=px,at
                            if hit:
                                fired,price=at//1000,px
                                break
                        c.execute("UPDATE price_rules SET last=?,stamp=?,fired=?,price=? WHERE id=?",(prev,stamp,fired,price,uid))
            c.executemany('INSERT OR IGNORE INTO book VALUES (?,?,?)',books)
        self.error=''
    def rules(self,obj):
        with self.lock,closing(self.open()) as c,c:
            for rule in obj.get('add',[]):
                uid,k,op,target=rule
                if not valid(k) or not re.fullmatch('[0-9a-f-]{36}',uid) or op not in ('Above','Below','Crosses') or not math.isfinite(target):raise ValueError()
                c.execute("INSERT OR IGNORE INTO price_rules(id,k,op,target,since) VALUES(?,?,?,?,?)",(uid,k,op,target,now()*1000))
            for uid in obj.get('remove',[]):
                c.execute("DELETE FROM price_rules WHERE id=?",(uid,))
            self.alert_keys={r[0] for r in c.execute("SELECT DISTINCT k FROM price_rules WHERE fired IS NULL")}
            return {uid:[stamp,px] for uid,stamp,px in c.execute("SELECT id,fired,price FROM price_rules")}
    def history(self,k,end,limit=20000):
        if not valid(k) or end<1 or end>10**14: raise ValueError()
        with closing(self.open()) as c:
            first=c.execute('SELECT min(us) FROM fills WHERE k=?',(k,)).fetchone()[0]
            last=c.execute('SELECT max(us) FROM fills WHERE k=?',(k,)).fetchone()[0]
            rows=list(c.execute('SELECT us,price,size,buy,uid FROM fills WHERE k=? AND us<? ORDER BY us DESC,rowid DESC LIMIT ?', (k,end*1000,limit+1)))
            # Never split same-millisecond executions between pages.
            if len(rows)>limit:
                edge=rows[limit-1][0]//1000
                rows=[r for r in rows if r[0]//1000>edge]
                rows+=list(c.execute('SELECT us,price,size,buy,uid FROM fills WHERE k=? AND us BETWEEN ? AND ? ORDER BY us DESC,rowid DESC',(k,edge*1000,edge*1000+999)))
            books=[]
            if rows:
                books=[[ms,*json.loads(data)] for ms,data in c.execute('SELECT ms,levels FROM book WHERE k=? AND ms BETWEEN ? AND ? ORDER BY ms DESC LIMIT 1500',(k,rows[-1][0]//1000-15000,rows[0][0]//1000+5000))]
        return dict(rows=[[us/1000,p,v,bool(b),uid] for us,p,v,b,uid in reversed(rows)],
                    first=first and first/1000,last=last and last/1000,books=books,
                    status=self.state(k))
    def state(self,k):
        if self.error:return self.error
        if k not in self.keys or connect is None:return 'Browser recording'
        return self.status.get('D' if k[0]=='O' else k[0],'Connecting')
    def configure(self,keys,depth):
        if len(keys)>400 or not all(map(valid,keys+depth)):raise ValueError()
        with self.lock:
            new={k:int(k in depth) for k in keys}
            if new!=self.keys:
                with closing(self.open()) as c,c:
                    c.execute('DELETE FROM markets')
                    c.executemany('INSERT INTO markets VALUES (?,?)',new.items())
                self.keys=new
            if connect:
                for src in 'DBH':
                    if src not in self.workers:
                        t=threading.Thread(target=self.listen,args=(src,),daemon=True)
                        self.workers[src]=t
                        t.start()
    def selection(self,src):
        watch=dict.fromkeys(self.alert_keys,0)
        watch.update(self.keys)
        return sorted((k,b) for k,b in watch.items() if k[0] in ('DO' if src=='D' else src))
    def listen(self,src):
        endpoints={'D':'wss://public-socket.india.delta.exchange','B':'wss://data-stream.binance.vision/ws','H':'wss://api.hyperliquid.xyz/ws'}
        pending,books=[],[]
        last_book={}
        while True:
            watch=self.selection(src)
            if not watch:
                time.sleep(.5)
                continue
            try:
                self.write(pending,books)
                pending,books=[],[]
                self.status[src]='Connecting'
                names={k[2:]:k for k,b in watch}
                depth=[k[2:] for k,b in watch if b]
                with connect(endpoints[src],open_timeout=8,close_timeout=1,ping_interval=20) as ws:
                    def send(obj): ws.send(json.dumps(obj))
                    if src=='D':
                        channels=[dict(name='trades',symbols=list(names))]
                        if depth:channels.append(dict(name='ob_l2',symbols=depth))
                        send(dict(type='subscribe',payload=dict(channels=channels)))
                    if src=='B':
                        streams=[s.lower()+'@trade' for s in names]+[s.lower()+'@depth10' for s in depth]
                        send(dict(method='SET_PROPERTY',params=['combined',True],id=1))
                        send(dict(method='SUBSCRIBE',params=streams,id=2))
                    if src=='H':
                        for s in names:
                            for channel in (['trades','l2Book'] if s in depth else ['trades']):
                                send(dict(method='subscribe',subscription=dict(type=channel,coin='xyz:'+s)))
                    occurrences=Counter()
                    last_flush=time.monotonic()
                    while True:
                        if time.monotonic()-last_flush>=.25 or len(pending)>1000:
                            self.write(pending,books)
                            pending,books=[],[]
                            last_flush=time.monotonic()
                            if watch!=self.selection(src):break
                        try:m=json.loads(ws.recv(timeout=.25))
                        except TimeoutError:continue
                        if m.get('error') or m.get('type')=='error' or 'code' in m:raise ValueError('Subscription failed')
                        self.status[src]='Connected'
                        t=m.get('data',m)
                        if src=='D' and m.get('type')=='trades' and m.get('r') in ('m','t'):
                            key=names[m['sy']]
                            signature=(key,m['t'],float(m['p']),float(m['s']),m['r'])
                            occurrences[signature]+=1
                            pending.append(row(key,m['t']/1000,signature[2],signature[3],m['r']=='t',str(occurrences[signature])))
                            if len(occurrences)>12000:occurrences=Counter(dict(list(occurrences.items())[-5000:]))
                        elif src=='B' and t.get('e')=='trade':
                            pending.append(row(names[t['s']],t['T'],float(t['p']),float(t['q']),not t['m'],str(t['t'])))
                        elif src=='H' and m.get('channel')=='trades':
                            for r in t:pending.append(row(names[r['coin'][4:]],r['time'],float(r['px']),float(r['sz']),r['side']=='B',str(r['tid'])))
                        elif m.get('type')=='ob_l2' or m.get('channel')=='l2Book' or (src=='B' and 'bids' in t):
                            if src=='D':s,bid,ask,at=m['sy'],m['b'],m['a'],m['ts']//1000
                            elif src=='H':s,(bid,ask),at=t['coin'][4:],t['levels'],t['time']
                            else:s,bid,ask,at=m['stream'].split('@')[0].upper(),t['bids'],t['asks'],now()
                            if at-last_book.get(s,0)<5000:continue
                            def levels(xs,reverse):
                                pts=[(float(x['px']),float(x['sz'])) if isinstance(x,dict) else (float(x[0]),float(x[1])) for x in xs]
                                return sorted(pts,reverse=reverse)[:10]
                            if bid and ask:
                                books.append((names[s],at,json.dumps([levels(bid,True),levels(ask,False)],separators=(',',':'))))
                                last_book[s]=at
            except Exception as exc:
                self.status[src]='Reconnecting'
                print('Recorder',src,str(exc)[:160],flush=True)
                if isinstance(exc,sqlite3.Error):self.error='Storage error'
                time.sleep(3)
