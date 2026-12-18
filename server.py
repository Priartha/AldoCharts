"""Aldo Charts. Local, read-only market data server. Python 3.10+."""
import concurrent.futures
import gzip
import json
import mimetypes
import re
import sys
import threading
import time
import urllib.parse as url
import urllib.request
import webbrowser
import recorder
import recovery
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT / 'history'
PORT = 8765
DELTA = 'https://api.india.delta.exchange/v2/'
SPOT = 'https://data-api.binance.vision/api/v3/'
RES = {1:'1m',3:'3m',5:'5m',15:'15m',30:'30m',60:'1h',120:'2h',
       240:'4h',360:'6h',720:'12h',1440:'1d',10080:'1w'}
cache = {}
pool = threading.Semaphore(6)

def fetch(uri, **params):
    req = urllib.request.Request(uri+'?'+url.urlencode(params),headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'})
    with pool, urllib.request.urlopen(req,timeout=9) as res:
        return json.load(res)

def hyper(message):
    req=urllib.request.Request('https://api.hyperliquid.xyz/info',json.dumps(message).encode(),
                               {'Content-Type':'application/json'})
    with pool, urllib.request.urlopen(req,timeout=10) as res:
        return json.load(res)

def prints(source,symbol):
    # Bootstrap before the first streaming print. Delta REST rounds times to seconds.
    if source=='B':
        trades=fetch(SPOT+'trades',symbol=symbol,limit=1000)
        return [[t['time'],float(t['price']),float(t['qty']),not t['isBuyerMaker']] for t in trades]
    if source=='H':
        trades=hyper(dict(type='recentTrades',coin='xyz:'+symbol))
        return [[t['time'],float(t['px']),float(t['sz']),t['side']=='B'] for t in reversed(trades)]
    trades=fetch(DELTA+'trades/'+url.quote(symbol,safe=''))['result']
    return [[t['timestamp']/1000,float(t['price']),float(t['size']),t['buyer_role']=='taker']
            for t in reversed(trades) if t.get('buyer_role') in ('maker','taker')]

def prices(source):
    if source=='H':
        meta,contexts=hyper(dict(type='metaAndAssetCtxs',dex='xyz'))
        return {r['name'][4:]:dict(p=float(c['markPx']),o=float(c['prevDayPx']),
                v=float(c['dayBaseVlm']),turn=float(c['dayNtlVlm']),
                oi=float(c['openInterest'])*float(c['markPx']),
                name=r['name'][4:]+' perpetual',basis='mark',ts=int(time.time()*1000))
                for r,c in zip(meta['universe'],contexts) if not r.get('isDelisted') and c.get('markPx')}
    if source == 'B':
        rows = fetch(SPOT+'ticker/24hr')
        return {r['symbol']:dict(p=float(r['lastPrice']),o=float(r['openPrice']),h=float(r['highPrice']),
                l=float(r['lowPrice']),v=float(r['volume']),turn=float(r['quoteVolume']),ts=r['closeTime'],
                name=r['symbol'][:-4]+' / Tether') for r in rows if r['symbol'].endswith('USDT') and float(r['quoteVolume'])>0}
    kind = 'call_options,put_options' if source=='O' else 'perpetual_futures'
    rows=fetch(DELTA+'tickers',contract_types=kind)['result']
    return {r['symbol']:dict(p=float(r['close']),o=float(r.get('open') or r['close']),
            h=float(r.get('high') or r['close']),l=float(r.get('low') or r['close']),
            v=float(r.get('size') or 0),turn=float(r.get('turnover_usd') or 0),
            oi=float(r.get('oi_value_usd') or 0),mark=float(r.get('mark_price') or 0),
            funding=float(r.get('funding_rate') or 0),ts=r['timestamp']//1000,
            name=r.get('description') or r['symbol']) for r in rows if r.get('close') and r.get('timestamp')}

def candles(src,sym,unit,end,n):
    if src=='H':
        data=hyper(dict(type='candleSnapshot',req=dict(coin='xyz:'+sym,interval=RES[unit],
                   startTime=(end-unit*60*n)*1000,endTime=end*1000)))
        if not data: raise ValueError()
        return dict(rows=sorted([r['t']//1000,*[float(r[k]) for k in 'ohlcv']] for r in data if r['t']//1000<=end))
    if src=='Y':
        span={1:'5d',5:'1mo',15:'1mo',30:'1mo',60:'1y',1440:'10y',10080:'max'}[unit]
        path='https://query1.finance.yahoo.com/v8/finance/chart/'+url.quote(sym,safe='')
        data=fetch(path,interval='1wk' if unit==10080 else RES[unit],range=span)['chart']['result'][0]
        q=data['indicators']['quote'][0]
        rows=[[t,q['open'][i],q['high'][i],q['low'][i],q['close'][i],q['volume'][i] or 0]
              for i,t in enumerate(data['timestamp']) if all(q[k][i] is not None for k in ('open','high','low','close'))]
        meta=data['meta']
        return dict(rows=rows,currency=meta.get('currency',''),name=meta.get('shortName',sym),
                    ts=meta.get('regularMarketTime',0)*1000,exchange=meta.get('exchangeName',''))
    if src=='B':
        data=fetch(SPOT+'klines',symbol=sym,interval=RES[unit],endTime=end*1000+999,limit=min(n,1000))
        rows=[[r[0]//1000,*map(float,r[1:6])] for r in data]
    else:
        data=fetch(DELTA+'history/candles',resolution=RES[unit],symbol=sym,start=end-unit*60*n,end=end)
        rows=sorted([r['time'],r['open'],r['high'],r['low'],r['close'],r['volume']] for r in data['result'])
    if not rows:
        raise ValueError('No candles')
    return dict(rows=rows)

def pack(obj):
    return gzip.compress(json.dumps(obj,separators=(',',':'),allow_nan=False).encode(),compresslevel=3)

def prepare():
    ARCHIVE.mkdir(exist_ok=True)
    now=int(time.time())
    tick=prices('D')
    (ARCHIVE/'markets.gz').write_bytes(pack(tick))
    names='BTC ETH SOL XRP BNB DOGE ADA AVAX LINK SUI LTC DOT'.split()
    def download(pair):
        sym,u=pair
        try:
            rows={}
            end=now
            goal=20000 if sym=='BTCUSD' and u in [1,60] else 900
            while len(rows)<goal:
                part=candles('D',sym,u,end,min(1900,goal-len(rows)))['rows']
                rows.update((r[0],r) for r in part)
                if len(part)<2 or part[0][0]>=end: break
                end=part[0][0]-1
            (ARCHIVE/f'{sym}-{u}.gz').write_bytes(pack(dict(rows=sorted(rows.values()))))
            print(sym,u,len(rows),flush=True)
        except Exception as err:
            print(sym,u,err,flush=True)
    with concurrent.futures.ThreadPoolExecutor(3) as ex:
        list(ex.map(download, [(s+'USD',60) for s in names if s+'USD' in tick]+[('BTCUSD',u) for u in [1,5,15,240,1440]]))

def api(path,q):
    src=q.get('src','D')
    sym=q.get('s','BTCUSD')
    unit=int(q.get('u',60))
    if src not in ('D','B','Y','O','H') or unit not in RES or not re.fullmatch(r'[A-Z0-9^=.&_-]{1,48}',sym):
        raise ValueError()
    if path=='/recovered':
        return pack(recovery.coverage(tape,src+':'+sym,int(q.get('end') or time.time())))
    if path=='/recorded':
        return pack(tape.history(src+':'+sym,int(q.get('end') or recorder.now()+60000)))
    if path=='/backfill' and src=='B':
        end=int(q['end'])
        trades=fetch(SPOT+'aggTrades',symbol=sym,endTime=end-1,limit=1000)
        return pack(dict(rows=[[r['T'],float(r['p']),float(r['q']),not r['m'],str(r['a'])] for r in trades]))
    if path=='/archive' and src=='D':
        name='markets' if sym=='ALL' else f'{sym}-{unit}'
        return (ARCHIVE/(name+'.gz')).read_bytes()
    if path=='/markets' and src!='Y':
        key=('markets',src)
        load=lambda:prices(src)
        ttl=15
    elif path=='/prints' and src!='Y':
        key=('prints',src,sym)
        load=lambda:prints(src,sym)
        ttl=2
    elif path=='/bars':
        end=int(q.get('end',0))
        key=(src,sym,unit,end)
        load=lambda:candles(src,sym,unit,end or int(time.time()),1900 if end else 1000)
        ttl=600 if end else 30 if src=='Y' else 4
    else:
        raise ValueError()
    if cache.get(key,(0,))[0]<time.time():
        result=pack(load())
        if len(cache)>240: cache.pop(next(iter(cache)),None)
        cache[key]=(time.time()+ttl,result)
    return cache[key][1]

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_POST(self):
        host=self.headers.get('Host')
        if host not in (f'127.0.0.1:{PORT}',f'localhost:{PORT}') or self.headers.get('Origin')!='http://'+host or self.headers.get_content_type()!='application/json':
            return self.send_error(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=512000:raise ValueError()
            obj=json.loads(self.rfile.read(size))
            if self.path=='/recover':
                key=obj['key']
                if not recorder.valid(key) or key[0] not in 'DO':raise ValueError()
                end=min(int(obj.get('end') or time.time()),int(time.time()))
                if end<1577836800:raise ValueError()
                symbol=key[2:]
                recent=fetch(DELTA+'trades/'+symbol)['result']
                history=candles(key[0],symbol,1,end,1440)['rows']
                prints=recovery.normalize_delta(key,recent)
                rules=recovery.restore(tape,key,history,prints)
                rules['earliest']=min((us//1000 for us,*_ in prints),default=None)
            elif self.path=='/record':
                rows=[recorder.row(*t) for t in obj]
                if any(abs(us//1000-recorder.now())>86400000 for _,us,*_ in rows):raise ValueError()
                tape.write(rows)
            elif self.path=='/rules':
                rules=tape.rules(obj)
            elif self.path=='/watch':
                tape.configure(obj['keys'],obj['depth'])
            else:raise ValueError()
            data=json.dumps(rules if self.path in ('/rules','/recover') else {k:tape.state(k) for k in tape.keys}).encode()
        except (KeyError,ValueError,TypeError,OverflowError):
            return self.send_error(400)
        except Exception as err:
            print('Recording failure',err,flush=True)
            return self.send_error(503)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get('Host') not in (f'127.0.0.1:{PORT}',f'localhost:{PORT}'):
            return self.send_error(403)
        req=url.urlsplit(self.path)
        name=req.path[1:] or 'index.html'
        zipped=False
        try:
            if name in ('index.html','style.css','app.js','analysis.js','chart.js','flow.js','journal.js','pro.js','lab.js','workbench.js','icon.svg'):
                data=(ROOT/name).read_bytes()
                mime='text/javascript' if name.endswith('.js') else mimetypes.guess_type(name)[0]
            elif name=='health':
                data=b'Aldo Charts'
                mime='text/plain'
            else:
                data=api(req.path,dict(url.parse_qsl(req.query)))
                mime='application/json'
                zipped=True
        except (ValueError,FileNotFoundError,KeyError):
            return self.send_error(404,'Market or interval unavailable')
        except Exception as err:
            print('Data error',str(err),flush=True)
            return self.send_error(502,'Feed unavailable')
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://public-socket.india.delta.exchange wss://data-stream.binance.vision wss://api.hyperliquid.xyz; img-src 'self' data: blob:; frame-ancestors 'none'")
        if zipped: self.send_header('Content-Encoding','gzip')
        self.end_headers()
        try: self.wfile.write(data)
        except ConnectionError: pass

if __name__=='__main__':
    if '--prepare' in sys.argv:
        prepare()
        sys.exit()
    home=f'http://127.0.0.1:{PORT}/'
    # Windows permits overlapping binds with SO_REUSEADDR. Use one local server.
    if sys.platform=='win32':
        ThreadingHTTPServer.allow_reuse_address=False
        try:
            with urllib.request.urlopen(home+'health',timeout=1) as check:
                if check.read(12)==b'Aldo Charts':
                    if '--no-browser' not in sys.argv: webbrowser.open(home)
                    sys.exit()
        except OSError:
            pass
    try: server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    except OSError:
        if urllib.request.urlopen(home+'health',timeout=2).read()==b'Aldo Charts':
            if '--no-browser' not in sys.argv: webbrowser.open(home)
            sys.exit()
        raise
    tape=recorder.Recorder(ROOT/'recordings')
    recovery.initialize(tape)
    tape.configure(list(tape.keys),[k for k,b in tape.keys.items() if b])
    print('Aldo Charts at',home,' | Close this window to stop.',flush=True)
    if '--no-browser' not in sys.argv: webbrowser.open(home)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
