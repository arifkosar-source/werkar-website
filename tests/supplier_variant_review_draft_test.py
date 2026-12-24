"""Synthetic SQLite verification of the explicitly non-deployed variant review candidate."""
from pathlib import Path
import sqlite3,unittest,hashlib,json
ROOT=Path(__file__).resolve().parents[1]
DRAFT=ROOT/'docs/product-supply/pending-migrations/0029_supplier_price_variant_review.sql'
class ReviewDraft(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.execute('PRAGMA foreign_keys=ON')
  for p in sorted((ROOT/'database').glob('*.sql')):self.db.executescript(p.read_text())
  assert not (ROOT/'database'/DRAFT.name).exists()
  self.db.executescript(DRAFT.read_text())
  for user,role,status in [('a','administrator','active'),('p','procurement','active'),('f','finance','active'),('d','administrator','disabled')]:
   self.db.execute('INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,?)',(user,'synthetic-'+user,'Synthetic',status))
   self.db.execute('INSERT INTO management_user_roles(user_id,role) VALUES(?,?)',(user,role))
  self.db.execute("INSERT INTO suppliers(id,name,country_code,city,status) VALUES('s','Synthetic','TR','Test','approved')")
  for i in (1,2):
   self.db.execute('INSERT INTO products(id,sku,name,category) VALUES(?,?,?,?)',(f'p{i}',f'WK-SYN-{i}','Synthetic','window'))
   self.db.execute('INSERT INTO supplier_products(supplier_id,product_id,supplier_reference) VALUES(?,?,?)',('s',f'p{i}','MODEL'))
  self.scope=json.dumps({'schema':'werkar-supplier-variant-v1','kind':'configured','spec':{'width_mm':'900','height_mm':'2100','opening':'fixed','glazing':'synthetic'}},separators=(',',':'),sort_keys=True)
  self.sha=hashlib.sha256(self.scope.encode()).hexdigest();self.evidence=hashlib.sha256(b'Synthetic evidence').hexdigest()
 def tearDown(self):self.db.close()
 def identity(self,id='v',product='p1',reference='00045',label='900x2100 mm',actor='p'):
  self.db.execute('INSERT INTO supplier_price_variant_identities(id,supplier_id,product_id,supplier_reference,variant_label,proposed_by) VALUES(?,?,?,?,?,?)',(id,'s',product,reference,label,actor))
 def review(self,revision,state,actor='a',id='v',scope=None,evidence=None,model='MODEL',sku='WK-SYN-1',lifecycle=0):
  value=self.scope if scope is None else scope
  self.db.execute('INSERT INTO supplier_price_variant_reviews(binding_id,revision,state,catalogue_sku,link_reference,supplier_lifecycle_count,scope_json,scope_sha256,evidence_ref,evidence_sha256,actor_id,reason) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',(id,revision,state,sku,model,lifecycle,value,hashlib.sha256(value.encode()).hexdigest(),'SYNTHETIC-EVIDENCE',evidence or self.evidence,actor,'Synthetic explicit review'))
 def current(self):return self.db.execute('SELECT binding_id,revision FROM supplier_price_current_verified_variants ORDER BY binding_id').fetchall()
 def blocked(self,fn,*args,**kwargs):
  with self.assertRaises(sqlite3.IntegrityError):fn(*args,**kwargs)
 def test_proposal_verification_revocation_and_revision(self):
  self.identity();self.blocked(self.review,1,'verified');self.review(1,'proposed',actor='p');self.assertEqual(self.current(),[])
  self.blocked(self.review,2,'verified',actor='p');self.blocked(self.review,2,'verified',actor='f');self.blocked(self.review,3,'verified')
  self.blocked(self.review,2,'verified',evidence='b'*64);self.blocked(self.review,2,'verified',scope='{}');self.review(2,'verified');self.assertEqual(self.current(),[('v',2)])
  self.review(3,'revoked');self.assertEqual(self.current(),[]);self.review(4,'proposed',actor='p');self.review(5,'verified');self.assertEqual(self.current(),[('v',5)])
  self.blocked(self.db.execute,"UPDATE supplier_price_variant_reviews SET reason='tamper'");self.blocked(self.db.execute,"DELETE FROM supplier_price_variant_reviews");self.blocked(self.db.execute,"UPDATE supplier_price_variant_identities SET variant_label='tamper'")
  self.assertEqual(self.db.execute('SELECT COUNT(*) FROM supplier_price_variant_reviews').fetchone()[0],5)
 def test_explicit_exact_variant_scope_and_collision(self):
  self.identity();self.blocked(self.identity,'same','p2','00045','900X2100 MM')
  self.identity('other','p1','00045','1000x2100 mm')
  self.blocked(self.identity,'orphan','missing','new ref','new label');self.blocked(self.identity,'finance','p1','f','f',actor='f');self.blocked(self.identity,'disabled','p1','d','d',actor='d')
  self.review(1,'proposed',actor='p');self.review(2,'verified');self.assertEqual(self.current(),[('v',2)])
  self.review(3,'proposed',actor='p');self.assertEqual(self.current(),[])
  self.review(4,'rejected');self.assertEqual(self.current(),[])
 def test_supplier_product_and_link_changes_hold_binding(self):
  self.identity();self.review(1,'proposed',actor='p');self.review(2,'verified');self.assertEqual(self.current(),[('v',2)])
  self.db.execute("UPDATE products SET sku='WK-SYN-CHANGED' WHERE id='p1'");self.assertEqual(self.current(),[])
  self.db.execute("UPDATE products SET sku='WK-SYN-1' WHERE id='p1'");self.assertEqual(self.current(),[('v',2)])
  self.db.execute("UPDATE supplier_products SET supplier_reference='CHANGED' WHERE supplier_id='s' AND product_id='p1'");self.assertEqual(self.current(),[])
  self.blocked(self.review,3,'proposed',actor='p')
  self.review(3,'proposed',actor='p',model='CHANGED');self.review(4,'verified',model='CHANGED');self.assertEqual(self.current(),[('v',4)])
  self.db.execute("UPDATE suppliers SET status='inactive' WHERE id='s'");self.assertEqual(self.current(),[])
  self.db.execute("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,new_values) VALUES('h1','s','a','deactivate','Synthetic lifecycle','{}')")
  self.db.execute("UPDATE suppliers SET status='approved' WHERE id='s'")
  self.db.execute("INSERT INTO supplier_change_history(id,supplier_id,actor_id,action,reason,new_values) VALUES('h2','s','a','activate','Synthetic lifecycle','{}')")
  self.assertEqual(self.current(),[])
  self.blocked(self.review,5,'proposed',actor='p',model='CHANGED')
  self.review(5,'proposed',actor='p',model='CHANGED',lifecycle=2);self.review(6,'verified',model='CHANGED',lifecycle=2);self.assertEqual(self.current(),[('v',6)])
  self.db.execute("INSERT INTO supplier_archives(supplier_id,actor_id,reason) VALUES('s','a','Synthetic archive')");self.assertEqual(self.current(),[])
  self.assertEqual(self.db.execute('PRAGMA integrity_check').fetchall(),[('ok',)]);self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
if __name__=='__main__':unittest.main()
