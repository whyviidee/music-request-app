"""Isolated API smoke test from exact Git revision. No live event or data."""
import os,socket,secrets,tempfile,subprocess,json,urllib.request,urllib.error,http.cookiejar
class Response:
 def __init__(self,r,stream=False):
  self.r=r;self.status_code=r.status;self.content=None if stream else r.read()
  self.text=self.content.decode(errors="replace") if self.content is not None else ""
 def json(self):return json.loads(self.content)
 def iter_lines(self):
  for line in self.r:yield line.rstrip(b"\r\n")
 def close(self):self.r.close()
class Session:
 def __init__(self):self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
 def _call(self,url,headers,timeout,body=None,stream=False):
  if body is not None:headers=dict(headers,**{"Content-Type":"application/json"})
  req=urllib.request.Request(url,headers=headers,data=None if body is None else json.dumps(body).encode())
  try:r=self.opener.open(req,timeout=timeout)
  except urllib.error.HTTPError as e:r=e
  return Response(r,stream)
 def get(self,url,headers,timeout,stream=False):return self._call(url,headers,timeout,stream=stream)
 def post(self,url,json,headers,timeout):return self._call(url,headers,timeout,body=json)
with socket.socket() as sock:
 sock.bind(("127.0.0.1",0)); port=str(sock.getsockname()[1])
origin="http://127.0.0.1:"+port; pin=secrets.token_urlsafe(24)
base={k:v for k,v in os.environ.items() if k not in ("PUBLIC_URL","DJ_PIN","UPSTASH_REDIS_REST_TOKEN","UPSTASH_REDIS_REST_URL","VERCEL")}
def start(folder):
 proc=subprocess.Popen(["node","server.mjs"],env=dict(base,DJ_PIN=pin,PORT=port,HOST="127.0.0.1",REMEMBER_DATA_DIR=folder,EVENT_ID="ansa-test"),stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 assert proc.stdout.readline().decode().startswith("REMEMBER "),proc.stderr.read().decode()
 return proc
def log(msg):print("PASS",msg,flush=True)
def get(s,path,staff=False,**kw):return s.get(origin+path,headers={"X-View":"dj"} if staff else {},timeout=5,**kw)
def post(s,path,body,staff=False,exp=200,cross=False):
 h={"Origin":"http://example.invalid" if cross else origin}
 if staff:h["X-View"]="dj"
 r=s.post(origin+path,json=body,headers=h,timeout=5)
 assert r.status_code==exp,(body.get("op"),r.status_code,r.text)
 return r.json()
def state(s,c,staff=False):return get(s,"/api/state?event="+c,staff).json()
def cmd(s,c,body,staff=False,exp=200):return post(s,"/api/state?event="+c,body,staff,exp)
with tempfile.TemporaryDirectory(prefix="ansa-pilot-fixture-") as data:
 proc=start(data)
 try:
  staff=Session();guest=Session();guest2=Session()
  assert get(guest,"/api/events").status_code==401
  post(staff,"/api/events",{"op":"login","pin":pin},True)
  a,b=[post(staff,"/api/events",{"op":"create","name":"Fixture "+label,"venue":"Test","date":"2026-12-31"},True)["events"]["code"] for label in ("A","B")]
  assert a!=b and len(get(staff,"/api/events",True).json()["events"])==2
  log("staff auth, event creation and two independent routes")
  for code in (a,b):
   cmd(staff,code,{"op":"open","value":True},True)
   qr=get(guest,"/api/state?qr=1&event="+code).content
   expected=subprocess.check_output(["node","--input-type=module","-e","import QR from 'qrcode';process.stdout.write(await QR.toString(process.argv[1],{type:'svg',margin:4,errorCorrectionLevel:'M'}))",origin+"/f/"+code])
   assert qr==expected
   for endpoint in ("f","dj","tv","studio"): assert get(guest,"/"+endpoint+"/"+code).status_code==200
  log("QR contents, event routes, public matching URL")
  assert get(guest,"/api/state?event=0000000000000000").status_code==404
  cmd(guest,a,{"op":"open","value":False},True,400)
  post(guest,"/api/state?event="+a,{"op":"ask","id":"invalid"},exp=403,cross=True)
  log("missing event, staff spoof and invalid-origin protection")
  song=state(guest,a)["tracks"][0]["id"]
  ss=get(guest2,"/stream?event="+a,stream=True)
  stream=ss.iter_lines(); assert next(stream).startswith(b"retry:")
  cmd(guest,a,{"op":"ask","id":song})
  for i in range(5):
   if next(stream).startswith(b"data:"):break
  else:raise AssertionError("no event update from SSE")
  ss.close()
  cmd(guest,a,{"op":"ask","id":song});cmd(guest2,a,{"op":"vote","id":song,"yes":True})
  sa=state(guest,a);sb=state(guest,b)
  assert len(sa["queue"])==1 and sa["queue"][0]["count"]==2 and sa["used"]==1 and not sb["queue"]
  log("SSE update, request deduplication, vote count and event isolation")
  layout={"op":"layout","x":0.1,"y":0.1,"size":.75,"qrX":.5,"qrY":.5,"qrSize":1}
  cmd(staff,a,layout,True);cmd(staff,a,{"op":"scene","value":"qr"},True)
  assert state(guest,a)["scene"]=="qr" and state(guest,a)["layout"]["size"]==.75 and not state(guest,b).get("layout")
  log("screen scene and layout persistence/isolation")
  proc.terminate();proc.wait();proc=start(data)
  sa=state(guest,a);assert sa["layout"]["size"]==.75 and sa["queue"][0]["count"]==2
  cmd(staff,a,{"op":"play","id":song},True)
  assert state(guest,a)["now"]==song and not state(guest,a)["queue"]
  cmd(staff,a,{"op":"finish"},True)
  assert state(guest,a)["ended"] and state(guest,b)["open"]
  cmd(guest,a,{"op":"ask","id":state(guest,b)["tracks"][1]["id"]},exp=400)
  log("restart persistence, manual now playing, event close and continued second event")
 finally:
  if proc.poll() is None:proc.terminate();proc.wait()
print("PASS: all HTTP fixture checks",flush=True)
