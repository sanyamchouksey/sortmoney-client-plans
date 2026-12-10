/* The title block at the top of each screen, and the heading above a section. */

export function head(k,title,sub,action='',compact=false){return`<div class="intro ${compact?'compact':''}"><div><h1>${title}</h1>${sub?`<p class="sub">${sub}</p>`:''}</div>${action}</div>`}
export function section(title,right=''){return`<div class="sectionhead"><h2>${title}</h2>${right}</div>`}
