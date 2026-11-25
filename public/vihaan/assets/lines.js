const series = (name, values, color, dash = '') => ({name, values, color, dash});
function drawLines(lines, ticks, title, {band, focus, historical = false} = {}) {
  const left = 46, right = 586, top = 18, bottom = 242;
  const max = Math.max(...lines.flatMap(s => s.values), ...(band ? band[1] : []));
  const magnitude = 10 ** Math.floor(Math.log10(max / 4));
  const interval = Math.ceil(max / 4 / magnitude) * magnitude;
  const y = v => bottom - (bottom - top) * v / (interval * 4);
  const x = i => left + (right - left) * (historical ? Math.min(i,20.75)/20.75 : i/20);
  const points = values => values.map((v,i) => x(i)+','+y(v));
  let drawing = '';
  for(let i=0;i<=4;i++) {
    const v=i*interval;
    drawing+=line(left,y(v),right,y(v),'guide')+label(left-8,y(v)+4,fmt(v),'end');
  }
  for(const [i,year,age] of ticks) {
    drawing+=label(x(i),262,year);
    if(age) drawing+=label(x(i),280,age);
  }
  if(band) {
    drawing+='<polygon points="'+points(band[1]).concat(points(band[0]).reverse()).join(' ')+'" fill="'+focus.color+'" opacity=".12"/>';
  }
  for(const s of lines) {
    drawing+='<polyline points="'+points(s.values).join(' ')+'" fill="none" stroke="'+s.color+'" stroke-width="'+(s===focus?3.6:2)+'" stroke-dasharray="'+s.dash+'"/>';
  }
  const ends = lines.map(s => ({s, orig:y(s.values.at(-1))})).sort((a,b)=>a.orig-b.orig);
  let prev = top - 18;
  for(const end of ends) { end.pos = Math.max(end.orig,prev+18); prev=end.pos; }
  let next = bottom+18;
  for(const end of ends.slice().reverse()) {end.pos=Math.min(end.pos,next-18);next=end.pos;}
  for(const {s,orig,pos} of ends) {
    drawing+='<circle cx="'+right+'" cy="'+orig+'" r="3" fill="'+s.color+'"/><path d="M'+(right+3)+' '+orig+' L'+(right+13)+' '+pos+'" stroke="'+s.color+'" fill="none"/>'+
      label(right+17,pos+4,s.name+': '+money(s.values.at(-1)),'start');
  }
  return '<div class="unit">Value in ₹ lakh</div><div class="multi-chart" tabindex="0" aria-label="Scrollable chart"><svg viewBox="0 0 794 290" role="img" aria-label="'+title+'">'+drawing+'</svg></div>';
}
