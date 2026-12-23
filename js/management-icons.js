/* Private management-panel pictograms. Decorative only; always retain visible text. */
(()=>{
const paths={
 search:['M21 21l-5-5','M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
 person:['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2','M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
 building:['M3 21h18M5 21V3h14v18M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3'],
 plus:['M12 5v14M5 12h14'],
 camera:['M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z','M12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],
 card:['M3 5h18v14H3z','M7 9h4v4H7zM7 16h4M14 9h4m-4 4h4m-4 3h3'],
 folder:['M3 6h7l2 2h9v12H3z','M3 11h18'],
 gallery:['M3 6h14v14H3zM7 3h14v14','M3 16l4-4 3 3 3-3 4 4M7 9h.01'],
 import:['M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6'],
 export:['M12 15V3m-5 5 5-5 5 5M4 15v6h16v-6'],
 phone:['M5 3h4l2 5-3 2a13 13 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2z'],
 mail:['M3 5h18v14H3zM3 6l9 7 9-7'],
 chat:['M21 11a8 8 0 0 1-8 8H7l-4 3v-8a8 8 0 0 1 8-11h2a8 8 0 0 1 8 8zM8 11h.01m4 0h.01m4 0h.01'],
 back:['M19 12H5m6-6-6 6 6 6'],
 edit:['M4 20l4-1 12-12-3-3L5 16zM15 6l3 3'],
 save:['M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8'],
 history:['M3 12a9 9 0 1 0 3-7M3 3v6h6M12 7v6l4 2'],
 document:['M5 3h9l5 5v13H5zM14 3v5h5M8 12h8m-8 4h8'],
 print:['M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h.01']
};
window.werkarIcon=(el,name)=>{
 if(!el||!paths[name])return el;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'16',height:'16',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',class:'werkar-icon','data-icon':name}))svg.setAttribute(k,v);
 for(const d of paths[name]){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);svg.append(path)}
 el.prepend(svg);return el;
};
})();
