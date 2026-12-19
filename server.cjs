const http=require('node:http'), fs=require('node:fs'), crypto=require('node:crypto')
const db=new (require('node:sqlite').DatabaseSync)(process.env.DB || 'getbike.db')
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS bikes(id INTEGER PRIMARY KEY,owner INTEGER,name TEXT,city TEXT,type TEXT,price INTEGER,color TEXT,active INTEGER DEFAULT 1,notes TEXT);
CREATE TABLE IF NOT EXISTS trips(id INTEGER PRIMARY KEY,bike INTEGER,renter INTEGER,start TEXT,end TEXT,total INTEGER,canceled INTEGER DEFAULT 0);`)
const one=(sql,...args)=>db.prepare(sql).get(...args), all=(sql,...args)=>db.prepare(sql).all(...args), run=(sql,...args)=>db.prepare(sql).run(...args)
if(!one('SELECT id FROM bikes')) for(const bike of [
['Trek Marlin 7','Bengaluru','Mountain',450,'#27776c'],
['Giant Contend 3','Mumbai','Road',550,'#ee5723'],
['Riverside 500','Pune','Hybrid',300,'#406bb2'],
['Rockrider ST 100','Pune','Mountain',350,'#d59922'],
['Trek FX 2','Bengaluru','Hybrid',400,'#915c99'],
['Triban RC 120','Mumbai','Road',500,'#227e93']
])run("INSERT INTO bikes(owner,name,city,type,price,color,notes) VALUES(0,?,?,?,?,?,'Sample listing')",...bike)
function check(ok,msg='Invalid request'){if(!ok)throw Error(msg)}
const id=()=>crypto.randomBytes(32).toString('hex')
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const valid=d=>typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const clean=(s,max=60)=>{check(typeof s==='string' && s.trim() && s.length<=max,'Check the form fields');return s.trim()}
http.createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
 res.setHeader('Cache-Control','no-store')
 const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/art.js':'art.js'}
 if(Object.hasOwn(files,req.url)){
 const file=files[req.url]
 res.setHeader('Content-Type',(file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html')+'; charset=utf-8')
 return res.end(fs.readFileSync(__dirname+'/'+file))}
 res.setHeader('Content-Type','application/json')
 try{
 check(req.url==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json')
 let raw=''
 req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;check(raw.length<10000)}
 const p=JSON.parse(raw), a=p.action,token=req.headers.cookie?.match(/(?:^|; )sid=(\w+)/)?.[1]||''
 let user=one('SELECT id,name,role FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?',token,Date.now())
 if(a==='login'||a==='register'){
 const email=clean(p.email,200).toLowerCase()
 check(/^\S+@\S+\.\S+$/.test(email)&&['Owner','Renter'].includes(p.role)&&typeof p.password==='string'&&p.password.length>=8,'Enter a valid email and at least 8 password characters')
 const old=one('SELECT * FROM users WHERE email=?',email),salt=old?.salt||id(),hash=crypto.scryptSync(p.password,salt,64).toString('hex')
 if(a==='register'){
 check(!old,'Email already registered. Use a different email for each role.')
 run('INSERT INTO users VALUES(NULL,?,?,?,?,?)',email,clean(p.name),p.role,salt,hash)
 }else check(old?.hash===hash&&old.role===p.role,'Check your email, password and selected dashboard.')
 user=one('SELECT id,name,role FROM users WHERE email=?',email)
 const sid=id()
 run('INSERT INTO sessions VALUES(?,?,?)',sid,user.id,Date.now()+86400000)
 res.setHeader('Set-Cookie','sid='+sid+'; HttpOnly; SameSite=Strict; Path=/')
 }else if(a==='logout'){run('DELETE FROM sessions WHERE token=?',token);user=null}
 else if(a==='save'||a==='toggle'){
 check(user?.role==='Owner')
 if(p.id)check(one('SELECT id FROM bikes WHERE id=? AND owner=?',p.id,user.id))
 if(a==='toggle')run('UPDATE bikes SET active=1-active WHERE id=?',p.id)
 else{
 check(['Mountain','Road','Hybrid'].includes(p.type)&&/^#[a-f0-9]{6}$/i.test(p.color)&&Number.isInteger(p.price)&&p.price>0&&p.price<=100000)
 const fields=[clean(p.name),clean(p.city),p.type,p.price,p.color,clean(p.notes||' ',500)]
 if(p.id)run('UPDATE bikes SET name=?,city=?,type=?,price=?,color=?,notes=? WHERE id=?',...fields,p.id)
 else run('INSERT INTO bikes(name,city,type,price,color,notes,owner) VALUES(?,?,?,?,?,?,?)',...fields,user.id)
 }}
 else if(a==='book'){
 check(user?.role==='Renter')
 const b=one('SELECT * FROM bikes WHERE active=1 AND id=?',p.id)
 check(b&&valid(p.start)&&valid(p.end)&&p.start>=today()&&p.end>=p.start,'Check availability and dates')
 const total=b.price*(1+(Date.parse(p.end)-Date.parse(p.start))/86400000)
 check(total===p.total,'Price changed. Refresh and try again.')
 check(!one('SELECT id FROM trips WHERE canceled=0 AND bike=? AND start<=? AND end>=?',b.id,p.end,p.start),'Already booked for these dates')
 run('INSERT INTO trips(bike,renter,start,end,total) VALUES(?,?,?,?,?)',p.id,user.id,p.start,p.end,total)
 }else if(a==='cancel'){
 check(user?.role==='Renter')
 check(run('UPDATE trips SET canceled=1 WHERE id=? AND renter=? AND start>? AND canceled=0',p.id,user.id,today()).changes,'Only future bookings can be canceled')
 }
 const uid=user?.id||-1
 res.end(JSON.stringify({user,today:today(),bikes:all('SELECT bikes.*, users.name AS host FROM bikes LEFT JOIN users ON users.id=owner WHERE active=1 OR owner=? ORDER BY bikes.id DESC',uid),busy:all('SELECT bike,start,end FROM trips WHERE canceled=0 AND end>=?',today()),trips:all('SELECT trips.*, bikes.name, bikes.city, users.name AS guest FROM trips JOIN bikes ON bike=bikes.id JOIN users ON renter=users.id WHERE owner=? OR renter=? ORDER BY trips.id DESC',uid,uid)}))
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.code?'Unable to process request':e.message}))}
}).listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('GetBike ready'))
