import { WorkerEntrypoint } from 'cloudflare:workers';

// This named entrypoint is a read capability for the management service binding.
// Public HTTP requests continue to be handled exclusively by the default Worker.
const latest = `SELECT id, name, email, phone, category, project_type, location,
                       details, created_at, status, notification_sent
                FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 50`;

const limits = {
  id: 80, name: 160, email: 254, phone: 60, category: 160,
  project_type: 100, location: 180, details: 5000, created_at: 40
};

function project(row) {
  const item = {};
  for (const [field, limit] of Object.entries(limits)) {
    if (typeof row[field] !== 'string' || row[field].length > limit) throw new Error();
    item[field] = row[field];
  }
  if (!item.id || !Number.isFinite(Date.parse(item.created_at)) ||
      !['new', 'reviewed'].includes(row.status) || ![0, 1].includes(row.notification_sent)) {
    throw new Error();
  }
  item.status = row.status;
  item.notification_sent = row.notification_sent;
  return item;
}

export class InquiryReader extends WorkerEntrypoint {
  async list() {
    try {
      const { success, results } = await this.env.DB.prepare(latest).all();
      if (!success || !Array.isArray(results) || results.length > 50) throw new Error();
      return { items: results.map(project) };
    } catch {
      // Do not forward D1 diagnostics or customer data to the caller.
      throw new Error('Inquiry list unavailable');
    }
  }
}
