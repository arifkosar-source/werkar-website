"""Offline, bounded XLSX cell parser for WERKAR price request templates.

Reads values only. No spreadsheet engine, macro or formula execution, outbound
access, database, or automatic matching. File contents must remain private.
"""
from __future__ import annotations
import argparse, datetime as dt, decimal, hashlib, io, json, pathlib, posixpath, re, sys, xml.etree.ElementTree as ET, zipfile

COLUMNS=("werkar_sku","manufacturer","manufacturer_code","series_finish","supplier_reference","variant_size","unit","currency","net_unit_price","minimum_quantity","lead_time_days","valid_from","valid_until","incoterm","named_place","glass_included","installation_included","freight_included","tax_included","price_list_reference","remarks")
NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG="http://schemas.openxmlformats.org/package/2006/relationships"
TAG=lambda s:f"{{{NS}}}{s}"
MAX_FILE=5*1024*1024;MAX_TOTAL=24*1024*1024;MAX_ENTRY=8*1024*1024
NUMERIC={"net_unit_price","minimum_quantity","lead_time_days"}
DATES={"valid_from","valid_until"}
DECIMAL=re.compile(r"^[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d{1,3})?$")
CELL=re.compile(r"^([A-Z]{1,3})([1-9]\d{0,6})$")
class WorkbookRejected(ValueError):pass

def reject(message):raise WorkbookRejected(message)

def read_xml(z,name):
 try:data=z.read(name)
 except KeyError:reject("MISSING_XLSX_PART")
 if len(data)>MAX_ENTRY or b"\x00" in data or re.search(rb"<!\s*(?:DOCTYPE|ENTITY)",data,re.I):reject("UNSAFE_XML")
 try:return ET.fromstring(data)
 except ET.ParseError:reject("INVALID_XML")

def normalized_path(base,target):
 if not target or "\\" in target or "\x00" in target or re.search(r"[%?#:]",target) or any(x==".." for x in target.split("/")):reject("UNSAFE_RELATIONSHIP")
 path=posixpath.normpath(target.lstrip("/") if target.startswith("/") else posixpath.join(base,target))
 if path.startswith("../") or path.startswith("/"):reject("UNSAFE_RELATIONSHIP")
 return path

def numeric_text(raw):
 if len(raw)>60 or not DECIMAL.fullmatch(raw):reject("INVALID_NUMERIC_STORAGE")
 try:d=decimal.Decimal(raw)
 except decimal.InvalidOperation:reject("INVALID_NUMERIC_STORAGE")
 if not d.is_finite() or d.adjusted()>16 or d.adjusted()<-12:reject("NUMERIC_STORAGE_OUT_OF_RANGE")
 result=format(d,"f")
 if "." in result:result=result.rstrip("0").rstrip(".")
 return result or "0"

def stored_date(raw,epoch1904):
 try:d=decimal.Decimal(numeric_text(raw))
 except (decimal.InvalidOperation,WorkbookRejected):reject("INVALID_DATE_STORAGE")
 if not d.is_finite() or d!=d.to_integral_value() or not 0<int(d)<2958466:reject("INVALID_DATE_STORAGE")
 n=int(d)
 if not epoch1904 and n==60:reject("EXCEL_PHANTOM_DAY")
 try:
  origin=dt.date(1904,1,1) if epoch1904 else dt.date(1899,12,31)
  return (origin+dt.timedelta(days=n if epoch1904 or n<60 else n-1)).isoformat()
 except (OverflowError,ValueError):reject("INVALID_DATE_STORAGE")

def get_text(c,strings):
 kind=c.get("t","n");v=c.find(TAG("v"));raw=v.text if v is not None else None
 if c.find(TAG("f")) is not None:reject("FORMULA_NOT_ALLOWED")
 if kind=="inlineStr":
  inline=c.find(TAG("is"));return ("text","".join(t.text or "" for t in inline.iter(TAG("t"))) if inline is not None else "")
 if raw is None or raw=="":return ("blank","")
 if kind=="s":
  if not re.fullmatch(r"\d{1,8}",raw) or int(raw)>=len(strings):reject("INVALID_SHARED_STRING")
  return ("text",strings[int(raw)])
 if kind in ("str","inlineStr"):return ("text",raw)
 if kind=="d":return ("date",raw)
 if kind=="n":return ("numeric",raw)
 return ("unsupported",raw)

def parse_xlsx(data):
 if not isinstance(data,bytes) or not 0<len(data)<=MAX_FILE or not data.startswith(b"PK"):reject("INVALID_FILE_OR_SIZE")
 try:z=zipfile.ZipFile(io.BytesIO(data))
 except zipfile.BadZipFile:reject("INVALID_ZIP")
 with z:
  listing=z.infolist();names=[x.filename for x in listing]
  if len(listing)>160 or len(set(names))!=len(names) or sum(x.file_size for x in listing)>MAX_TOTAL:reject("ZIP_LIMIT")
  for x in listing:
   name=x.filename
   if x.file_size>MAX_ENTRY or x.flag_bits&1 or x.compress_type not in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED) or (x.file_size>1024*1024 and x.file_size/max(1,x.compress_size)>200) or name.startswith("/") or "\\" in name or ".." in name.split("/") or (x.external_attr>>16)&0o170000==0o120000:reject("UNSAFE_ZIP_ENTRY")
   if re.search(r"macro|vba|activex|externalLinks|embeddings|connections|queryTables|customXml|oleObject|calcChain",name,re.I):reject("ACTIVE_CONTENT_NOT_ALLOWED")
  content=read_xml(z,"[Content_Types].xml")
  if any(re.search(r"macro|vba|activeX|oleObject",x.get("ContentType",""),re.I) for x in content):reject("ACTIVE_CONTENT_NOT_ALLOWED")
  for name in names:
   if name.endswith(".rels"):
    for r in read_xml(z,name):
     if r.get("TargetMode","").lower()=="external" or re.search(r"^(?:externalLink|oleObject|vbaProject|package|connections|queryTable)$",r.get("Type","").rsplit("/",1)[-1],re.I):reject("EXTERNAL_RELATIONSHIP_NOT_ALLOWED")
     target=r.get("Target","")
     if not target or "\\" in target or re.search(r"^[a-z]+:",target,re.I):reject("UNSAFE_RELATIONSHIP")
  book=read_xml(z,"xl/workbook.xml")
  if book.tag!=TAG("workbook"):reject("INVALID_WORKBOOK")
  prop=book.find(TAG("workbookPr"));epoch1904=prop is not None and prop.get("date1904","0") in ("1","true")
  for x in book.iter(TAG("definedName")):
   if x.get("name") not in ("_xlnm.Print_Area","_xlnm.Print_Titles","_xlnm._FilterDatabase"):reject("UNEXPECTED_DEFINED_NAME")
  relationships=read_xml(z,"xl/_rels/workbook.xml.rels")
  relmap={r.get("Id"):r for r in relationships}
  sheets=book.find(TAG("sheets"))
  if sheets is None or sorted(s.get("name","") for s in sheets)!=["Catalogue","Guide","PriceList"] or any(s.get("state","visible")!="visible" for s in sheets):reject("UNEXPECTED_SHEETS")
  chosen=None
  for sh in sheets:
   relation=relmap.get(sh.get(f"{{{REL}}}id"))
   if relation is None or not relation.get("Type","").endswith("/worksheet"):reject("INVALID_SHEET_LINK")
   path=normalized_path("xl",relation.get("Target",""))
   if not re.fullmatch(r"xl/worksheets/[^/]+\.xml",path):reject("INVALID_SHEET_PATH")
   root=read_xml(z,path)
   if root.tag!=TAG("worksheet") or any(True for _ in root.iter(TAG("f"))):reject("FORMULA_NOT_ALLOWED")
   if any(x.tag in (TAG("oleObjects"),TAG("controls"),TAG("externalLinks"),TAG("legacyDrawing")) for x in root):reject("ACTIVE_CONTENT_NOT_ALLOWED")
   if sh.get("name")=="PriceList":chosen=root
  if chosen is None:reject("PRICE_LIST_NOT_FOUND")
  # Scan any extra worksheet part too; a template must not hide a second formula sheet.
  if len([n for n in names if re.fullmatch(r"xl/worksheets/[^/]+\.xml",n)])!=3:reject("UNEXPECTED_WORKSHEET_PART")
  strings=[]
  if "xl/sharedStrings.xml" in names:
   for si in read_xml(z,"xl/sharedStrings.xml").iter(TAG("si")):
    strings.append("".join(t.text or "" for t in si.iter(TAG("t"))))
    if len(strings)>100000:reject("SHARED_STRING_LIMIT")
  grid={}
  for c in chosen.iter(TAG("c")):
   ref=c.get("r","");m=CELL.fullmatch(ref)
   if not m:reject("INVALID_CELL_REFERENCE")
   col,row=m.groups();row=int(row);kind,value=get_text(c,strings)
   if not value:continue
   if len(value)>1500:reject("CELL_TOO_LONG")
   if ref in grid:reject("DUPLICATE_CELL_REFERENCE")
   if row>2007:reject("ROW_LIMIT")
   if row>=7 and col not in tuple(chr(66+i) for i in range(len(COLUMNS))):reject("UNEXPECTED_PRICE_COLUMN")
   grid[ref]=(kind,value)
  for i,k in enumerate(COLUMNS):
   if grid.get(chr(66+i)+"7")!=("text",k):reject("COLUMN_CONTRACT_MISMATCH")
  rows=[]
  for row_number in range(8,2008):
   cells=[grid.get(chr(66+i)+str(row_number),("blank","")) for i in range(len(COLUMNS))]
   if not any(value for _,value in cells):continue
   out={};issues=[]
   for k,(kind,value) in zip(COLUMNS,cells):
    value=value.strip()
    if kind=="blank":out[k]="";continue
    try:
     if kind=="numeric":
      if k in NUMERIC:out[k]=numeric_text(value)
      elif k in DATES:out[k]=stored_date(value,epoch1904)
      else:issues.append({"field":k,"reason":"TEXT_IDENTITY_REQUIRED"});out[k]=value
     elif kind=="date" and k in DATES:
      if not re.fullmatch(r"\d{4}-\d{2}-\d{2}(?:T00:00:00(?:\.0+)?Z?)?",value):raise WorkbookRejected("INVALID_DATE_STORAGE")
      out[k]=dt.date.fromisoformat(value[:10]).isoformat()
     elif kind=="text":
      # Do not guess decimal comma / thousands notation or silently normalize supplier codes.
      out[k]=value
      if k in NUMERIC and value and not re.fullmatch(r"\d+(?:\.\d+)?",value):issues.append({"field":k,"reason":"AMBIGUOUS_NUMERIC_TEXT"})
      if k in DATES and value:
       if not re.fullmatch(r"\d{4}-\d{2}-\d{2}",value):raise WorkbookRejected("DATE_TEXT_FORMAT")
       dt.date.fromisoformat(value)
     else:raise WorkbookRejected("UNSUPPORTED_CELL_TYPE")
    except (WorkbookRejected,ValueError) as exc:
     issues.append({"field":k,"reason":exc.args[0] if isinstance(exc,WorkbookRejected) else "INVALID_DATE_STORAGE"});out[k]=value
   rows.append({"sheet_row":row_number,"data":out,"issues":issues})
  return {"schema":"werkar-price-workbook-v1","sha256":hashlib.sha256(data).hexdigest(),"rows":rows}

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("input",type=pathlib.Path);parser.add_argument("output",type=pathlib.Path)
 ns=parser.parse_args()
 try:
  if ns.input.resolve()==ns.output.resolve() or ns.input.suffix.lower()!=".xlsx" or ns.input.stat().st_size>MAX_FILE:reject("INVALID_PATH_OR_SIZE")
  result=parse_xlsx(ns.input.read_bytes())
  # Exclusive create: do not overwrite input or previous private evidence.
  with ns.output.open("x",encoding="utf-8") as f:json.dump(result,f,ensure_ascii=False,separators=(",",":"))
 except (WorkbookRejected,OSError,zipfile.BadZipFile,RuntimeError) as err:print(f"Workbook rejected: {err}",file=sys.stderr);return 1
 print(f"Read-only preview input: {len(result['rows'])} rows; {sum(bool(r['issues']) for r in result['rows'])} typed-cell review rows. No prices committed.")
 return 0
if __name__=="__main__":sys.exit(main())
