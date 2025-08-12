import ExcelJS from 'exceljs';

export async function exportWorkbook(db) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Softedia';

  const pages = db.prepare(`SELECT * FROM pages ORDER BY sort ASC`).all();
  const categories = db.prepare(`SELECT * FROM categories`).all();
  const resources = db.prepare(`SELECT * FROM resources`).all();

  const s1 = wb.addWorksheet('Pages');
  s1.columns = [
    { header: 'id', key: 'id' }, { header: 'name', key: 'name' },
    { header: 'slug', key: 'slug' }, { header: 'description', key: 'description' },
    { header: 'sort', key: 'sort' }
  ];
  s1.addRows(pages);

  const s2 = wb.addWorksheet('Categories');
  s2.columns = [
    { header: 'id', key: 'id' }, { header: 'name', key: 'name' },
    { header: 'pageId', key: 'pageId' }, { header: 'icon', key: 'icon' },
    { header: 'sort', key: 'sort' }, { header: 'description', key: 'description' }
  ];
  s2.addRows(categories);

  const s3 = wb.addWorksheet('Resources');
  s3.columns = [
    { header: 'id', key: 'id' }, { header: 'title', key: 'title' },
    { header: 'href', key: 'href' }, { header: 'description', key: 'description' },
    { header: 'tags', key: 'tags' }, { header: 'pageId', key: 'pageId' },
    { header: 'categoryId', key: 'categoryId' }, { header: 'createdAt', key: 'createdAt' },
    { header: 'updatedAt', key: 'updatedAt' }
  ];
  s3.addRows(resources.map(r => ({ ...r, tags: r.tags || '' })));

  wb.addWorksheet('Subcategories');

  const buf = await wb.xlsx.writeBuffer();
  return buf;
}

export async function importWorkbook(db, fileBuffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(fileBuffer);

  const tx = db.transaction((data) => {
    db.exec('DELETE FROM resources; DELETE FROM categories; DELETE FROM pages;');

    const insPage = db.prepare(`INSERT INTO pages (id,name,slug,description,sort) VALUES (@id,@name,@slug,@description,@sort)`);
    data.pages.forEach(p => insPage.run(p));

    const insCat = db.prepare(`INSERT INTO categories (id,name,pageId,icon,sort,description) VALUES (@id,@name,@pageId,@icon,@sort,@description)`);
    data.categories.forEach(c => insCat.run(c));

    const insRes = db.prepare(`INSERT INTO resources (id,title,href,description,tags,pageId,categoryId,createdAt,updatedAt)
      VALUES (@id,@title,@href,@description,@tags,@pageId,@categoryId,@createdAt,@updatedAt)`);
    data.resources.forEach(r => insRes.run(r));
  });

  const readSheet = (name) => wb.getWorksheet(name);
  const sPages = readSheet('Pages');
  const sCats = readSheet('Categories');
  const sRes = readSheet('Resources');

  if (!sPages || !sCats || !sRes) throw new Error('Feuilles requises: Pages, Categories, Resources');

  const rowsToJSON = (sheet) => {
    const [headers, ...tail] = sheet.getSheetValues().slice(1).filter(Boolean);
    const cols = sheet.getRow(1).values.slice(1);
    return tail.map(row => {
      const obj = {};
      cols.forEach((key, i) => { obj[key] = row[i+1]; });
      return obj;
    });
  };

  const pages = rowsToJSON(sPages).map(p => ({ ...p, sort: Number(p.sort || 0) }));
  const categories = rowsToJSON(sCats).map(c => ({ ...c, sort: Number(c.sort || 0) }));
  const resources = rowsToJSON(sRes).map(r => ({
    ...r,
    createdAt: Number(r.createdAt || Date.now()),
    updatedAt: Number(r.updatedAt || Date.now()),
    tags: (r.tags ?? '')
  }));

  tx({ pages, categories, resources });
}
