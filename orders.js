const KEY='beanrush_orders';
const BR={
all(){try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}},
save(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){return false}},
add(o){const a=this.all();o.n=a.reduce((m,x)=>Math.max(m,x.n||0),1000)+1;o.id='BR-'+o.n;a.push(o);return this.save(a)?o:null},
setStatus(id,s){const a=this.all();const o=a.find(x=>x.id===id);if(o){o.status=s;this.save(a)}},
remove(id){this.save(this.all().filter(x=>x.id!==id))},
clear(){this.save([])}
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
