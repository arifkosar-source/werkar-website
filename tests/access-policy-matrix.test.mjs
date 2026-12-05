import test from "node:test";
import assert from "node:assert/strict";
import { permits } from "../worker/access-policy.js";

const roles = ["administrator", "project_manager", "procurement", "logistics", "finance", "auditor"];
const resources = [
  "product_compliance", "project_products", "supplier_products", "quotation_totals",
  "projects", "products", "suppliers", "quotations", "quotation_lines", "quotation_costs",
  "shipments", "shipment_events", "shipment_summary", "dashboard", "cost_report",
  "quotation_decisions", "purchase_orders", "shipment_packages", "shipment_documents",
  "fx_rates", "fx_lookup", "cost_entries", "cost_conversions"
];

const read = {
  administrator: resources,
  project_manager: ["projects", "products", "suppliers", "quotations", "quotation_lines", "quotation_costs", "shipments", "shipment_events", "shipment_summary", "dashboard", "cost_report"],
  procurement: ["projects", "products", "suppliers", "product_compliance", "project_products", "supplier_products", "quotation_totals", "quotations", "quotation_lines", "quotation_costs", "quotation_decisions", "purchase_orders"],
  logistics: ["projects", "purchase_orders", "shipments", "shipment_packages", "shipment_documents", "shipment_events", "shipment_summary"],
  finance: ["projects", "quotations", "quotation_totals", "quotation_costs", "purchase_orders", "fx_rates", "fx_lookup", "cost_entries", "cost_conversions", "cost_report", "dashboard"],
  auditor: resources
};

const write = {
  administrator: resources.filter(resource => resource !== "purchase_orders"),
  project_manager: ["projects"],
  procurement: ["quotations", "quotation_lines", "quotation_costs", "quotation_decisions"],
  logistics: ["shipments", "shipment_packages", "shipment_documents", "shipment_events"],
  finance: ["fx_rates", "cost_entries", "cost_conversions"],
  auditor: []
};

test("complete role/resource GET matrix matches the approved access boundaries", () => {
  for (const role of roles) {
    for (const resource of resources) {
      assert.equal(
        permits({ status: "active", roles: [role] }, resource, "GET"),
        read[role].includes(resource),
        `${role} GET ${resource}`
      );
    }
  }
});

test("complete role/resource POST matrix matches the approved write boundaries", () => {
  for (const role of roles) {
    for (const resource of resources) {
      assert.equal(
        permits({ status: "active", roles: [role] }, resource, "POST"),
        write[role].includes(resource),
        `${role} POST ${resource}`
      );
    }
  }
});

test("inactive, missing, unknown and unsupported method access always fails closed", () => {
  for (const role of roles) {
    for (const status of ["disabled", "pending"]) {
      for (const method of ["GET", "POST"]) {
        assert.equal(permits({ status, roles: [role] }, "projects", method), false);
      }
    }
  }
  assert.equal(permits(null, "projects", "GET"), false);
  assert.equal(permits({ status: "active", roles: ["unknown"] }, "projects", "GET"), false);
  assert.equal(permits({ status: "active", roles: ["administrator"] }, "unknown_resource", "GET"), false);
  assert.equal(permits({ status: "active", roles: ["administrator"] }, "projects", "DELETE"), false);
});
