"""Alternative pending migration only: synthetic SQLite, never real data."""
from pathlib import Path
import sqlite3,unittest,hashlib,json,unicodedata
ROOT=Path(__file__).resolve().parents[1]
DRAFT=ROOT/'docs/product-supply/pending-migrations/0029_supplier_price_variant_review_v2.sql'
def collision(ref,label):
 return hashlib.sha256(json.dumps(['werkar-variant-collision-v1',*[unicodedata.normalize('NFKC',v).upper().lower() for v in (ref,label)]],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
class Alternate(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.execute('PRAGMA foreign_keys=ON')
  for p in sorted((ROOT/'database').glob('*.sql')):self.db.executescript(p.read_text())
  for actor,role in [('a','administrator'),('p','procurement'),('f','finance')]:
   self.db.execute("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'active')",(actor,actor,'Synthetic'))
   self.db.execute('INSERT INTO management_user_roles(user_id,role) VALUES(?,?)',(actor,role))
  self.db.execute("INSERT INTO suppliers(id,name,country_code,city,status) VALUES('s','Synthetic','TR','Test','approved')")
  for p in ('p1','p2','p3'):
   self.db.execute("INSERT INTO products(id,sku,name,category) VALUES(?,?,'Synthetic','window')",(p,p))
   self.db.execute("INSERT INTO supplier_products(supplier_id,product_id,supplier_reference) VALUES('s',?,'MODEL')",(p,))
  self.db.commit()
  assert not (ROOT/'database'/DRAFT.name).exists()
  self.db.executescript(DRAFT.read_text())
  self.scope=json.dumps({'schema':'werkar-supplier-variant-v1','kind':'configured','category':'window','width_mm':'900','height_mm':'2100','opening':'fixed','finish':'synthetic','glazing':'synthetic','hardware':'synthetic'},separators=(',',':'))
 def tearDown(self):self.db.close()
 def identity(self,id='v',product='p1',ref='00045',label='900x2100',actor='p',predecessor=None,key=None):
  self.db.execute('INSERT INTO supplier_price_variant_identities(id,supplier_id,product_id,supplier_reference,variant_label,collision_key,predecessor_id,proposed_by) VALUES(?,?,?,?,?,?,?,?)',(id,'s',product,ref,label,key or collision(ref,label),predecessor,actor))
 def epoch(self,product):return self.db.execute("SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id='s' AND product_id=?",(product,)).fetchone()[0]
 def review(self,revision,state,id='v',product='p1',actor='a',epoch=None,reference='MODEL',evidence='e1',evidence_revision=1):
  self.db.execute('INSERT INTO supplier_price_variant_reviews(binding_id,revision,state,catalogue_sku,link_reference,supplier_lifecycle_count,relationship_epoch,scope_json,scope_sha256,evidence_ref,evidence_revision,evidence_sha256,actor_id,reason) VALUES(?,?,?,?,?,0,?,?,?,?,?,?,?,?)',(id,revision,state,product,reference,epoch or self.epoch(product),self.scope,hashlib.sha256(self.scope.encode()).hexdigest(),evidence,evidence_revision,hashlib.sha256(evidence.encode()).hexdigest(),actor,'Synthetic review'))
 def event(self,old='v',new='v2',revision=3,actor='a'):
  self.db.execute("INSERT INTO supplier_variant_supersessions(old_binding_id,new_binding_id,old_revision,actor_id,reason) VALUES(?,?,?,?,'Synthetic explicit correction')",(old,new,revision,actor))
 def current(self):return self.db.execute('SELECT binding_id,revision FROM supplier_price_current_verified_variants ORDER BY binding_id').fetchall()
 def slots(self):return self.db.execute('SELECT id FROM supplier_variant_current_slot ORDER BY id').fetchall()
 def blocked(self,fn,*args,**kwargs):
  with self.assertRaises(sqlite3.IntegrityError):fn(*args,**kwargs)
 def initial(self):
  self.identity();self.review(1,'proposed',actor='p');self.review(2,'verified')
 def test_epoch_changes_back_never_reactivate(self):
  self.initial();self.assertEqual(self.current(),[('v',2)]);old=self.epoch('p1')
  for sql in [
   "UPDATE supplier_products SET supplier_reference='OTHER' WHERE product_id='p1'",
   "UPDATE supplier_products SET supplier_reference='MODEL' WHERE product_id='p1'",
   "DELETE FROM supplier_products WHERE product_id='p1'",
   "INSERT INTO supplier_products VALUES('s','p1','MODEL')",
   "UPDATE products SET sku='changed' WHERE id='p1'",
   "UPDATE products SET sku='p1' WHERE id='p1'",
   "UPDATE suppliers SET status='inactive' WHERE id='s'",
   "UPDATE suppliers SET status='approved' WHERE id='s'",
   "INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES('s','a','Synthetic')",
   "DELETE FROM supplier_archives WHERE supplier_id='s'"
  ]:
   self.db.execute(sql);self.assertEqual(self.current(),[]);self.assertGreater(self.epoch('p1'),old);old=self.epoch('p1')
  self.blocked(self.review,3,'proposed',epoch=1)
  self.review(3,'proposed',actor='p');self.review(4,'verified');self.assertEqual(self.current(),[('v',4)])
  self.blocked(self.db.execute,'DELETE FROM supplier_variant_link_epochs')
  self.blocked(self.db.execute,"INSERT OR REPLACE INTO supplier_variant_link_epochs(epoch,supplier_id,product_id,action) VALUES(1,'s','p1','baseline')")
 def test_supersession_atomic_rollback_and_current(self):
  self.initial();self.blocked(self.identity,'v2','p2',actor='a',predecessor='v')
  self.review(3,'revoked')
  self.blocked(self.identity,'v2','p2',actor='p',predecessor='v')
  self.db.execute('SAVEPOINT correction')
  self.identity('v2','p2',actor='a',predecessor='v')
  self.review(1,'proposed',id='v2',product='p2',evidence='e1')
  self.blocked(self.event) # reused document revision
  self.db.execute('ROLLBACK TO correction');self.db.execute('RELEASE correction')
  self.assertEqual(self.slots(),[('v',)])
  self.assertEqual(self.db.execute("SELECT count(*) FROM supplier_price_variant_identities WHERE id='v2'").fetchone(),(0,))
  with self.db:
   self.identity('v2','p2',actor='a',predecessor='v')
   self.review(1,'proposed',id='v2',product='p2',evidence='e2')
   self.blocked(self.review,2,'verified',id='v2',product='p2',evidence='e2')
   self.blocked(self.event,revision=2);self.blocked(self.event,actor='p')
   self.event()
  self.assertEqual(self.current(),[]);self.assertEqual(self.slots(),[('v2',)])
  self.blocked(self.review,4,'proposed');self.blocked(self.event)
  self.review(2,'verified',id='v2',product='p2',evidence='e2');self.assertEqual(self.current(),[('v2',2)])
  self.blocked(self.db.execute,'DELETE FROM supplier_variant_supersessions')
  self.review(3,'revoked',id='v2',product='p2',evidence='e2')
  self.identity('v3','p3',actor='a',predecessor='v2')
  self.review(1,'proposed',id='v3',product='p3',evidence='e3')
  self.event('v2','v3');self.assertEqual(self.slots(),[('v3',)])
  self.assertEqual(self.current(),[])
  self.assertEqual(self.db.execute('PRAGMA integrity_check').fetchall(),[('ok',)])
  self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
 def test_exact_multiple_and_collision(self):
  self.identity()
  self.blocked(self.identity,'v2','p2',ref='０００４５',label='900x2100')
  self.blocked(self.identity,'v2','p2',label='900X2100',key='a'*64)
  self.identity('other','p1',label='1000x2100')
  for id in ('v','other'):
   self.review(1,'proposed',id=id,actor='p');self.review(2,'verified',id=id)
  self.assertEqual(self.current(),[('other',2),('v',2)])
 def test_stale_successor_cannot_activate(self):
  self.initial();self.review(3,'revoked')
  self.identity('v2','p2',actor='a',predecessor='v');self.review(1,'proposed',id='v2',product='p2',evidence='e2')
  self.db.execute("UPDATE supplier_products SET supplier_reference='changed' WHERE product_id='p2'")
  self.db.execute("UPDATE supplier_products SET supplier_reference='MODEL' WHERE product_id='p2'")
  self.blocked(self.event)
  self.assertEqual(self.current(),[]);self.assertEqual(self.slots(),[('v',)])
if __name__=='__main__':unittest.main()
