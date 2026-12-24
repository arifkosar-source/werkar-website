"""P2D5 alternative SQL: synthetic only, no D1; exact atomic challenge commits."""
from pathlib import Path
import sqlite3,unittest,json,hashlib,time
ROOT=Path(__file__).resolve().parents[1]
DRAFT=ROOT/'docs/product-supply/pending-migrations/0029_supplier_price_variant_review_v3.sql'
def sha(value):return hashlib.sha256(value.encode()).hexdigest()
class ReviewV3(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.execute('PRAGMA foreign_keys=ON')
  for p in sorted((ROOT/'database').glob('*.sql')):self.db.executescript(p.read_text())
  for actor,role in [('a','administrator'),('p','procurement'),('f','finance')]:
   self.db.execute("INSERT INTO management_users(id,identity_subject,display_name,status) VALUES(?,?,?,'active')",(actor,actor,'Synthetic'))
   self.db.execute('INSERT INTO management_user_roles VALUES(?,?)',(actor,role))
  self.db.execute("INSERT INTO suppliers(id,name,country_code,city,status) VALUES('s','Synthetic','TR','Test','approved')")
  for p in ('p1','p2'):
   self.db.execute("INSERT INTO products(id,sku,name,category) VALUES(?,?,'Synthetic','window')",(p,p))
   self.db.execute("INSERT INTO supplier_products VALUES('s',?,'MODEL')",(p,))
  self.db.commit();assert not (ROOT/'database'/DRAFT.name).exists()
  self.db.executescript(DRAFT.read_text());self.sequence=0;self.now=int(time.time());self.db.create_function("unixepoch",0,lambda:self.now)
  self.scope=json.dumps({'schema':'werkar-supplier-variant-v1','kind':'configured','category':'window','width_mm':'900','height_mm':'2100','opening':'fixed','finish':'synthetic','glazing':'synthetic','hardware':'synthetic'},separators=(',',':'))
  for p in ('p1','p2'):
   self.catalogue(p,1);self.evidence('e'+p[-1],p,1)
 def tearDown(self):self.db.close()
 def catalogue(self,p,rev):
  self.db.execute("INSERT INTO supplier_variant_catalogue_snapshots VALUES(?,?,?,'DEMO','MODEL','SERIES','window',?,?)",(p,rev,p,sha(p+str(rev)),sha('source'+p+str(rev))))
 def evidence(self,ref,p,rev):
  self.db.execute("INSERT INTO supplier_variant_evidence VALUES(?,?,'s',?,?,?,?, 'a')",(ref,rev,p,'object-'+str(rev),sha(ref+str(rev)),20))
 def epoch(self,p):return self.db.execute("SELECT MAX(epoch) FROM supplier_variant_link_epochs WHERE supplier_id='s' AND product_id=?",(p,)).fetchone()[0]
 def issue(self,action='proposed',binding='v',expected=0,state=None,actor='p',product='p1',successor=None,**overrides):
  self.sequence+=1;key=sha('challenge'+str(self.sequence));now=self.now;ref='e'+product[-1]
  snapshot=self.db.execute('SELECT revision,catalogue_sha256 FROM supplier_variant_current_catalogue WHERE product_id=?',(product,)).fetchone()
  evidence=self.db.execute('SELECT revision,sha256 FROM supplier_variant_current_evidence WHERE ref=?',(ref,)).fetchone()
  prev=self.db.execute('SELECT snapshot_sha256 FROM supplier_price_variant_reviews WHERE binding_id=? AND revision=?',(binding,expected)).fetchone()
  if action in ('rejected','revoked'):
   old=self.db.execute('SELECT catalogue_revision,catalogue_sha256,evidence_ref,evidence_revision,evidence_sha256,relationship_epoch,scope_sha256,canonical_json,snapshot_sha256 FROM supplier_price_variant_reviews WHERE binding_id=? AND revision=?',(binding,expected)).fetchone()
   snapshot=old[:2];ref=old[2];evidence=old[3:5]
  data=dict(challenge_hash=key,session_hash=sha('session'+actor),plan_sha256=sha('plan'+str(self.sequence)),actor_id=actor,actor_epoch=self.db.execute('SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=?',(actor,)).fetchone()[0],action=action,binding_id=binding,successor_id=successor,expected_revision=expected,expected_state=state,expected_previous_snapshot_sha256=prev[0] if prev else None,expected_slot=binding if expected else None,supplier_id='s',product_id=product,supplier_reference='00045',variant_label='900x2100',collision_key=sha('normalized'),catalogue_sku=product,catalogue_revision=snapshot[0],catalogue_sha256=snapshot[1],link_reference='MODEL',supplier_lifecycle_count=0,relationship_epoch=self.epoch(product) if action not in ('revoked','rejected') else old[5],scope_json=self.scope,scope_sha256=sha(self.scope+product+str(snapshot[0])),canonical_json=self.scope,snapshot_sha256=sha(self.scope+product+str(snapshot[0])+str(evidence[0])),evidence_ref=ref,evidence_revision=evidence[0],evidence_sha256=evidence[1],reason='Synthetic review',issued_at=now,expires_at=now+120)
  if action in ('revoked','rejected'):data.update(scope_sha256=old[6],canonical_json=old[7],snapshot_sha256=old[8])
  data.update(overrides)
  self.db.execute('INSERT INTO supplier_variant_review_challenges('+','.join(data)+') VALUES('+','.join(['?']*len(data))+')',tuple(data.values()))
  return data
 def commit(self,c,**overrides):
  args={k:c[k] for k in ('challenge_hash','session_hash','plan_sha256','actor_id')};args.update(overrides)
  self.db.execute('INSERT INTO supplier_variant_review_commits('+','.join(args)+') VALUES(?,?,?,?)',tuple(args.values()))
 def current(self):return self.db.execute('SELECT binding_id,revision FROM supplier_price_current_verified_variants ORDER BY binding_id').fetchall()
 def counts(self):return tuple(self.db.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ['supplier_variant_review_commits','supplier_price_variant_identities','supplier_price_variant_reviews','supplier_variant_supersessions'])
 def blocked(self,fn,*args,**kwargs):
  before=self.counts()
  with self.assertRaises(sqlite3.IntegrityError):fn(*args,**kwargs)
  self.assertEqual(before,self.counts())
 def initial(self):
  c=self.issue();self.commit(c)
  v=self.issue('verified',expected=1,state='proposed',actor='a');self.commit(v)
  self.assertEqual(self.current(),[('v',2)])
 def test_authority_and_one_use_collision(self):
  self.blocked(self.issue,actor='f')
  c=self.issue();other=self.issue()
  self.blocked(self.commit,c,session_hash=sha('different'))
  self.blocked(self.commit,c,plan_sha256=sha('different'))
  self.commit(c);self.assertEqual(self.counts(),(1,1,1,0))
  self.blocked(self.commit,c);self.blocked(self.commit,other)
  self.blocked(self.issue,'verified',expected=1,state='proposed',actor='p')
  v=self.issue('verified',expected=1,state='proposed',actor='a')
  self.db.execute("UPDATE management_users SET status='disabled' WHERE id='a'");self.blocked(self.commit,v)
  self.db.execute("UPDATE management_users SET status='active' WHERE id='a'");self.blocked(self.commit,v)
  v=self.issue('verified',expected=1,state='proposed',actor='a');self.commit(v)
  self.assertEqual(self.current(),[('v',2)])
  self.blocked(self.db.execute,"INSERT OR REPLACE INTO supplier_variant_review_commits(challenge_hash,session_hash,plan_sha256,actor_id) VALUES(?,?,?,?)",(v['challenge_hash'],v['session_hash'],v['plan_sha256'],v['actor_id']))
 def test_current_sources_and_stale_after_preview(self):
  c=self.issue();self.catalogue('p1',2);self.blocked(self.commit,c)
  c=self.issue();self.evidence('e1','p1',2);self.blocked(self.commit,c)
  c=self.issue();self.db.execute("UPDATE supplier_products SET supplier_reference='changed' WHERE product_id='p1'");self.db.execute("UPDATE supplier_products SET supplier_reference='MODEL' WHERE product_id='p1'");self.blocked(self.commit,c)
  self.initial()
  self.catalogue('p1',3);self.assertEqual(self.current(),[])
  self.commit(self.issue('proposed',expected=2,state='verified'))
  self.commit(self.issue('verified',expected=3,state='proposed',actor='a'));self.assertEqual(self.current(),[('v',4)])
  self.db.execute("INSERT INTO supplier_variant_evidence_revocations VALUES('e1',2,'a','Synthetic revoke')")
  self.assertEqual(self.current(),[])
  self.commit(self.issue('revoked',expected=4,state='verified',actor='a'));self.assertEqual(self.current(),[])
  self.blocked(self.db.execute,"DELETE FROM supplier_variant_evidence_revocations")
 def test_atomic_supersession_rollback(self):
  self.initial();self.commit(self.issue('revoked',expected=2,state='verified',actor='a'))
  bad=self.issue('supersede',expected=3,state='revoked',actor='a',product='p2',successor='v2',evidence_sha256=sha('wrong'))
  self.blocked(self.commit,bad);self.assertEqual(self.db.execute("SELECT id FROM supplier_variant_current_slot").fetchall(),[('v',)])
  good=self.issue('supersede',expected=3,state='revoked',actor='a',product='p2',successor='v2')
  self.commit(good);self.assertEqual(self.counts(),(4,2,4,1));self.assertEqual(self.current(),[])
  self.assertEqual(self.db.execute("SELECT id FROM supplier_variant_current_slot").fetchall(),[('v2',)])
  self.blocked(self.commit,good)
  self.commit(self.issue('verified',binding='v2',expected=1,state='proposed',actor='a',product='p2'));self.assertEqual(self.current(),[('v2',2)])
  self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[]);self.assertEqual(self.db.execute('PRAGMA integrity_check').fetchall(),[('ok',)])
 def test_direct_write_and_expired_challenge(self):
  self.blocked(self.db.execute,"INSERT INTO supplier_price_variant_identities(id,supplier_id,product_id,supplier_reference,variant_label,collision_key,proposed_by) VALUES('x','s','p1','r','l',?,'a')",(sha('x'),))
  now=self.now;self.blocked(self.issue,issued_at=now-10,expires_at=now-1)
  self.blocked(self.issue,issued_at=now,expires_at=now+301)
  c=self.issue();self.now+=121;self.blocked(self.commit,c)
  self.initial()
  self.blocked(self.db.execute,"UPDATE supplier_variant_catalogue_snapshots SET source_sha256=?", (sha('change'),))
  self.blocked(self.db.execute,"INSERT OR REPLACE INTO supplier_variant_catalogue_snapshots VALUES('p1',1,'p1','DEMO','MODEL','SERIES','window',?,?)",(sha('x'),sha('y')))
if __name__=='__main__':unittest.main()
