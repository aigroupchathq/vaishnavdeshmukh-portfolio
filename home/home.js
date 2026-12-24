// Rhyme finder. Words and notes are taken from the Hidden Leaf Studio word atlas.
const $=i=>document.getElementById(i);
const W={kainaat:['The universe; the whole created world.',[['zaat','Shared ending sound'],['jazbaat','Shared ending sound']]],
zaat:['Self, being, essence; in some contexts, lineage or social identity.',[['kainaat','Shared ending sound'],['jazbaat','Shared ending sound']]],
jazbaat:['Emotions or feelings, often strongly felt.',[['halaat','Shared ending sound'],['saugaat','Shared ending sound']]],
tanhaai:['Solitude or loneliness; the emotional tone depends on context.',[['parchhaai','Near rhyme'],['rihaai','Near rhyme']]],
parchhaai:['A shadow or reflected outline.',[['tanhaai','Near rhyme'],['rihaai','Near rhyme']]],
waqt:['Time or a particular moment; also the right or appointed time.',[['sakht','Consonant echo'],['takht','Consonant echo']]],
safar:['A journey or passage from one place or state to another.',[['asar','Near rhyme'],['nazar','Near rhyme']]]};
const K=Object.keys(W);const show=k=>{const e=W[k];$('w').textContent=k;$('w').style.fontSize=k.length>7?'clamp(62px,11.5vw,185px)':'';$('m').textContent=e[0];
const link=e[1].filter(x=>W[x[0]]),flat=e[1].filter(x=>!W[x[0]]);const next=K[(K.indexOf(k)+1)%K.length];
$('r').innerHTML=link.map(x=>`<li><button data-k="${x[0]}"><b>${x[0]}</b><span>${x[1]}</span></button></li>`).join('')+flat.map(x=>`<li style="border-top:2px solid;padding:12px 0"><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')+`<li><button data-k="${next}"><span>Another word: ${next}</span></button></li>`};
$('r').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.k)};
const copy=$('copy');
copy.hidden=false;
copy.onclick=async()=>{const m=$('mail');try{await navigator.clipboard.writeText(m.textContent.trim());copy.textContent='Copied'}catch{getSelection().selectAllChildren(m);copy.textContent='Selected, now copy'}};
