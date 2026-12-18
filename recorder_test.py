"""Run with python recorder_test.py. Uses a disposable database."""
from tempfile import TemporaryDirectory
from pathlib import Path
from recorder import Recorder,row,now
import json

with TemporaryDirectory() as folder:
    folder=Path(folder)
    a=Recorder(folder)
    k='D:BTCUSD'
    t=now()-50000
    records=[row(k,t+10.4,200,3,False,'1'),
             row(k,t+1.12,201,5,True,'1'),
             row(k,t+1.12,201,5,True,'2'),
             row(k,t+11,202,1,True,'1')]
    book=(k,t+1,json.dumps([[[199,5]],[[203,9]]]))
    a.write(records,[book])
    a.write(records,[book])
    b=Recorder(folder)
    data=b.history(k,t+12)
    assert len(data['rows'])==4 and data['books']==[[t+1,[[199,5]],[[203,9]]]]
    assert [r[2] for r in data['rows']]==[5,5,3,1]
    assert b.history(k,t+11,2)['rows']==data['rows'][:-1]
    assert b.history(k,t+1)['rows']==[]
    assert b.history('D:ETHUSD',t+12)['rows']==[]
    b.write([row('B:BTCUSDT',t+i,501,1,True,str(i)) for i in range(55000)])
    all_rows=[]
    end=t+60000
    for _ in range(3):
        page=b.history('B:BTCUSDT',end)['rows']
        end=int(page[0][0])
        all_rows=page+all_rows
    assert len(all_rows)==55000 and [int(x[-1]) for x in all_rows]==list(range(55000))
    for bad in (float('nan'),0,-1):
        try:row(k,t+2,bad,1,False,'2')
        except ValueError:pass
        else:raise AssertionError('Invalid price accepted')
    uid='f4392283-c7e6-40fe-83cf-d819b989720a'
    b.rules({'add':[[uid,k,'Crosses',202]]})
    at=now()+1
    b.write([row(k,at,200,1,True,'5')])
    c=Recorder(folder)
    assert k in c.alert_keys
    c.write([row(k,at+1,205,1,False,'6'),row(k,at+2,190,2,True,'7')])
    assert c.rules({})[uid]==[at+1,205]
    assert not c.rules({'remove':[uid]})
    print('Passed persistent background price crossings and cancellation.')
    print('Passed recorder restart, duplicates, same-time fills, depth, validation and 55,000-row paging.')

# Public trade history may be rounded down to a second. Refuse to mix
# it with any original fills already captured in the same second.
import recovery
with TemporaryDirectory() as temp:
    tape=Recorder(Path(temp))
    recovery.initialize(tape)
    stamp=1_800_000_000
    us=stamp*1_000_000
    candles=[[stamp,201,202,199,200,15]]
    key='D:BTCUSD'
    tape.write([row(key,stamp*1000+1320,201,3,True,'9')])
    raw=[dict(symbol=sym,buyer_role=role,price=200,size=2,timestamp=us+sec*1000000)
         for sym,role,sec in [('BTCUSD','taker',2),('BTCUSD','maker',2),
                              ('BTCUSD','maker',1),('ETHUSD','taker',4)]]
    orders=recovery.normalize_delta(key,raw)
    assert len(orders)==3
    def attempt(items,now=us+70_000_000):
        return recovery.restore(tape,key,candles,items,now)['added']
    assert not attempt(orders,us+59_000_000)
    assert attempt(orders)==2
    assert not attempt(orders)
    assert not attempt([(us+3000000,203,1,False)])
    assert not attempt([(us+3000000,200,9,True)])
    assert not attempt([(us+61000000,200,1,False)])
    info=recovery.coverage(tape,key,stamp+60)
    assert info['recovered']==2 and list(info['rows'][0])==candles[0]
    rows=Recorder(Path(temp)).history(key,stamp*1000+60000)['rows']
    assert len(rows)==3 and [x[3] for x in rows]==[True,False,True]
    assert sum(x[2] for x in rows)==7
    print('Passed recovery validation, duplicate prevention and persistence.')
