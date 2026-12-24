"""0030 candidate on only v3 0029, in-memory synthetic SQLite; no D1."""
import unittest,json,hashlib,datetime
from pathlib import Path
import supplier_variant_review_v3_draft_test as v3
ROOT=Path(__file__).resolve().parents[1]
DRAFT=ROOT/'docs/product-supply/pending-migrations/0030_supplier_price_version_history.sql'
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
class PriceDraft(unittest.TestCase):
 def setUp(self):
  self.fixture=v3.ReviewV3();self.fixture.setUp();self.db=self.fixture.db
  self.fixture.initial()
  self.fixture.commit(self.fixture.issue('proposed',binding='v2',product='p2',supplier_reference='00046',variant_label='1000x2100',collision_key=sha('normalized2')))
  self.fixture.commit(self.fixture.issue('verified',binding='v2',expected=1,state='proposed',product='p2',actor='a',supplier_reference='00046',variant_label='1000x2100',collision_key=sha('normalized2')))
  self.db.row_factory=__import__('sqlite3').Row
  assert not (ROOT/'database'/DRAFT.name).exists()
  self.db.executescript(DRAFT.read_text());self.sequence=0
  self.today=datetime.datetime.fromtimestamp(self.fixture.now,datetime.timezone.utc).date()
  self.file=sha('synthetic file 1');self.register(self.file,1)
 def tearDown(self):self.fixture.tearDown()
 def day(self,delta=0):return (self.today+datetime.timedelta(days=delta)).isoformat()
 def register(self,file,version):self.db.execute("INSERT INTO supplier_price_source_files(supplier_id,source_sha256,object_version,byte_count,registered_by) VALUES('s',?,?,50,'p')",(file,'synthetic-object-'+str(version)))
 def candidate(self,binding='v',source=None,row=8,price='123.456789',valid_from=None,valid_until=None,**patch):
  source=source or self.file
  v=self.db.execute("SELECT * FROM supplier_price_current_verified_variants WHERE binding_id=?",(binding,)).fetchone()
  head=self.db.execute("SELECT * FROM supplier_price_version_heads WHERE binding_id=?",(binding,)).fetchone()
  commercial=dict(unit='pcs',currency='CAD',net_unit_price=price,minimum_quantity='1',lead_time_days='0',valid_from=valid_from or self.day(-1),valid_until=valid_until or self.day(30),incoterm='EXW',named_place='Synthetic',glass_included='not_applicable',installation_included='no',freight_included='no',tax_included='no',price_list_reference='SYNTHETIC',remarks='')
  original=dict(werkar_sku=v['catalogue_sku'],manufacturer='DEMO',manufacturer_code='MODEL',series_finish='SERIES',supplier_reference=v['supplier_reference'],variant_size=v['variant_label'],**commercial)
  data=dict(schema='werkar-price-version-v1',supplier_id='s',binding_id=binding,product_id=v['product_id'],variant={k:v[k] for k in ['relationship_epoch','scope_sha256','evidence_sha256','snapshot_sha256','catalogue_sha256','evidence_ref','evidence_revision']},source=dict(sha256=source,sheet='PriceList',row=row,original=original),commercial=commercial,revision=head['revision']+1 if head else 1,previous_version_id=head['version_id'] if head else None,recorded_as_of=self.day(),effective_from=max(self.day(),commercial['valid_from']))
  data['variant']['revision']=v['revision']
  data['payload_sha256']=sha(json.dumps(data,separators=(',',':')));data['version_id']=sha('version'+data['payload_sha256'])
  data['expected_head']={k:head[k] for k in ['version_id','revision','payload_sha256','effective_from']} if head else None
  data.update(patch);return data
 def issue(self,candidates,actor='a',**patch):
  self.sequence+=1;seq=self.sequence;source=candidates[0]['source']['sha256']
  plan=dict(schema='werkar-price-version-approval-plan-v1',supplier_id='s',source_sha256=source,preview_sha256=sha('preview'+str(seq)),as_of=self.day(),actor_id=actor,actor_epoch=self.db.execute('SELECT MAX(epoch) FROM supplier_variant_actor_epochs WHERE actor_id=?',(actor,)).fetchone()[0],reason='Synthetic explicit approval',selected_rows=[v['source']['row'] for v in candidates],versions=candidates,writes_performed=False,eligible_for_order=False)
  plan.update(patch)
  data=dict(challenge_hash=sha('challenge'+str(seq)),session_hash=sha('session'+actor),plan_sha256=sha(json.dumps(plan,separators=(',',':'))),actor_id=actor,actor_epoch=plan['actor_epoch'],supplier_id='s',source_sha256=source,preview_sha256=plan['preview_sha256'],as_of=plan['as_of'],plan_json=json.dumps(plan,separators=(',',':')),issued_at=self.fixture.now,expires_at=self.fixture.now+120)
  self.db.execute('INSERT INTO supplier_price_approval_challenges('+','.join(data)+') VALUES('+','.join(['?']*len(data))+')',tuple(data.values()))
  return data
 def commit(self,data,**patch):
  receipt={k:data[k] for k in ['challenge_hash','session_hash','plan_sha256','actor_id']};receipt.update(patch)
  self.db.execute('INSERT INTO supplier_price_approval_receipts('+','.join(receipt)+') VALUES(?,?,?,?)',tuple(receipt.values()))
 def counts(self):return tuple(self.db.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ['supplier_price_approval_receipts','supplier_price_versions'])
 def current(self):return [tuple(r) for r in self.db.execute('SELECT binding_id,price,revision FROM supplier_price_effective_today ORDER BY binding_id')]
 def blocked(self,fn,*args,**kwargs):
  before=self.counts()
  with self.assertRaises(__import__('sqlite3').IntegrityError):fn(*args,**kwargs)
  self.assertEqual(before,self.counts())
 def test_exact_selected_batch_and_immutable_history(self):
  x=self.candidate();y=self.candidate('v2',row=9,price='111.25')
  c=self.issue([x,y]);self.assertEqual(self.counts(),(0,0));self.commit(c)
  self.assertEqual(self.counts(),(1,2));self.assertEqual(self.current(),[('v','123.456789',1),('v2','111.25',1)])
  self.blocked(self.commit,c)
  self.blocked(self.db.execute,"INSERT OR REPLACE INTO supplier_price_approval_receipts(challenge_hash,session_hash,plan_sha256,actor_id) VALUES(?,?,?,?)",tuple(c[k] for k in ['challenge_hash','session_hash','plan_sha256','actor_id']))
  self.blocked(self.db.execute,'UPDATE supplier_price_versions SET candidate_json=?',('{}',))
  self.blocked(self.db.execute,'DELETE FROM supplier_price_versions')
  replay=self.issue([self.candidate()]);self.blocked(self.commit,replay)
  file2=sha('second source');self.register(file2,2)
  v2=self.candidate(source=file2,price='130',valid_from=self.day(2),valid_until=self.day(6));self.commit(self.issue([v2]))
  self.assertEqual(self.current(),[('v','123.456789',1),('v2','111.25',1)])
  self.fixture.now+=3*86400;self.assertEqual(self.current(),[('v','130',2),('v2','111.25',1)])
  self.fixture.now+=4*86400;self.assertEqual(self.current(),[('v2','111.25',1)])
  self.assertEqual(self.counts(),(2,3))
 def test_atomic_rollback_on_second_row_and_head_race(self):
  first=self.candidate();second=self.candidate('v2',row=9,price='0')
  c=self.issue([first,second]);self.blocked(self.commit,c);self.assertEqual(self.counts(),(0,0))
  c1=self.issue([first]);c2=self.issue([first]);self.commit(c1);self.blocked(self.commit,c2)
  other=sha('other');self.register(other,2);one=self.candidate(source=other);stale=self.issue([one])
  self.fixture.catalogue('p1',2);self.blocked(self.commit,stale);self.assertEqual(self.current(),[])
  self.assertEqual(self.counts(),(1,1))
 def test_approval_expiry_role_replay_source_revocation_and_no_fallback(self):
  self.blocked(self.issue,[self.candidate()],actor='p')
  c=self.issue([self.candidate()])
  self.blocked(self.commit,c,session_hash=sha('wrong'));self.blocked(self.commit,c,plan_sha256=sha('wrong'))
  self.db.execute("DELETE FROM management_user_roles WHERE user_id='a'");self.db.execute("INSERT INTO management_user_roles VALUES('a','administrator')")
  self.blocked(self.commit,c)
  c=self.issue([self.candidate()]);self.fixture.now+=121;self.blocked(self.commit,c)
  self.commit(self.issue([self.candidate()]))
  file2=sha('new source');self.register(file2,2);self.commit(self.issue([self.candidate(source=file2,price='140')]))
  self.assertEqual(self.current(),[('v','140',2)])
  self.db.execute("INSERT INTO supplier_price_source_revocations(supplier_id,source_sha256,actor_id,reason) VALUES('s',?,'a','Synthetic revocation')",(file2,))
  self.assertEqual(self.current(),[]);self.assertEqual(self.counts(),(2,2))
  self.blocked(self.db.execute,"DELETE FROM supplier_price_source_revocations")
 def test_selected_rows_and_original_cells_guard(self):
  first=self.candidate();second=self.candidate('v2',row=9)
  self.blocked(self.issue,[first,second],selected_rows=[8,8])
  self.blocked(self.issue,[first,second],selected_rows=[8,10])
  self.blocked(self.issue,[first,first])
  for changed in ['0','0.000000','01','1e2','1.1234567','1.1.1']:
   v=self.candidate(price=changed);self.blocked(self.commit,self.issue([v]))
  v=self.candidate();v['commercial']['net_unit_price']='10';self.blocked(self.commit,self.issue([v]))
  v=self.candidate();v['source']['original']['supplier_reference']='00044';self.blocked(self.commit,self.issue([v]))
  v=self.candidate();v['variant']['snapshot_sha256']=sha('stale');self.blocked(self.commit,self.issue([v]))
  v=self.candidate();self.blocked(self.db.execute,'INSERT INTO supplier_price_versions VALUES(?,?,?)',(v['version_id'],sha('none'),json.dumps(v)))
  self.assertEqual(self.counts(),(0,0));self.assertEqual([tuple(r) for r in self.db.execute('PRAGMA integrity_check')],[('ok',)]);self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
if __name__=='__main__':unittest.main()
