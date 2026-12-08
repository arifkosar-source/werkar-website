importScripts("./management-sheetjs.js");

self.onmessage = ({data}) => {
  try {
    if (data.template) {
      const book=XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(data.template),"Import");
      const bytes=XLSX.write(book,{bookType:"xlsx",type:"array"});
      self.postMessage({bytes},[bytes]);
      return;
    }
    const book=XLSX.read(data.buffer,{type:"array",sheetRows:102,sheets:0,cellFormula:false,cellHTML:false});
    const first=book.Sheets[book.SheetNames[0]];
    if(!first)throw new Error("The workbook has no worksheet");
    const range=XLSX.utils.decode_range(first["!ref"]||"A1");
    if(range.e.c-range.s.c>=64)throw new Error("Use at most 64 columns");
    const rows=XLSX.utils.sheet_to_json(first,{header:1,defval:"",raw:false,blankrows:false,range});
    self.postMessage({rows});
  } catch (error) {self.postMessage({error:error.message});}
};
