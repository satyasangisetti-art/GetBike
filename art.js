function cycle(color,type){
 const road=type==='Road', dark='#152735',rim=type==='Mountain'?12:7
 const wheel=x=>`<g transform="translate(${x} 171)">
 ${Array.from({length:16},(_,i)=>`<path transform="rotate(${i*11.25})" d="M-76 0L76 4" stroke="#45505a" stroke-width=".75"/>`).join('')}
 <circle r="78" fill="none" stroke="${dark}" stroke-width="${rim}"/>
 <circle r="72" fill="none" stroke="#bc9366" stroke-width="3"/>
 <circle r="68" fill="none" stroke="${dark}" stroke-width="3"/>
 <circle r="14" stroke="#647078" stroke-width="5" fill="none" stroke-dasharray="4 1"/>
 <circle r="6" fill="${dark}"/></g>`
 return `<svg viewBox="0 0 444 270" aria-hidden="true"><ellipse cx="222" cy="255" rx="204" ry="5" fill="#122331" opacity=".14"/>${wheel(90)}${wheel(354)}
 <g fill="none" stroke="${dark}" stroke-linecap="round" stroke-linejoin="round">
 <path d="M174 89L154 28M318 77L302 28L337 24" stroke-width="9"/>
 <path d="M123 22Q147 20 191 26Q192 32 166 33L141 36Q123 36 123 22" fill="${dark}"/>
 <path d="M328 24Q368 58 317 79M334 24Q353 67 275 80" stroke-width="2"/>
 <path d="${road?'M333 24L360 23Q392 56 346 64M358 24L359 12':'M311 25L352 19M314 26L294 15'}" stroke-width="10"/>
 <path d="M90 171L170 75L211 190Z" stroke="${color}" stroke-width="7"/>
 <path d="M170 75L311 55M211 190L168 68M308 48L354 171" stroke="${color}" stroke-width="12"/>
 <path d="M211 190L319 78" stroke="${color}" stroke-width="17"/>
 <path d="M222 175L311 83M176 71L302 53" stroke="white" opacity=".32" stroke-width="2"/>
 ${type==='Mountain'?'<path d="M321 85L337 129" stroke="#75828b" stroke-width="9"/><path d="M335 119L353 169" stroke="#152735" stroke-width="14"/>':''}
 <path d="M90 161L211 169A21 21 0 1 1 207 211L88 182A11 11 0 0 1 90 161" stroke-width="3"/>
 <circle cx="211" cy="190" r="18" stroke-width="6"/><path d="M194 160L229 221M182 159H201M219 222H241" stroke-width="6"/>
 <path d="M91 171L80 195L102 188" stroke-width="5"/></g>
 <text x="245" y="162" transform="rotate(-46 245 162)" fill="white" font-family="Arial" font-weight="900" font-style="italic" font-size="12" letter-spacing="2">GETBIKE</text></svg>`
}
function scenery(){
 const trees=(x,y,n,c)=>Array.from({length:n},(_,i)=>`<path fill="${c}" transform="translate(${x+i*19} ${y+Math.sin(i)*10}) scale(${.4+(i*17%11)/11})" d="M0 0L-21 0L-10 -23L-17 -20L-8 -42L-12 -40L0 -81L13 -40L8 -42L18 -20L10 -23L22 0Z"/>`).join('')
 return `<svg class="scene" viewBox="0 0 820 420" preserveAspectRatio="none"><circle cx="531" cy="168" r="144" fill="#ffac55"/>
 <path fill="#f4d2a0" d="M0 310L174 170L218 198L373 88L401 110L425 101L590 233L820 83V420H0Z"/>
 <path fill="#fff2d8" d="M320 126L373 88L401 110L425 101L506 166L427 124L431 145L375 104L359 136L354 116Z"/>
 <path fill="#e9aa75" d="M0 355L216 217L281 242L407 175L502 228L699 108L820 195V420H0"/>
 <path fill="#829d91" d="M0 375L226 270L350 309L570 224L625 240L820 133V420H0"/>
 <path fill="#40676a" d="M0 377L159 313L316 354L680 281L820 199V420H0"/>${trees(626,310,13,'#40676a')}${trees(706,325,8,'#214950')}${trees(43,370,10,'#40676a')}
 <path fill="#214950" d="M0 390Q420 332 820 284V420H0"/>
 <path fill="#edbc83" d="M0 397Q423 314 820 330V420H0"/>
 <path stroke="#334452" fill="none" stroke-width="2" d="M206 99q8 -2 14 5q5 -10 13 -10M251 72q6 0 10 4q5 -8 10 -7M264 118q6 -1 10 4q4 -7 10 -7"/></svg>`
}
