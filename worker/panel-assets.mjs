import {copyFileSync,mkdirSync,readFileSync,cpSync} from 'node:fs';
import {join} from 'node:path';

export function packagePanel(root,assets){
  mkdirSync(join(assets, 'js'), { recursive: true });
  mkdirSync(join(assets, 'images', 'flags'), { recursive: true });
  copyFileSync(join(root, 'management.html'), join(assets, 'management.html'));
  copyFileSync(join(root,'project-catalog.css'),join(assets,'project-catalog.css'));
  const catalogDir=join('images','project-catalog');
  mkdirSync(join(assets,catalogDir),{recursive:true});
  const cards=JSON.parse(readFileSync(join(root,'js','project-catalog-data.js'),'utf8').trim().replace(/^(?:window|globalThis)\.werkarCatalog=/,'').replace(/;$/,''));
  for(const {id} of cards){
    if(!/^[a-z]+-\d+$/.test(id))throw Error('Invalid catalog image id');
    const photo=join(catalogDir,id+'.jpg');
    copyFileSync(join(root,photo),join(assets,photo));
  }
  const panelAssets = [
    'project-catalog.js','project-catalog-data.js','project-variants.js','order-costing.js','shipment-board.js','project-results.js',
    'management.js', 'field-survey.js', 'management-field-survey.js', 'management-field-survey.css', 'management-icons.js','business-card-parser.js','business-card-qr.js','management-card-scan.js','management-card-scan.css','werkar-contact-formats.js','management-supplier-resources.js','management-supplier-price-preview.js','management-supplier-price-preview.css','management-supplier-directory.js', 'management-supplier-directory.css', 'management-help.js', 'management-help-data.js', 'management-cockpit.js', 'management-brand.js', 'management-export-expenses.js', 'management-export-costs.json', 'management-forms.js', 'management-forms.css',
    'management-form-data.js', 'management-form-certifications.json', 'management-form-phone.js', 'management-form-data.LICENSE.txt',
    'language-picker.js', 'language-picker.css',
  ];
  for (const file of panelAssets) {
    copyFileSync(join(root, 'js', file), join(assets, 'js', file));
  }
  cpSync(join(root,'js','qr-runtime'),join(assets,'js','qr-runtime'),{recursive:true});
  cpSync(join(root,'js','ocr-runtime'),join(assets,'js','ocr-runtime'),{recursive:true});
  for (const file of ['canada.svg', 'france.svg', 'germany.svg', 'turkey.svg']) {
    copyFileSync(join(root, 'images', 'flags', file), join(assets, 'images', 'flags', file));
  }
  mkdirSync(join(assets, 'images', 'brand'), { recursive: true });
  for (const file of ['werkar-logo-acik-yatay.svg','werkar-logo-koyu-yatay.svg','werkar-amblem-kare.svg']) {
    copyFileSync(join(root, 'images', 'brand', file), join(assets, 'images', 'brand', file));
  }
}
