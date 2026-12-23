"""Synthetic XLSX parser fixtures. No real prices or records."""
import io, zipfile, unittest, pathlib, importlib.util, xml.etree.ElementTree as ET
from datetime import date
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("reader",ROOT/"scripts/read-supplier-price-workbook.py")
reader=importlib.util.module_from_spec(spec);spec.loader.exec_module(reader)
N=reader.NS;R=reader.REL;P=reader.PKG
q=lambda name:f"{{{N}}}{name}"
def create_fixture(*,values=None,formula=False,formula_guide=False,external=False,macro=False,wrong_key=False,hidden=False,date1904=False,bad_column=False,duplicate=False):
    values=values or {}
    book=ET.Element(q("workbook"));ET.SubElement(book,q("workbookPr"),{"date1904":"1" if date1904 else "0"});shs=ET.SubElement(book,q("sheets"))
    rels=ET.Element(f"{{{P}}}Relationships")
    for i,name in enumerate(["PriceList","Guide","Catalogue"],1):
        ET.SubElement(shs,q("sheet"),{"name":name,"sheetId":str(i),f"{{{R}}}id":f"r{i}",**({"state":"hidden"} if hidden and i==2 else {})})
        ET.SubElement(rels,f"{{{P}}}Relationship",{"Id":f"r{i}","Type":R+"/worksheet","Target":f"worksheets/sheet{i}.xml"})
    ET.SubElement(rels,f"{{{P}}}Relationship",{"Id":"meta","Type":"http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties","Target":"/docProps/core.xml"})
    if external:ET.SubElement(rels,f"{{{P}}}Relationship",{"Id":"risk","Type":R+"/externalLink","Target":"https://example.invalid","TargetMode":"External"})
    def ws(i):
        root=ET.Element(q("worksheet"));data=ET.SubElement(root,q("sheetData"))
        if i==1:
            head=ET.SubElement(data,q("row"),{"r":"7"})
            for j,k in enumerate(reader.COLUMNS):
                c=ET.SubElement(head,q("c"),{"r":chr(66+j)+"7","t":"inlineStr"});ins=ET.SubElement(c,q("is"));ET.SubElement(ins,q("t")).text="bad" if wrong_key and j==0 else k
            row=ET.SubElement(data,q("row"),{"r":"8"})
            for col,(kind,value) in values.items():
                c=ET.SubElement(row,q("c"),{"r":col+"8","t":kind})
                ET.SubElement(c,q("v")).text=str(value)
            if bad_column:ET.SubElement(ET.SubElement(row,q("c"),{"r":"W8","t":"str"}),q("v")).text="extra"
            if duplicate:ET.SubElement(ET.SubElement(row,q("c"),{"r":"B8","t":"str"}),q("v")).text="DUP"
            if formula:ET.SubElement(ET.SubElement(row,q("c"),{"r":"J9"}),q("f")).text="1+1"
        if i==2 and formula_guide:ET.SubElement(ET.SubElement(ET.SubElement(data,q("row"),{"r":"1"}),q("c"),{"r":"A1"}),q("f")).text="1+1"
        return ET.tostring(root)
    output=io.BytesIO()
    with zipfile.ZipFile(output,"w",compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml",b"<Types/>")
        z.writestr("xl/workbook.xml",ET.tostring(book));z.writestr("xl/_rels/workbook.xml.rels",ET.tostring(rels))
        for i in range(1,4):z.writestr(f"xl/worksheets/sheet{i}.xml",ws(i))
        if macro:z.writestr("xl/vbaProject.bin",b"not executed")
    return output.getvalue()
class ParserTests(unittest.TestCase):
    def test_value_types_and_exact_decimal(self):
        # Excel's serial for 2026-12-24
        serial=(date(2026,12,24)-date(1899,12,30)).days
        fixture=create_fixture(values={"B":("str","WK-PEKSAN-22"),"F":("str","000045"),"J":("n","123.456789"),"K":("n","2.5"),"L":("n","0"),"M":("n",serial),"N":("d","2027-01-01T00:00:00Z")})
        data=reader.parse_xlsx(fixture);row=data["rows"][0]
        self.assertEqual(row["sheet_row"],8);self.assertEqual(len(data["sha256"]),64)
        self.assertEqual(row["data"]["supplier_reference"],"000045");self.assertEqual(row["data"]["net_unit_price"],"123.456789");self.assertEqual(row["data"]["minimum_quantity"],"2.5");self.assertEqual(row["data"]["lead_time_days"],"0")
        self.assertEqual(row["data"]["valid_from"],"2026-12-24");self.assertEqual(row["data"]["valid_until"],"2027-01-01");self.assertEqual(row["issues"],[])
    def test_blank_and_ambiguous_values(self):
        row=reader.parse_xlsx(create_fixture(values={"B":("str","SKU"),"F":("n","45"),"M":("str","12/24/2026"),"J":("str","1,234")}))["rows"][0]
        self.assertEqual({x["reason"] for x in row["issues"]},{"TEXT_IDENTITY_REQUIRED","DATE_TEXT_FORMAT","AMBIGUOUS_NUMERIC_TEXT"})
        blank=reader.parse_xlsx(create_fixture(values={"B":("str","SKU")}))["rows"][0]
        self.assertEqual(blank["data"]["net_unit_price"],"");self.assertEqual(blank["issues"],[])
    def test_macros_external_and_formulas(self):
        for kw in [{"macro":True},{"external":True},{"formula":True},{"formula_guide":True},{"hidden":True},{"bad_column":True},{"duplicate":True,"values":{"B":("str","SKU")}},{"wrong_key":True}]:
            with self.subTest(kw=kw),self.assertRaises(reader.WorkbookRejected):reader.parse_xlsx(create_fixture(**kw))
    def test_excel_dates(self):
        row=reader.parse_xlsx(create_fixture(values={"M":("n","60")}))["rows"][0]
        self.assertEqual(row["issues"][0]["reason"],"EXCEL_PHANTOM_DAY")
        serial=(date(2026,12,24)-date(1904,1,1)).days
        row=reader.parse_xlsx(create_fixture(values={"M":("n",serial)},date1904=True))["rows"][0]
        self.assertEqual(row["data"]["valid_from"],"2026-12-24")
if __name__=="__main__":unittest.main()
