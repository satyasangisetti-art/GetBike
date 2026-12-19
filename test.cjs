process.env.DB=':memory:'
process.env.PORT='3097'
require('./server.cjs')
const assert=require('node:assert/strict')
async function test(){
 let cookie=''
 async function api(action,p={},reject=false){
 const res=await fetch('http://127.0.0.1:3097/api',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({action,...p})})
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 const data=await res.json()
 assert.equal(res.ok,!reject,data.error)
 return data
 }
 const register=role=>api('register',{role,name:role,email:role+'@example.org',password:'test-only'})
 await register('Owner')
 const owner=cookie
 const {bikes}=await api('save',{name:'Test',city:'Delhi',price:200,type:'Road',color:'#ff0000',notes:'Station'})
 const id=bikes[0].id
 await register('Renter')
 const renter=cookie
 const booking={id,start:'2099-01-01',end:'2099-01-02',total:400}
 await api('toggle',{id},true)
 await api('book',{...booking,total:1},true)
 const result=await api('book',booking)
 await api('book',booking,true)
 cookie=owner
 assert.equal((await api('state')).trips[0].total,400)
 cookie=renter
 await api('cancel',{id:result.trips[0].id})
 cookie=owner
 assert.equal((await api('state')).trips[0].canceled,1)
 await api('toggle',{id})
 cookie=renter
 await api('book',booking,true)
 await api('logout')
 await api('book',booking,true)
 console.log('Rental flow passed')
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})
