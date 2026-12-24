// Purely synthetic test evidence. No actual documents, file IDs or commercial records.
const projectId='example-only';
const make=(pages,order,hash)=>({schema:'werkar-native-pdf-evidence-v1',sha256:hash.repeat(64),byteLength:900,extractionOrder:order,pages:pages.map((lines,i)=>({page:i+1,status:lines.length?'native-text':'no-native-text',lines:lines.map((text,j)=>({line:j+1,text}))}))});
const block=(p,q,w,h)=>['Item #: '+p,'DEMO OPENING','Quantity: '+q,'Frame Dimensions:',`W: ${w} x H: ${h} inch`];
const row=(p,w,h,mmW,mmH,q,cost)=>`${p} ${w} ${h} ${mmW} ${mmH} Sample configuration 0.42 ${q} set 0.75 m² 1.50 ㎡ $${cost}`;
export const rfqSource={projectId,layout:'item-block',selection:{pages:[1,2]},evidence:make([[...block(31,1,'14 1/2','25'),...block(32,2,'14 1/2','25')],[...block(64,4,'20','42'),'Item #: 97','INSTALLATION','Quantity: 1','Description:']],'object-order','a')};
export const offers={
 table:{projectId,layout:'inch-table',selection:{pages:[1]},evidence:make([['Width Height','W/mm H/mm QTY',"In'' In''",'Trade Term EXW',row(47,'14.5','25.0',368,635,3,'195.75'),row(70,'20.0','42.0',508,1067,4,'418.20'),'Qty. 7 5.00 ㎡ $612.90','Export Wooden Case Fee $27.70','Total Order Amount $640.60']],'layout','b')},
 drawing:{projectId,layout:'drawing-system',selection:{summaryPages:[1],drawingPages:[2]},evidence:make([['Currency EUR','Delivery term DAP','Scope READY-MADE UNITS - GLASS INCLUDED','SYSTEM   SCOPE   QTY (pcs)   AREA (m²)   ALUMINIUM RATE (EUR/m²) AMOUNT (EUR)','SYSTEM A   Ready-made units -   5   7.25   34.80   90.30   720.10','TOTAL 5 7.25 34.80 720.10','✕ Factory glazing','✕ Installation labor'],['Poz: 031, ALPHA     Poz: 032, ALPHA','Adt: 1              Adt: 2','200 700 320 500','Poz: 064, ALPHA','Adt: 2']],'layout','c')}
};
export const actor={id:'demo-reviewer',projectId,status:'active',roles:['procurement']};
export const inputFor=key=>({projectId,rfqSource,offerSource:offers[key]});
